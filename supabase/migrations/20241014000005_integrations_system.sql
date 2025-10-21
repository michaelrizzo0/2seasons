-- =====================================================
-- THIRD-PARTY INTEGRATIONS SYSTEM
-- Complete integration infrastructure for 2Seasons HVAC
-- =====================================================

-- Integration connections table (OAuth tokens and connection status)
CREATE TABLE IF NOT EXISTS integration_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider VARCHAR(50) NOT NULL,
    company_id UUID REFERENCES companies (id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles (id) ON DELETE CASCADE,

    -- OAuth and authentication
    access_token TEXT,
    refresh_token TEXT,
    token_type VARCHAR(50) DEFAULT 'Bearer',
    expires_at TIMESTAMPTZ,
    scope TEXT,

    -- Connection metadata
    connection_metadata JSONB DEFAULT '{}'::JSONB,
    external_account_id TEXT,
    external_account_name TEXT,

    -- Status tracking
    status VARCHAR(50) DEFAULT 'active' CHECK (
        status IN ('active', 'disconnected', 'error', 'expired', 'revoked')
    ),
    last_sync_at TIMESTAMPTZ,
    last_error TEXT,
    error_count INTEGER DEFAULT 0,

    -- Health monitoring
    health_status VARCHAR(50) DEFAULT 'healthy' CHECK (
        health_status IN ('healthy', 'warning', 'error', 'unknown')
    ),
    health_checked_at TIMESTAMPTZ,

    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    connected_at TIMESTAMPTZ DEFAULT now(),
    disconnected_at TIMESTAMPTZ,

    -- Constraints
    CONSTRAINT unique_provider_company UNIQUE (provider, company_id),
    CONSTRAINT require_company_or_user CHECK (
        company_id IS NOT NULL OR user_id IS NOT NULL
    )
);

CREATE INDEX idx_integration_connections_provider ON integration_connections (
    provider
);
CREATE INDEX idx_integration_connections_company ON integration_connections (
    company_id
);
CREATE INDEX idx_integration_connections_user ON integration_connections (
    user_id
);
CREATE INDEX idx_integration_connections_status ON integration_connections (
    status
);
CREATE INDEX idx_integration_connections_expires_at ON integration_connections (
    expires_at
) WHERE expires_at IS NOT NULL;

-- Integration sync log (sync history and status)
CREATE TABLE IF NOT EXISTS integration_sync_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    connection_id UUID REFERENCES integration_connections (
        id
    ) ON DELETE CASCADE,
    provider VARCHAR(50) NOT NULL,

    -- Sync details
    -- 'full', 'incremental', 'manual', 'automatic', 'realtime'
    sync_type VARCHAR(50) NOT NULL,
    sync_direction VARCHAR(20) NOT NULL CHECK (
        sync_direction IN ('inbound', 'outbound', 'bidirectional')
    ),
    -- 'customer', 'invoice', 'booking', 'payment', etc.
    entity_type VARCHAR(50),

    -- Status
    status VARCHAR(50) DEFAULT 'pending' CHECK (
        status IN (
            'pending', 'running', 'completed', 'failed', 'partial', 'cancelled'
        )
    ),

    -- Metrics
    records_processed INTEGER DEFAULT 0,
    records_succeeded INTEGER DEFAULT 0,
    records_failed INTEGER DEFAULT 0,
    records_skipped INTEGER DEFAULT 0,

    -- Timing
    started_at TIMESTAMPTZ DEFAULT now(),
    completed_at TIMESTAMPTZ,
    duration_ms INTEGER,

    -- Details
    sync_metadata JSONB DEFAULT '{}'::JSONB,
    error_details JSONB,

    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_integration_sync_log_connection ON integration_sync_log (
    connection_id
);
CREATE INDEX idx_integration_sync_log_provider ON integration_sync_log (
    provider
);
CREATE INDEX idx_integration_sync_log_status ON integration_sync_log (status);
CREATE INDEX idx_integration_sync_log_created_at ON integration_sync_log (
    created_at DESC
);
CREATE INDEX idx_integration_sync_log_entity_type ON integration_sync_log (
    entity_type
);

-- Integration webhooks (webhook subscriptions and delivery tracking)
CREATE TABLE IF NOT EXISTS integration_webhooks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    connection_id UUID REFERENCES integration_connections (
        id
    ) ON DELETE CASCADE,
    provider VARCHAR(50) NOT NULL,

    -- Webhook configuration
    webhook_id TEXT, -- External webhook ID from provider
    callback_url TEXT NOT NULL,
    events TEXT [] DEFAULT ARRAY[]::TEXT [],
    secret TEXT,

    -- Status
    status VARCHAR(50) DEFAULT 'active' CHECK (
        status IN ('active', 'paused', 'failed', 'expired', 'deleted')
    ),

    -- Delivery tracking
    last_delivery_at TIMESTAMPTZ,
    last_delivery_status VARCHAR(50),
    total_deliveries INTEGER DEFAULT 0,
    failed_deliveries INTEGER DEFAULT 0,

    -- Metadata
    webhook_metadata JSONB DEFAULT '{}'::JSONB,

    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    expires_at TIMESTAMPTZ
);

CREATE INDEX idx_integration_webhooks_connection ON integration_webhooks (
    connection_id
);
CREATE INDEX idx_integration_webhooks_provider ON integration_webhooks (
    provider
);
CREATE INDEX idx_integration_webhooks_status ON integration_webhooks (status);
CREATE INDEX idx_integration_webhooks_webhook_id ON integration_webhooks (
    webhook_id
);

-- Webhook delivery log
CREATE TABLE IF NOT EXISTS integration_webhook_deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    webhook_id UUID REFERENCES integration_webhooks (id) ON DELETE CASCADE,
    provider VARCHAR(50) NOT NULL,

    -- Delivery details
    event_type VARCHAR(100) NOT NULL,
    payload JSONB NOT NULL,
    signature TEXT,

    -- Status
    status VARCHAR(50) DEFAULT 'pending' CHECK (
        status IN ('pending', 'processing', 'delivered', 'failed', 'retrying')
    ),

    -- Response
    response_status INTEGER,
    response_body TEXT,
    error_message TEXT,

    -- Retry tracking
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,
    next_retry_at TIMESTAMPTZ,

    -- Timing
    received_at TIMESTAMPTZ DEFAULT now(),
    processed_at TIMESTAMPTZ,
    processing_duration_ms INTEGER,

    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_webhook_deliveries_webhook_id ON integration_webhook_deliveries (
    webhook_id
);
CREATE INDEX idx_webhook_deliveries_status ON integration_webhook_deliveries (
    status
);
CREATE INDEX idx_webhook_deliveries_received_at ON integration_webhook_deliveries (
    received_at DESC
);
CREATE INDEX idx_webhook_deliveries_next_retry ON integration_webhook_deliveries (
    next_retry_at
) WHERE status
= 'retrying';

-- Integration errors (comprehensive error tracking)
CREATE TABLE IF NOT EXISTS integration_errors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    connection_id UUID REFERENCES integration_connections (
        id
    ) ON DELETE CASCADE,
    sync_log_id UUID REFERENCES integration_sync_log (id) ON DELETE SET NULL,
    provider VARCHAR(50) NOT NULL,

    -- Error details
    -- 'auth_error', 'rate_limit', 'network_error', 'validation_error', etc.
    error_type VARCHAR(100) NOT NULL,
    error_code VARCHAR(50),
    error_message TEXT NOT NULL,
    error_stack TEXT,

    -- Context
    -- 'sync_customers', 'create_invoice', 'send_notification', etc.
    operation VARCHAR(100),
    entity_type VARCHAR(50),
    entity_id TEXT,

    -- Request/Response
    request_data JSONB,
    response_data JSONB,

    -- Resolution
    status VARCHAR(50) DEFAULT 'open' CHECK (
        status IN ('open', 'investigating', 'resolved', 'ignored')
    ),
    resolved_at TIMESTAMPTZ,
    resolution_notes TEXT,

    -- Metadata
    error_metadata JSONB DEFAULT '{}'::JSONB,

    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_integration_errors_connection ON integration_errors (
    connection_id
);
CREATE INDEX idx_integration_errors_provider ON integration_errors (provider);
CREATE INDEX idx_integration_errors_error_type ON integration_errors (
    error_type
);
CREATE INDEX idx_integration_errors_status ON integration_errors (status);
CREATE INDEX idx_integration_errors_created_at ON integration_errors (
    created_at DESC
);

-- Integration mappings (entity ID mappings between systems)
CREATE TABLE IF NOT EXISTS integration_mappings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    connection_id UUID REFERENCES integration_connections (
        id
    ) ON DELETE CASCADE,
    provider VARCHAR(50) NOT NULL,

    -- Entity mapping
    -- 'customer', 'invoice', 'payment', 'booking', etc.
    entity_type VARCHAR(50) NOT NULL,
    internal_id TEXT NOT NULL, -- 2Seasons ID
    external_id TEXT NOT NULL, -- Provider ID

    -- Sync metadata
    last_synced_at TIMESTAMPTZ,
    sync_version INTEGER DEFAULT 1,
    sync_hash TEXT, -- Hash of synced data for change detection

    -- Metadata
    mapping_metadata JSONB DEFAULT '{}'::JSONB,

    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    -- Constraints
    CONSTRAINT unique_mapping UNIQUE (connection_id, entity_type, internal_id),
    CONSTRAINT unique_external_mapping UNIQUE (
        connection_id, entity_type, external_id
    )
);

CREATE INDEX idx_integration_mappings_connection ON integration_mappings (
    connection_id
);
CREATE INDEX idx_integration_mappings_provider ON integration_mappings (
    provider
);
CREATE INDEX idx_integration_mappings_entity ON integration_mappings (
    entity_type
);
CREATE INDEX idx_integration_mappings_internal_id ON integration_mappings (
    internal_id
);
CREATE INDEX idx_integration_mappings_external_id ON integration_mappings (
    external_id
);

-- Integration settings (provider-specific configuration)
CREATE TABLE IF NOT EXISTS integration_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES companies (id) ON DELETE CASCADE,
    provider VARCHAR(50) NOT NULL,

    -- Settings
    settings JSONB DEFAULT '{}'::JSONB,
    enabled BOOLEAN DEFAULT TRUE,

    -- Auto-sync configuration
    auto_sync_enabled BOOLEAN DEFAULT FALSE,
    sync_frequency_minutes INTEGER DEFAULT 60,
    sync_entities TEXT [] DEFAULT ARRAY[]::TEXT [],

    -- Notification preferences
    notify_on_error BOOLEAN DEFAULT TRUE,
    notify_on_sync BOOLEAN DEFAULT FALSE,
    notification_channels TEXT [] DEFAULT ARRAY['email']::TEXT [],

    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT unique_provider_settings UNIQUE (company_id, provider)
);

CREATE INDEX idx_integration_settings_company ON integration_settings (
    company_id
);
CREATE INDEX idx_integration_settings_provider ON integration_settings (
    provider
);

-- QuickBooks specific tables
CREATE TABLE IF NOT EXISTS integration_quickbooks_invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    connection_id UUID REFERENCES integration_connections (
        id
    ) ON DELETE CASCADE,

    -- 2Seasons invoice
    invoice_id UUID REFERENCES invoices (id) ON DELETE CASCADE,

    -- QuickBooks data
    qb_invoice_id TEXT NOT NULL,
    qb_doc_number TEXT,
    qb_sync_token TEXT,

    -- Sync status
    sync_status VARCHAR(50) DEFAULT 'synced' CHECK (
        sync_status IN ('pending', 'synced', 'conflict', 'error')
    ),
    last_synced_at TIMESTAMPTZ,

    -- Conflict resolution
    conflict_data JSONB,

    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT unique_qb_invoice UNIQUE (connection_id, invoice_id)
);

CREATE INDEX idx_qb_invoices_connection ON integration_quickbooks_invoices (
    connection_id
);
CREATE INDEX idx_qb_invoices_invoice_id ON integration_quickbooks_invoices (
    invoice_id
);
CREATE INDEX idx_qb_invoices_qb_id ON integration_quickbooks_invoices (
    qb_invoice_id
);

-- Google Calendar specific tables
CREATE TABLE IF NOT EXISTS integration_google_calendar_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    connection_id UUID REFERENCES integration_connections (
        id
    ) ON DELETE CASCADE,

    -- 2Seasons booking
    booking_id UUID REFERENCES bookings (id) ON DELETE CASCADE,

    -- Google Calendar data
    calendar_id TEXT NOT NULL,
    event_id TEXT NOT NULL,

    -- Sync status
    sync_status VARCHAR(50) DEFAULT 'synced' CHECK (
        sync_status IN ('pending', 'synced', 'conflict', 'error')
    ),
    last_synced_at TIMESTAMPTZ,

    -- Channel info for push notifications
    channel_id TEXT,
    resource_id TEXT,
    expiration TIMESTAMPTZ,

    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT unique_gcal_event UNIQUE (connection_id, booking_id)
);

CREATE INDEX idx_gcal_events_connection ON integration_google_calendar_events (
    connection_id
);
CREATE INDEX idx_gcal_events_booking_id ON integration_google_calendar_events (
    booking_id
);
CREATE INDEX idx_gcal_events_event_id ON integration_google_calendar_events (
    event_id
);
CREATE INDEX idx_gcal_events_expiration ON integration_google_calendar_events (
    expiration
) WHERE expiration IS NOT NULL;

-- Zapier webhook subscriptions
CREATE TABLE IF NOT EXISTS integration_zapier_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES companies (id) ON DELETE CASCADE,

    -- Subscription details
    target_url TEXT NOT NULL,
    event_type VARCHAR(100) NOT NULL,

    -- Filters
    filters JSONB DEFAULT '{}'::JSONB,

    -- Status
    status VARCHAR(50) DEFAULT 'active' CHECK (
        status IN ('active', 'paused', 'inactive')
    ),

    -- Delivery tracking
    last_triggered_at TIMESTAMPTZ,
    total_deliveries INTEGER DEFAULT 0,
    failed_deliveries INTEGER DEFAULT 0,

    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_zapier_subs_company ON integration_zapier_subscriptions (
    company_id
);
CREATE INDEX idx_zapier_subs_event_type ON integration_zapier_subscriptions (
    event_type
);
CREATE INDEX idx_zapier_subs_status ON integration_zapier_subscriptions (
    status
);

-- Weather alerts tracking
CREATE TABLE IF NOT EXISTS integration_weather_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES companies (id) ON DELETE CASCADE,

    -- Alert details
    alert_id TEXT NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    severity VARCHAR(50) NOT NULL CHECK (
        severity IN ('minor', 'moderate', 'severe', 'extreme')
    ),

    -- Location
    location_name TEXT NOT NULL,
    location_lat DECIMAL(10, 6),
    location_lng DECIMAL(10, 6),

    -- Alert data
    headline TEXT,
    description TEXT,
    instructions TEXT,

    -- Timing
    effective TIMESTAMPTZ NOT NULL,
    expires TIMESTAMPTZ NOT NULL,

    -- Response
    acknowledged BOOLEAN DEFAULT FALSE,
    acknowledged_by UUID REFERENCES profiles (id) ON DELETE SET NULL,
    acknowledged_at TIMESTAMPTZ,
    actions_taken TEXT,

    created_at TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT unique_weather_alert UNIQUE (company_id, alert_id)
);

CREATE INDEX idx_weather_alerts_company ON integration_weather_alerts (
    company_id
);
CREATE INDEX idx_weather_alerts_severity ON integration_weather_alerts (
    severity
);
CREATE INDEX idx_weather_alerts_expires ON integration_weather_alerts (expires);
CREATE INDEX idx_weather_alerts_acknowledged ON integration_weather_alerts (
    acknowledged
);

-- Enable Row Level Security
ALTER TABLE integration_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration_sync_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration_webhooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration_webhook_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration_errors ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration_quickbooks_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration_google_calendar_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration_zapier_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration_weather_alerts ENABLE ROW LEVEL SECURITY;

-- RLS Policies for integration_connections
CREATE POLICY "Users can view their company's integrations"
ON integration_connections FOR SELECT
USING (
    company_id IN (
        SELECT company_id FROM profiles
        WHERE id = auth.uid()
    )
    OR user_id = auth.uid()
);

CREATE POLICY "Admins can manage integrations"
ON integration_connections FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM profiles
        WHERE
            profiles.id = auth.uid()
            AND profiles.role IN ('admin', 'owner')
            AND profiles.company_id = integration_connections.company_id
    )
);

-- RLS Policies for integration_sync_log
CREATE POLICY "Users can view their company's sync logs"
ON integration_sync_log FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM integration_connections AS ic
        INNER JOIN profiles AS p ON ic.company_id = p.company_id
        WHERE
            ic.id = connection_id
            AND p.id = auth.uid()
    )
);

-- RLS Policies for integration_errors
CREATE POLICY "Admins can view integration errors"
ON integration_errors FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM integration_connections AS ic
        INNER JOIN profiles AS p ON ic.company_id = p.company_id
        WHERE
            ic.id = connection_id
            AND p.id = auth.uid()
            AND p.role IN ('admin', 'owner')
    )
);

-- RLS Policies for integration_settings
CREATE POLICY "Admins can manage integration settings"
ON integration_settings FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM profiles
        WHERE
            profiles.id = auth.uid()
            AND profiles.role IN ('admin', 'owner')
            AND profiles.company_id = integration_settings.company_id
    )
);

-- RLS Policies for weather alerts
CREATE POLICY "Users can view their company's weather alerts"
ON integration_weather_alerts FOR SELECT
USING (
    company_id IN (
        SELECT company_id FROM profiles
        WHERE id = auth.uid()
    )
);

CREATE POLICY "Users can acknowledge weather alerts"
ON integration_weather_alerts FOR UPDATE
USING (
    company_id IN (
        SELECT company_id FROM profiles
        WHERE id = auth.uid()
    )
);

-- Functions

-- Update integration connection timestamps
CREATE OR REPLACE FUNCTION update_integration_connection_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_integration_connections_timestamp
BEFORE UPDATE ON integration_connections
FOR EACH ROW
EXECUTE FUNCTION update_integration_connection_timestamp();

-- Calculate sync duration
CREATE OR REPLACE FUNCTION calculate_sync_duration()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.completed_at IS NOT NULL AND NEW.started_at IS NOT NULL THEN
    NEW.duration_ms = EXTRACT(EPOCH FROM (NEW.completed_at - NEW.started_at)) * 1000;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER calculate_sync_log_duration
BEFORE INSERT OR UPDATE ON integration_sync_log
FOR EACH ROW
EXECUTE FUNCTION calculate_sync_duration();

-- Update connection health status based on errors
CREATE OR REPLACE FUNCTION update_connection_health()
RETURNS TRIGGER AS $$
DECLARE
  error_count_24h INTEGER;
  conn_id UUID;
BEGIN
  conn_id := NEW.connection_id;

  -- Count errors in last 24 hours
  SELECT COUNT(*) INTO error_count_24h
  FROM integration_errors
  WHERE connection_id = conn_id
  AND created_at > NOW() - INTERVAL '24 hours';

  -- Update health status
  UPDATE integration_connections
  SET
    health_status = CASE
      WHEN error_count_24h = 0 THEN 'healthy'
      WHEN error_count_24h < 5 THEN 'warning'
      ELSE 'error'
    END,
    health_checked_at = NOW(),
    error_count = error_count_24h
  WHERE id = conn_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_connection_health_on_error
AFTER INSERT ON integration_errors
FOR EACH ROW
EXECUTE FUNCTION update_connection_health();

-- Grant permissions
GRANT SELECT,
INSERT,
UPDATE,
DELETE ON integration_connections TO authenticated;
GRANT SELECT ON integration_sync_log TO authenticated;
GRANT SELECT ON integration_webhooks TO authenticated;
GRANT SELECT ON integration_webhook_deliveries TO authenticated;
GRANT SELECT ON integration_errors TO authenticated;
GRANT SELECT ON integration_mappings TO authenticated;
GRANT SELECT, INSERT, UPDATE ON integration_settings TO authenticated;
GRANT SELECT,
INSERT,
UPDATE ON integration_quickbooks_invoices TO authenticated;
GRANT SELECT,
INSERT,
UPDATE ON integration_google_calendar_events TO authenticated;
GRANT SELECT,
INSERT,
UPDATE,
DELETE ON integration_zapier_subscriptions TO authenticated;
GRANT SELECT, INSERT, UPDATE ON integration_weather_alerts TO authenticated;

-- Comments
COMMENT ON TABLE integration_connections IS 'OAuth tokens and connection status for third-party integrations';
COMMENT ON TABLE integration_sync_log IS 'History of all sync operations with detailed metrics';
COMMENT ON TABLE integration_webhooks IS 'Webhook subscriptions from external providers';
COMMENT ON TABLE integration_webhook_deliveries IS 'Individual webhook delivery attempts and status';
COMMENT ON TABLE integration_errors IS 'Comprehensive error tracking for all integrations';
COMMENT ON TABLE integration_mappings IS 'Entity ID mappings between 2Seasons and external systems';
COMMENT ON TABLE integration_settings IS 'Provider-specific configuration and preferences';
