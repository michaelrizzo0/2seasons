-- =====================================================
-- Migration: Bulk Operations System
-- Description: Tables for bulk email, tag, export, and update operations with progress tracking
-- =====================================================

-- =====================================================
-- ENUM TYPES
-- =====================================================

CREATE TYPE bulk_operation_type AS ENUM (
    'email',
    'tag',
    'export',
    'update'
);

CREATE TYPE bulk_operation_status AS ENUM (
    'pending',
    'processing',
    'completed',
    'failed',
    'cancelled'
);

CREATE TYPE bulk_item_status AS ENUM (
    'pending',
    'processing',
    'success',
    'failed',
    'skipped'
);

CREATE TYPE bulk_export_format AS ENUM (
    'csv',
    'json',
    'xlsx'
);

-- =====================================================
-- TABLE: bulk_operations
-- Track bulk operation jobs
-- =====================================================

CREATE TABLE bulk_operations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Operation Details
    type BULK_OPERATION_TYPE NOT NULL,
    status BULK_OPERATION_STATUS DEFAULT 'pending',

    -- User Information
    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE RESTRICT,
    employee_name VARCHAR(255) NOT NULL,

    -- Operation Configuration
    operation_config JSONB NOT NULL DEFAULT '{}'::JSONB,
    -- For email: {template_id, subject, body, variables}
    -- For tag: {action: 'add' | 'remove', tags: string[]}
    -- For export: {format: 'csv' | 'json' | 'xlsx', entity_type: 'customers' | 'bookings' | 'invoices', filters: {}}
    -- For update: {fields: {field: value}, validation_rules: {}}

    -- Target Items
    -- 'customers', 'bookings', 'invoices'
    target_entity_type VARCHAR(50) NOT NULL,
    target_ids UUID [] NOT NULL DEFAULT '{}',
    total_items INTEGER GENERATED ALWAYS AS (
        array_length(target_ids, 1)
    ) STORED,

    -- Progress Tracking
    items_processed INTEGER DEFAULT 0,
    items_succeeded INTEGER DEFAULT 0,
    items_failed INTEGER DEFAULT 0,
    items_skipped INTEGER DEFAULT 0,
    progress_percentage INTEGER GENERATED ALWAYS AS (
        CASE
            WHEN array_length(target_ids, 1) > 0
                THEN
                    round(
                        (items_processed::NUMERIC / array_length(target_ids, 1))
                        * 100
                    )
            ELSE 0
        END
    ) STORED,

    -- Results
    result_file_url TEXT, -- For exports, URL to download file
    result_summary JSONB DEFAULT '{}'::JSONB,
    error_message TEXT,

    -- Timing
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    estimated_completion_at TIMESTAMPTZ,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    -- Constraints
    CONSTRAINT valid_total_items CHECK (array_length(target_ids, 1) > 0),
    CONSTRAINT valid_progress_counts CHECK (
        items_processed >= 0
        AND items_succeeded >= 0
        AND items_failed >= 0
        AND items_skipped >= 0
        AND items_processed = items_succeeded + items_failed + items_skipped
    )
);

-- Indexes
CREATE INDEX idx_bulk_operations_employee ON bulk_operations (employee_id);
CREATE INDEX idx_bulk_operations_status ON bulk_operations (status);
CREATE INDEX idx_bulk_operations_type ON bulk_operations (type);
CREATE INDEX idx_bulk_operations_created ON bulk_operations (created_at DESC);
CREATE INDEX idx_bulk_operations_target_entity ON bulk_operations (
    target_entity_type
);

-- =====================================================
-- TABLE: bulk_operation_items
-- Individual items in bulk operation with status
-- =====================================================

CREATE TABLE bulk_operation_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Relationship
    bulk_operation_id UUID NOT NULL REFERENCES bulk_operations (
        id
    ) ON DELETE CASCADE,

    -- Item Details
    target_id UUID NOT NULL,
    target_entity_type VARCHAR(50) NOT NULL,
    -- Store relevant item data for reference
    item_data JSONB DEFAULT '{}'::JSONB,

    -- Status
    status BULK_ITEM_STATUS DEFAULT 'pending',

    -- Processing
    processing_order INTEGER NOT NULL,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    processing_time_ms INTEGER, -- Time taken to process this item

    -- Results
    success BOOLEAN,
    result_data JSONB DEFAULT '{}'::JSONB,
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    -- Constraints
    CONSTRAINT valid_retry_count CHECK (
        retry_count >= 0 AND retry_count <= max_retries
    )
);

-- Indexes
CREATE INDEX idx_bulk_items_operation ON bulk_operation_items (
    bulk_operation_id
);
CREATE INDEX idx_bulk_items_target ON bulk_operation_items (
    target_id, target_entity_type
);
CREATE INDEX idx_bulk_items_status ON bulk_operation_items (status);
CREATE INDEX idx_bulk_items_order ON bulk_operation_items (
    bulk_operation_id, processing_order
);

-- =====================================================
-- TABLE: bulk_operation_results
-- Detailed results/errors for each item
-- =====================================================

CREATE TABLE bulk_operation_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Relationship
    bulk_operation_id UUID NOT NULL REFERENCES bulk_operations (
        id
    ) ON DELETE CASCADE,
    bulk_operation_item_id UUID NOT NULL REFERENCES bulk_operation_items (
        id
    ) ON DELETE CASCADE,

    -- Result Details
    success BOOLEAN NOT NULL,
    -- 'email_sent', 'tag_added', 'record_exported', 'field_updated'
    action_taken VARCHAR(100),

    -- Data
    result_data JSONB DEFAULT '{}'::JSONB,
    error_code VARCHAR(50),
    error_message TEXT,
    error_details JSONB DEFAULT '{}'::JSONB,

    -- Metadata
    processing_time_ms INTEGER,
    retry_attempt INTEGER DEFAULT 0,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_bulk_results_operation ON bulk_operation_results (
    bulk_operation_id
);
CREATE INDEX idx_bulk_results_item ON bulk_operation_results (
    bulk_operation_item_id
);
CREATE INDEX idx_bulk_results_success ON bulk_operation_results (success);

-- =====================================================
-- TRIGGERS
-- =====================================================

-- Update updated_at timestamp
CREATE TRIGGER trigger_bulk_operations_updated_at
BEFORE UPDATE ON bulk_operations
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_bulk_operation_items_updated_at
BEFORE UPDATE ON bulk_operation_items
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- FUNCTIONS
-- =====================================================

-- Function to update bulk operation progress
CREATE OR REPLACE FUNCTION update_bulk_operation_progress()
RETURNS TRIGGER AS $$
BEGIN
  -- Update the parent bulk_operation counts
  UPDATE bulk_operations
  SET
    items_processed = (
      SELECT COUNT(*)
      FROM bulk_operation_items
      WHERE bulk_operation_id = NEW.bulk_operation_id
      AND status IN ('success', 'failed', 'skipped')
    ),
    items_succeeded = (
      SELECT COUNT(*)
      FROM bulk_operation_items
      WHERE bulk_operation_id = NEW.bulk_operation_id
      AND status = 'success'
    ),
    items_failed = (
      SELECT COUNT(*)
      FROM bulk_operation_items
      WHERE bulk_operation_id = NEW.bulk_operation_id
      AND status = 'failed'
    ),
    items_skipped = (
      SELECT COUNT(*)
      FROM bulk_operation_items
      WHERE bulk_operation_id = NEW.bulk_operation_id
      AND status = 'skipped'
    ),
    updated_at = NOW()
  WHERE id = NEW.bulk_operation_id;

  -- Auto-complete the bulk operation if all items are processed
  IF (
    SELECT items_processed >= total_items
    FROM bulk_operations
    WHERE id = NEW.bulk_operation_id
  ) THEN
    UPDATE bulk_operations
    SET
      status = CASE
        WHEN items_failed > 0 AND items_succeeded = 0 THEN 'failed'::bulk_operation_status
        ELSE 'completed'::bulk_operation_status
      END,
      completed_at = NOW()
    WHERE id = NEW.bulk_operation_id
    AND status NOT IN ('completed', 'failed', 'cancelled');
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update progress when item status changes
CREATE TRIGGER trigger_update_bulk_progress
AFTER INSERT OR UPDATE OF status ON bulk_operation_items
FOR EACH ROW
EXECUTE FUNCTION update_bulk_operation_progress();

-- Function to start a bulk operation
CREATE OR REPLACE FUNCTION start_bulk_operation(
    p_operation_id UUID
)
RETURNS VOID AS $$
BEGIN
  UPDATE bulk_operations
  SET
    status = 'processing'::bulk_operation_status,
    started_at = NOW(),
    -- Estimate 100ms per item as baseline
    estimated_completion_at = NOW() + (total_items * INTERVAL '100 milliseconds')
  WHERE id = p_operation_id
  AND status = 'pending';
END;
$$ LANGUAGE plpgsql;

-- Function to cancel a bulk operation
CREATE OR REPLACE FUNCTION cancel_bulk_operation(
    p_operation_id UUID
)
RETURNS VOID AS $$
BEGIN
  UPDATE bulk_operations
  SET
    status = 'cancelled'::bulk_operation_status,
    completed_at = NOW()
  WHERE id = p_operation_id
  AND status IN ('pending', 'processing');

  -- Mark all pending items as skipped
  UPDATE bulk_operation_items
  SET
    status = 'skipped'::bulk_item_status,
    completed_at = NOW()
  WHERE bulk_operation_id = p_operation_id
  AND status = 'pending';
END;
$$ LANGUAGE plpgsql;

-- Function to retry failed items
CREATE OR REPLACE FUNCTION retry_failed_items(
    p_operation_id UUID
)
RETURNS INTEGER AS $$
DECLARE
  v_retry_count INTEGER;
BEGIN
  -- Reset failed items that haven't exceeded max retries
  UPDATE bulk_operation_items
  SET
    status = 'pending'::bulk_item_status,
    retry_count = retry_count + 1,
    error_message = NULL,
    updated_at = NOW()
  WHERE bulk_operation_id = p_operation_id
  AND status = 'failed'
  AND retry_count < max_retries;

  GET DIAGNOSTICS v_retry_count = ROW_COUNT;

  -- Reset the bulk operation to processing if items were reset
  IF v_retry_count > 0 THEN
    UPDATE bulk_operations
    SET
      status = 'processing'::bulk_operation_status,
      updated_at = NOW()
    WHERE id = p_operation_id;
  END IF;

  RETURN v_retry_count;
END;
$$ LANGUAGE plpgsql;

-- Function to get bulk operation statistics
CREATE OR REPLACE FUNCTION get_bulk_operation_stats(
    p_employee_id UUID DEFAULT NULL,
    p_days INTEGER DEFAULT 30
)
RETURNS TABLE (
    total_operations INTEGER,
    completed_operations INTEGER,
    failed_operations INTEGER,
    total_items_processed INTEGER,
    success_rate NUMERIC,
    avg_processing_time_seconds NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*)::INTEGER AS total_operations,
    COUNT(*) FILTER (WHERE status = 'completed')::INTEGER AS completed_operations,
    COUNT(*) FILTER (WHERE status = 'failed')::INTEGER AS failed_operations,
    COALESCE(SUM(items_processed), 0)::INTEGER AS total_items_processed,
    CASE
      WHEN SUM(items_processed) > 0
      THEN ROUND((SUM(items_succeeded)::NUMERIC / SUM(items_processed)) * 100, 2)
      ELSE 0
    END AS success_rate,
    ROUND(AVG(EXTRACT(EPOCH FROM (completed_at - started_at))), 2) AS avg_processing_time_seconds
  FROM bulk_operations
  WHERE
    (p_employee_id IS NULL OR employee_id = p_employee_id)
    AND created_at >= NOW() - (p_days || ' days')::INTERVAL;
END;
$$ LANGUAGE plpgsql STABLE;

-- =====================================================
-- RLS POLICIES
-- =====================================================

-- Enable RLS
ALTER TABLE bulk_operations ENABLE ROW LEVEL SECURITY;
ALTER TABLE bulk_operation_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE bulk_operation_results ENABLE ROW LEVEL SECURITY;

-- Bulk Operations Policies
CREATE POLICY "Employees can view their own bulk operations"
ON bulk_operations FOR SELECT
USING (
    employee_id IN (
        SELECT id FROM employees
        WHERE auth_user_id = auth.uid()
    )
);

CREATE POLICY "Employees can create bulk operations"
ON bulk_operations FOR INSERT
WITH CHECK (
    employee_id IN (
        SELECT id FROM employees
        WHERE auth_user_id = auth.uid()
    )
);

CREATE POLICY "Employees can update their own bulk operations"
ON bulk_operations FOR UPDATE
USING (
    employee_id IN (
        SELECT id FROM employees
        WHERE auth_user_id = auth.uid()
    )
);

-- Bulk Operation Items Policies
CREATE POLICY "Employees can view items for their bulk operations"
ON bulk_operation_items FOR SELECT
USING (
    bulk_operation_id IN (
        SELECT id FROM bulk_operations
        WHERE employee_id IN (
            SELECT id FROM employees
            WHERE auth_user_id = auth.uid()
        )
    )
);

CREATE POLICY "Employees can manage items for their bulk operations"
ON bulk_operation_items FOR ALL
USING (
    bulk_operation_id IN (
        SELECT id FROM bulk_operations
        WHERE employee_id IN (
            SELECT id FROM employees
            WHERE auth_user_id = auth.uid()
        )
    )
);

-- Bulk Operation Results Policies
CREATE POLICY "Employees can view results for their bulk operations"
ON bulk_operation_results FOR SELECT
USING (
    bulk_operation_id IN (
        SELECT id FROM bulk_operations
        WHERE employee_id IN (
            SELECT id FROM employees
            WHERE auth_user_id = auth.uid()
        )
    )
);

CREATE POLICY "Employees can create results for their bulk operations"
ON bulk_operation_results FOR INSERT
WITH CHECK (
    bulk_operation_id IN (
        SELECT id FROM bulk_operations
        WHERE employee_id IN (
            SELECT id FROM employees
            WHERE auth_user_id = auth.uid()
        )
    )
);

-- =====================================================
-- COMMENTS FOR DOCUMENTATION
-- =====================================================

COMMENT ON TABLE bulk_operations IS 'Track bulk operation jobs including email, tag, export, and update operations';
COMMENT ON TABLE bulk_operation_items IS 'Individual items in a bulk operation with processing status';
COMMENT ON TABLE bulk_operation_results IS 'Detailed results and errors for each processed item';

COMMENT ON COLUMN bulk_operations.operation_config IS 'JSONB configuration specific to operation type (template, tags, export settings, etc.)';
COMMENT ON COLUMN bulk_operations.target_ids IS 'Array of UUIDs for items to process in this bulk operation';
COMMENT ON COLUMN bulk_operations.result_file_url IS 'For exports, the URL to download the generated file';
COMMENT ON COLUMN bulk_operation_items.processing_order IS 'Order in which items should be processed (allows for prioritization)';
COMMENT ON COLUMN bulk_operation_items.retry_count IS 'Number of times this item has been retried after failure';
