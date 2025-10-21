-- =====================================================
-- QUICKBOOKS SYNC SYSTEM
-- =====================================================
-- Migration: 20251015000011_quickbooks_sync.sql
-- Description: Complete QuickBooks Online integration for syncing customers, invoices, and payments
-- Features:
--   - OAuth configuration and token management
--   - Bidirectional mapping between local and QuickBooks IDs
--   - Comprehensive sync logging with error tracking
--   - Field-level mapping for custom fields
--   - Webhook event handling
-- =====================================================

-- =====================================================
-- 1. QUICKBOOKS CONFIGURATION TABLE
-- =====================================================
-- Stores QuickBooks OAuth tokens and connection settings
CREATE TABLE IF NOT EXISTS quickbooks_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES auth.users (id) ON DELETE CASCADE,

    -- OAuth Configuration
    realm_id TEXT NOT NULL, -- QuickBooks Company ID
    access_token TEXT NOT NULL, -- Encrypted OAuth access token
    refresh_token TEXT NOT NULL, -- Encrypted OAuth refresh token
    token_expires_at TIMESTAMPTZ NOT NULL,

    -- Connection Status
    status TEXT NOT NULL DEFAULT 'active' CHECK (
        status IN ('active', 'expired', 'revoked', 'error')
    ),
    environment TEXT NOT NULL DEFAULT 'sandbox' CHECK (
        environment IN ('sandbox', 'production')
    ),

    -- Sync Settings
    auto_sync_enabled BOOLEAN DEFAULT true,
    sync_frequency_minutes INTEGER DEFAULT 60, -- How often to auto-sync
    sync_customers BOOLEAN DEFAULT true,
    sync_invoices BOOLEAN DEFAULT true,
    sync_payments BOOLEAN DEFAULT true,
    -- Sync immediately when items are created
    sync_on_create BOOLEAN DEFAULT true,
    -- Sync immediately when items are updated
    sync_on_update BOOLEAN DEFAULT true,

    -- Error Handling
    last_error TEXT,
    last_error_at TIMESTAMPTZ,
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,

    -- Metadata
    connected_at TIMESTAMPTZ DEFAULT now(),
    last_sync_at TIMESTAMPTZ,
    next_sync_at TIMESTAMPTZ,
    metadata JSONB DEFAULT '{}',

    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    -- Constraints
    UNIQUE (realm_id, company_id)
);

-- Index for quick lookups
CREATE INDEX idx_quickbooks_config_company ON quickbooks_config (company_id);
CREATE INDEX idx_quickbooks_config_status ON quickbooks_config (status);
CREATE INDEX idx_quickbooks_config_next_sync ON quickbooks_config (
    next_sync_at
) WHERE status
= 'active';

-- =====================================================
-- 2. QUICKBOOKS MAPPINGS TABLE
-- =====================================================
-- Maps local IDs to QuickBooks IDs for synchronization
CREATE TABLE IF NOT EXISTS quickbooks_mappings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    config_id UUID REFERENCES quickbooks_config (id) ON DELETE CASCADE,

    -- Mapping Information
    entity_type TEXT NOT NULL CHECK (
        entity_type IN ('customer', 'invoice', 'payment', 'item', 'account')
    ),
    local_id UUID NOT NULL, -- ID in our database
    quickbooks_id TEXT NOT NULL, -- ID in QuickBooks

    -- Sync Status
    sync_status TEXT NOT NULL DEFAULT 'synced' CHECK (
        sync_status IN ('pending', 'synced', 'error', 'conflict')
    ),
    last_synced_at TIMESTAMPTZ,

    -- Version Control
    local_version INTEGER DEFAULT 1,
    quickbooks_version TEXT, -- QuickBooks SyncToken

    -- Conflict Resolution
    conflict_data JSONB, -- Stores conflicting data for manual resolution
    conflict_resolved_at TIMESTAMPTZ,

    -- Field Mapping Overrides
    field_mappings JSONB DEFAULT '{}', -- Custom field mappings for this entity

    -- Metadata
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    -- Constraints
    UNIQUE (config_id, entity_type, local_id),
    UNIQUE (config_id, entity_type, quickbooks_id)
);

-- Indexes for efficient lookups
CREATE INDEX idx_quickbooks_mappings_local ON quickbooks_mappings (
    entity_type, local_id
);
CREATE INDEX idx_quickbooks_mappings_qb ON quickbooks_mappings (
    entity_type, quickbooks_id
);
CREATE INDEX idx_quickbooks_mappings_status ON quickbooks_mappings (
    sync_status
);
CREATE INDEX idx_quickbooks_mappings_config ON quickbooks_mappings (config_id);

-- =====================================================
-- 3. QUICKBOOKS SYNC LOG TABLE
-- =====================================================
-- Comprehensive logging of all sync operations
CREATE TABLE IF NOT EXISTS quickbooks_sync_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    config_id UUID REFERENCES quickbooks_config (id) ON DELETE CASCADE,

    -- Sync Operation Details
    sync_type TEXT NOT NULL CHECK (
        sync_type IN ('manual', 'automatic', 'webhook', 'scheduled')
    ),
    operation TEXT NOT NULL CHECK (
        operation IN ('create', 'update', 'delete', 'read', 'batch')
    ),
    entity_type TEXT NOT NULL CHECK (
        entity_type IN (
            'customer', 'invoice', 'payment', 'item', 'account', 'all'
        )
    ),

    -- Related Records
    mapping_id UUID REFERENCES quickbooks_mappings (id) ON DELETE SET NULL,
    local_id UUID,
    quickbooks_id TEXT,

    -- Operation Status
    status TEXT NOT NULL CHECK (
        status IN ('started', 'in_progress', 'completed', 'failed', 'partial')
    ),

    -- Batch Processing
    batch_id UUID, -- Groups related sync operations
    items_total INTEGER DEFAULT 0,
    items_processed INTEGER DEFAULT 0,
    items_succeeded INTEGER DEFAULT 0,
    items_failed INTEGER DEFAULT 0,

    -- Timing Information
    started_at TIMESTAMPTZ DEFAULT now(),
    completed_at TIMESTAMPTZ,
    duration_ms INTEGER, -- Duration in milliseconds

    -- Error Tracking
    error_code TEXT,
    error_message TEXT,
    error_details JSONB,

    -- Request/Response Data
    request_data JSONB, -- Data sent to QuickBooks
    response_data JSONB, -- Response from QuickBooks

    -- Changes Tracking
    changes_made JSONB, -- Summary of what changed

    -- Metadata
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for efficient querying
CREATE INDEX idx_quickbooks_sync_log_config ON quickbooks_sync_log (config_id);
CREATE INDEX idx_quickbooks_sync_log_status ON quickbooks_sync_log (status);
CREATE INDEX idx_quickbooks_sync_log_entity ON quickbooks_sync_log (
    entity_type
);
CREATE INDEX idx_quickbooks_sync_log_batch ON quickbooks_sync_log (batch_id);
CREATE INDEX idx_quickbooks_sync_log_created ON quickbooks_sync_log (
    created_at DESC
);
CREATE INDEX idx_quickbooks_sync_log_mapping ON quickbooks_sync_log (
    mapping_id
);

-- =====================================================
-- 4. QUICKBOOKS WEBHOOK EVENTS TABLE
-- =====================================================
-- Stores incoming webhook events from QuickBooks
CREATE TABLE IF NOT EXISTS quickbooks_webhook_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    config_id UUID REFERENCES quickbooks_config (id) ON DELETE CASCADE,

    -- Event Information
    event_id TEXT UNIQUE NOT NULL, -- QuickBooks webhook event ID
    realm_id TEXT NOT NULL,
    event_type TEXT NOT NULL, -- e.g., 'Customer.Create', 'Invoice.Update'
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL, -- QuickBooks entity ID

    -- Processing Status
    status TEXT NOT NULL DEFAULT 'pending' CHECK (
        status IN ('pending', 'processing', 'processed', 'failed', 'ignored')
    ),
    processed_at TIMESTAMPTZ,

    -- Event Data
    event_data JSONB NOT NULL,

    -- Error Handling
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,

    -- Metadata
    received_at TIMESTAMPTZ DEFAULT now(),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_quickbooks_webhook_events_config ON quickbooks_webhook_events (
    config_id
);
CREATE INDEX idx_quickbooks_webhook_events_status ON quickbooks_webhook_events (
    status
);
CREATE INDEX idx_quickbooks_webhook_events_entity ON quickbooks_webhook_events (
    entity_type, entity_id
);
CREATE INDEX idx_quickbooks_webhook_events_received ON quickbooks_webhook_events (
    received_at DESC
);

-- =====================================================
-- 5. QUICKBOOKS FIELD MAPPINGS TABLE
-- =====================================================
-- Defines custom field mappings between local and QuickBooks fields
CREATE TABLE IF NOT EXISTS quickbooks_field_mappings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    config_id UUID REFERENCES quickbooks_config (id) ON DELETE CASCADE,

    -- Mapping Details
    entity_type TEXT NOT NULL CHECK (
        entity_type IN ('customer', 'invoice', 'payment', 'item', 'account')
    ),
    local_field TEXT NOT NULL, -- Our database field name
    quickbooks_field TEXT NOT NULL, -- QuickBooks API field name

    -- Mapping Configuration
    is_active BOOLEAN DEFAULT true,
    is_bidirectional BOOLEAN DEFAULT true, -- Sync both ways
    transform_function TEXT, -- Name of transformation function to apply
    default_value TEXT, -- Default value if source is null

    -- Validation
    is_required BOOLEAN DEFAULT false,
    validation_rules JSONB DEFAULT '{}',

    -- Metadata
    description TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    -- Constraints
    UNIQUE (config_id, entity_type, local_field)
);

-- Indexes
CREATE INDEX idx_quickbooks_field_mappings_config ON quickbooks_field_mappings (
    config_id
);
CREATE INDEX idx_quickbooks_field_mappings_entity ON quickbooks_field_mappings (
    entity_type
);

-- =====================================================
-- 6. HELPER FUNCTIONS
-- =====================================================

-- Function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_quickbooks_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers
CREATE TRIGGER update_quickbooks_config_updated_at
BEFORE UPDATE ON quickbooks_config
FOR EACH ROW
EXECUTE FUNCTION update_quickbooks_updated_at();

CREATE TRIGGER update_quickbooks_mappings_updated_at
BEFORE UPDATE ON quickbooks_mappings
FOR EACH ROW
EXECUTE FUNCTION update_quickbooks_updated_at();

CREATE TRIGGER update_quickbooks_field_mappings_updated_at
BEFORE UPDATE ON quickbooks_field_mappings
FOR EACH ROW
EXECUTE FUNCTION update_quickbooks_updated_at();

-- =====================================================
-- 7. ROW LEVEL SECURITY (RLS)
-- =====================================================

-- Enable RLS
ALTER TABLE quickbooks_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE quickbooks_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE quickbooks_sync_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE quickbooks_webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE quickbooks_field_mappings ENABLE ROW LEVEL SECURITY;

-- Policies for quickbooks_config
CREATE POLICY "Users can view their own QuickBooks config"
ON quickbooks_config FOR SELECT
USING (auth.uid() = company_id OR EXISTS (
    SELECT 1
    FROM employees
    WHERE user_id = auth.uid() AND role IN ('admin', 'owner')
));

CREATE POLICY "Admins can manage QuickBooks config"
ON quickbooks_config FOR ALL
USING (EXISTS (
    SELECT 1
    FROM employees
    WHERE user_id = auth.uid() AND role IN ('admin', 'owner')
));

-- Policies for quickbooks_mappings
CREATE POLICY "Users can view mappings for their config"
ON quickbooks_mappings FOR SELECT
USING (EXISTS (
    SELECT 1 FROM quickbooks_config AS qc
    WHERE
        qc.id = quickbooks_mappings.config_id
        AND (qc.company_id = auth.uid() OR EXISTS (
            SELECT 1
            FROM employees
            WHERE user_id = auth.uid() AND role IN ('admin', 'owner')
        ))
));

CREATE POLICY "Admins can manage mappings"
ON quickbooks_mappings FOR ALL
USING (EXISTS (
    SELECT 1
    FROM employees
    WHERE user_id = auth.uid() AND role IN ('admin', 'owner')
));

-- Policies for quickbooks_sync_log
CREATE POLICY "Users can view sync logs for their config"
ON quickbooks_sync_log FOR SELECT
USING (EXISTS (
    SELECT 1 FROM quickbooks_config AS qc
    WHERE
        qc.id = quickbooks_sync_log.config_id
        AND (qc.company_id = auth.uid() OR EXISTS (
            SELECT 1
            FROM employees
            WHERE user_id = auth.uid() AND role IN ('admin', 'owner')
        ))
));

-- Policies for quickbooks_webhook_events
CREATE POLICY "Admins can view webhook events"
ON quickbooks_webhook_events FOR SELECT
USING (EXISTS (
    SELECT 1
    FROM employees
    WHERE user_id = auth.uid() AND role IN ('admin', 'owner')
));

-- Policies for quickbooks_field_mappings
CREATE POLICY "Users can view field mappings for their config"
ON quickbooks_field_mappings FOR SELECT
USING (EXISTS (
    SELECT 1 FROM quickbooks_config AS qc
    WHERE
        qc.id = quickbooks_field_mappings.config_id
        AND (qc.company_id = auth.uid() OR EXISTS (
            SELECT 1
            FROM employees
            WHERE user_id = auth.uid() AND role IN ('admin', 'owner')
        ))
));

CREATE POLICY "Admins can manage field mappings"
ON quickbooks_field_mappings FOR ALL
USING (EXISTS (
    SELECT 1
    FROM employees
    WHERE user_id = auth.uid() AND role IN ('admin', 'owner')
));

-- =====================================================
-- 8. GRANT PERMISSIONS
-- =====================================================

-- Grant access to service role for API operations
GRANT ALL ON quickbooks_config TO service_role;
GRANT ALL ON quickbooks_mappings TO service_role;
GRANT ALL ON quickbooks_sync_log TO service_role;
GRANT ALL ON quickbooks_webhook_events TO service_role;
GRANT ALL ON quickbooks_field_mappings TO service_role;

-- Grant read access to authenticated users
GRANT SELECT ON quickbooks_config TO authenticated;
GRANT SELECT ON quickbooks_mappings TO authenticated;
GRANT SELECT ON quickbooks_sync_log TO authenticated;
GRANT SELECT ON quickbooks_webhook_events TO authenticated;
GRANT SELECT ON quickbooks_field_mappings TO authenticated;

-- =====================================================
-- 9. COMMENTS
-- =====================================================

COMMENT ON TABLE quickbooks_config IS 'Stores QuickBooks OAuth configuration and sync settings';
COMMENT ON TABLE quickbooks_mappings IS 'Maps local entity IDs to QuickBooks entity IDs';
COMMENT ON TABLE quickbooks_sync_log IS 'Comprehensive log of all QuickBooks sync operations';
COMMENT ON TABLE quickbooks_webhook_events IS 'Incoming webhook events from QuickBooks';
COMMENT ON TABLE quickbooks_field_mappings IS 'Custom field mappings between local and QuickBooks fields';

-- =====================================================
-- END OF MIGRATION
-- =====================================================
