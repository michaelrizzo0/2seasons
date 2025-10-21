-- Reconciliation Jobs System
-- Automated data integrity checks and corrections

-- =====================================================
-- RECONCILIATION JOBS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS reconciliation_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Job details
    name TEXT NOT NULL,
    description TEXT,
    job_type TEXT NOT NULL CHECK (job_type IN (
        'payment_invoice_match', -- Match payments to invoices
        'booking_invoice_match', -- Ensure all bookings have invoices
        'inventory_count', -- Reconcile inventory counts
        'customer_balance', -- Reconcile customer account balances
        'employee_hours', -- Reconcile employee hours
        'stripe_sync', -- Sync with Stripe
        'quickbooks_sync', -- Sync with QuickBooks
        'calendar_sync', -- Sync with Google Calendar
        'duplicate_detection', -- Find duplicate records
        'orphan_cleanup', -- Clean up orphaned records
        'data_validation', -- Validate data integrity
        'custom' -- Custom SQL-based reconciliation
    )),

    -- Schedule
    frequency TEXT NOT NULL CHECK (frequency IN (
        'hourly', 'daily', 'weekly', 'monthly', 'manual'
    )) DEFAULT 'daily',
    -- Time to run (for daily/weekly/monthly)
    schedule_time TIME DEFAULT '02:00:00',
    schedule_day_of_week INTEGER CHECK (schedule_day_of_week BETWEEN 0 AND 6),

    -- Configuration
    auto_fix BOOLEAN DEFAULT false, -- Automatically fix discrepancies
    fix_threshold INTEGER DEFAULT 10, -- Max items to auto-fix per run
    notify_on_discrepancy BOOLEAN DEFAULT true,
    alert_recipients TEXT [] DEFAULT '{}',

    -- Custom query (for custom job types)
    reconciliation_query TEXT,
    fix_query TEXT, -- Query to fix discrepancies

    -- Thresholds
    error_threshold INTEGER DEFAULT 100, -- Max errors before alerting
    warning_threshold INTEGER DEFAULT 10, -- Warn if discrepancies exceed this

    -- Status
    enabled BOOLEAN DEFAULT true,
    last_run_at TIMESTAMPTZ,
    next_run_at TIMESTAMPTZ,
    last_status TEXT CHECK (
        last_status IN ('success', 'warning', 'error', 'failed')
    ),
    last_discrepancy_count INTEGER DEFAULT 0,

    -- Metadata
    metadata JSONB DEFAULT '{}',

    -- Audit
    created_by UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX idx_reconciliation_jobs_enabled ON reconciliation_jobs (
    enabled
) WHERE enabled
= true;
CREATE INDEX idx_reconciliation_jobs_type ON reconciliation_jobs (job_type);
CREATE INDEX idx_reconciliation_jobs_frequency ON reconciliation_jobs (
    frequency
);
CREATE INDEX idx_reconciliation_jobs_next_run ON reconciliation_jobs (
    next_run_at
) WHERE enabled
= true;

-- =====================================================
-- RECONCILIATION RUNS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS reconciliation_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Job reference
    reconciliation_job_id UUID REFERENCES reconciliation_jobs (
        id
    ) ON DELETE CASCADE,
    job_name TEXT NOT NULL,
    job_type TEXT NOT NULL,

    -- Execution details
    started_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    completed_at TIMESTAMPTZ,
    duration_ms INTEGER,

    -- Results
    status TEXT NOT NULL CHECK (status IN (
        'running', 'success', 'warning', 'error', 'failed'
    )) DEFAULT 'running',
    error_message TEXT,

    -- Discrepancies found
    discrepancies_found INTEGER DEFAULT 0,
    discrepancies_fixed INTEGER DEFAULT 0,
    discrepancies_remaining INTEGER DEFAULT 0,

    -- Statistics
    records_checked INTEGER DEFAULT 0,
    records_matched INTEGER DEFAULT 0,
    records_unmatched INTEGER DEFAULT 0,

    -- Details
    discrepancy_details JSONB DEFAULT '[]', -- Array of discrepancy objects
    fix_summary JSONB DEFAULT '{}', -- Summary of fixes applied

    -- Metadata
    metadata JSONB DEFAULT '{}',

    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX idx_reconciliation_runs_job_id ON reconciliation_runs (
    reconciliation_job_id
);
CREATE INDEX idx_reconciliation_runs_started_at ON reconciliation_runs (
    started_at DESC
);
CREATE INDEX idx_reconciliation_runs_status ON reconciliation_runs (status);
CREATE INDEX idx_reconciliation_runs_job_type ON reconciliation_runs (
    job_type, started_at DESC
);

-- =====================================================
-- DISCREPANCY RECORDS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS discrepancy_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Run reference
    reconciliation_run_id UUID REFERENCES reconciliation_runs (
        id
    ) ON DELETE CASCADE,
    reconciliation_job_id UUID REFERENCES reconciliation_jobs (
        id
    ) ON DELETE CASCADE,

    -- Discrepancy details
    discrepancy_type TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (
        severity IN ('low', 'medium', 'high', 'critical')
    ) DEFAULT 'medium',

    -- Affected records
    entity_type TEXT NOT NULL, -- e.g., 'invoice', 'payment', 'booking'
    entity_id UUID,
    entity_reference TEXT, -- Human-readable reference (e.g., invoice number)

    -- Issue description
    description TEXT NOT NULL,
    expected_value TEXT,
    actual_value TEXT,
    difference DECIMAL(10, 2),

    -- Resolution
    status TEXT NOT NULL CHECK (status IN (
        'detected', 'investigating', 'fixed', 'ignored', 'cant_fix'
    )) DEFAULT 'detected',

    auto_fixed BOOLEAN DEFAULT false,
    fix_applied_at TIMESTAMPTZ,
    fix_description TEXT,

    manually_reviewed BOOLEAN DEFAULT false,
    reviewed_by UUID REFERENCES employees (id),
    reviewed_at TIMESTAMPTZ,
    resolution_notes TEXT,

    -- Context
    context_data JSONB DEFAULT '{}',

    -- Metadata
    metadata JSONB DEFAULT '{}',

    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX idx_discrepancy_records_run_id ON discrepancy_records (
    reconciliation_run_id
);
CREATE INDEX idx_discrepancy_records_job_id ON discrepancy_records (
    reconciliation_job_id
);
CREATE INDEX idx_discrepancy_records_status ON discrepancy_records (status);
CREATE INDEX idx_discrepancy_records_severity ON discrepancy_records (
    severity, created_at DESC
);
CREATE INDEX idx_discrepancy_records_entity ON discrepancy_records (
    entity_type, entity_id
);
CREATE INDEX idx_discrepancy_records_unresolved ON discrepancy_records (
    status, severity
)
WHERE status IN ('detected', 'investigating');

-- =====================================================
-- FUNCTIONS
-- =====================================================

-- Function: Run payment-invoice reconciliation
CREATE OR REPLACE FUNCTION reconcile_payments_to_invoices()
RETURNS TABLE (
    invoice_id UUID,
    invoice_number TEXT,
    invoice_total DECIMAL(10, 2),
    payments_total DECIMAL(10, 2),
    difference DECIMAL(10, 2),
    status TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    i.id as invoice_id,
    i.invoice_number,
    i.total as invoice_total,
    COALESCE(SUM(p.amount), 0) as payments_total,
    i.total - COALESCE(SUM(p.amount), 0) as difference,
    CASE
      WHEN i.total = COALESCE(SUM(p.amount), 0) THEN 'matched'
      WHEN i.total > COALESCE(SUM(p.amount), 0) THEN 'underpaid'
      ELSE 'overpaid'
    END as status
  FROM invoices i
  LEFT JOIN payments p ON p.invoice_id = i.id AND p.status = 'completed'
  WHERE i.status != 'cancelled'
  GROUP BY i.id, i.invoice_number, i.total
  HAVING i.total != COALESCE(SUM(p.amount), 0);
END;
$$ LANGUAGE plpgsql;

-- Function: Find orphaned payments (payments without invoices)
CREATE OR REPLACE FUNCTION find_orphaned_payments()
RETURNS TABLE (
    payment_id UUID,
    amount DECIMAL(10, 2),
    customer_id UUID,
    created_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.amount,
    p.customer_id,
    p.created_at
  FROM payments p
  WHERE p.invoice_id IS NULL
    AND p.booking_id IS NULL
    AND p.status = 'completed'
    AND p.created_at < NOW() - INTERVAL '24 hours'; -- Give 24h grace period
END;
$$ LANGUAGE plpgsql;

-- Function: Find bookings without invoices
CREATE OR REPLACE FUNCTION find_bookings_without_invoices()
RETURNS TABLE (
    booking_id UUID,
    service_type TEXT,
    total_price DECIMAL(10, 2),
    scheduled_date DATE,
    status TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    b.id,
    b.service_type,
    b.total_price,
    b.scheduled_date,
    b.status
  FROM bookings b
  WHERE NOT EXISTS (
    SELECT 1 FROM invoices i WHERE i.booking_id = b.id
  )
  AND b.status = 'completed'
  AND b.scheduled_date < CURRENT_DATE - INTERVAL '7 days'; -- Completed over 7 days ago
END;
$$ LANGUAGE plpgsql;

-- Function: Find duplicate customers
CREATE OR REPLACE FUNCTION find_duplicate_customers()
RETURNS TABLE (
    email TEXT,
    phone TEXT,
    customer_ids UUID [],
    customer_count INTEGER
) AS $$
BEGIN
  RETURN QUERY
  -- Find by email
  SELECT
    c.email,
    NULL::TEXT as phone,
    ARRAY_AGG(c.id) as customer_ids,
    COUNT(*)::INTEGER as customer_count
  FROM customers c
  WHERE c.email IS NOT NULL
  GROUP BY c.email
  HAVING COUNT(*) > 1

  UNION ALL

  -- Find by phone
  SELECT
    NULL::TEXT as email,
    c.phone,
    ARRAY_AGG(c.id) as customer_ids,
    COUNT(*)::INTEGER as customer_count
  FROM customers c
  WHERE c.phone IS NOT NULL
  GROUP BY c.phone
  HAVING COUNT(*) > 1;
END;
$$ LANGUAGE plpgsql;

-- Function: Calculate next run time for reconciliation job
CREATE OR REPLACE FUNCTION calculate_next_reconciliation_run(
    p_frequency TEXT,
    p_schedule_time TIME,
    p_schedule_day_of_week INTEGER,
    p_from_time TIMESTAMPTZ DEFAULT now()
)
RETURNS TIMESTAMPTZ AS $$
DECLARE
  v_next_run TIMESTAMPTZ;
  v_current_date DATE;
BEGIN
  v_current_date := p_from_time::DATE;

  CASE p_frequency
    WHEN 'hourly' THEN
      v_next_run := DATE_TRUNC('hour', p_from_time) + INTERVAL '1 hour';

    WHEN 'daily' THEN
      v_next_run := (v_current_date + INTERVAL '1 day' + p_schedule_time)::TIMESTAMPTZ;
      IF v_next_run <= p_from_time THEN
        v_next_run := v_next_run + INTERVAL '1 day';
      END IF;

    WHEN 'weekly' THEN
      IF p_schedule_day_of_week IS NULL THEN
        RAISE EXCEPTION 'schedule_day_of_week required for weekly frequency';
      END IF;

      v_next_run := (
        v_current_date
        + ((p_schedule_day_of_week - EXTRACT(DOW FROM p_from_time)::INTEGER + 7) % 7)::INTEGER
        + p_schedule_time
      )::TIMESTAMPTZ;

      IF v_next_run <= p_from_time THEN
        v_next_run := v_next_run + INTERVAL '7 days';
      END IF;

    WHEN 'monthly' THEN
      v_next_run := (DATE_TRUNC('month', p_from_time) + INTERVAL '1 month' + p_schedule_time)::TIMESTAMPTZ;
      IF v_next_run <= p_from_time THEN
        v_next_run := v_next_run + INTERVAL '1 month';
      END IF;

    WHEN 'manual' THEN
      RETURN NULL; -- Manual jobs don't have next run time

    ELSE
      RAISE EXCEPTION 'Invalid frequency: %', p_frequency;
  END CASE;

  RETURN v_next_run;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function: Update next run after execution
CREATE OR REPLACE FUNCTION update_reconciliation_next_run()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status != 'running' AND NEW.completed_at IS NOT NULL THEN
    UPDATE reconciliation_jobs
    SET
      last_run_at = NEW.completed_at,
      last_status = NEW.status,
      last_discrepancy_count = NEW.discrepancies_found,
      next_run_at = calculate_next_reconciliation_run(
        frequency,
        schedule_time,
        schedule_day_of_week,
        NEW.completed_at
      ),
      updated_at = NOW()
    WHERE id = NEW.reconciliation_job_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_reconciliation_next_run
AFTER INSERT OR UPDATE ON reconciliation_runs
FOR EACH ROW
EXECUTE FUNCTION update_reconciliation_next_run();

-- Function: Update timestamps
CREATE OR REPLACE FUNCTION update_reconciliation_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_reconciliation_job_timestamp
BEFORE UPDATE ON reconciliation_jobs
FOR EACH ROW
EXECUTE FUNCTION update_reconciliation_timestamp();

CREATE TRIGGER trigger_update_discrepancy_record_timestamp
BEFORE UPDATE ON discrepancy_records
FOR EACH ROW
EXECUTE FUNCTION update_reconciliation_timestamp();

-- Function: Get reconciliation summary
CREATE OR REPLACE FUNCTION get_reconciliation_summary()
RETURNS TABLE (
    total_jobs INTEGER,
    enabled_jobs INTEGER,
    last_24h_runs INTEGER,
    last_24h_discrepancies INTEGER,
    unresolved_critical INTEGER,
    unresolved_high INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    (SELECT COUNT(*)::INTEGER FROM reconciliation_jobs),
    (SELECT COUNT(*)::INTEGER FROM reconciliation_jobs WHERE enabled = true),
    (SELECT COUNT(*)::INTEGER FROM reconciliation_runs WHERE started_at >= NOW() - INTERVAL '24 hours'),
    (SELECT COALESCE(SUM(discrepancies_found), 0)::INTEGER FROM reconciliation_runs WHERE started_at >= NOW() - INTERVAL '24 hours'),
    (SELECT COUNT(*)::INTEGER FROM discrepancy_records WHERE status IN ('detected', 'investigating') AND severity = 'critical'),
    (SELECT COUNT(*)::INTEGER FROM discrepancy_records WHERE status IN ('detected', 'investigating') AND severity = 'high');
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- RLS POLICIES
-- =====================================================

ALTER TABLE reconciliation_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE reconciliation_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE discrepancy_records ENABLE ROW LEVEL SECURITY;

-- Admins can manage reconciliation jobs
CREATE POLICY "Admins can manage reconciliation jobs"
ON reconciliation_jobs FOR ALL
USING (
    auth.uid() IN (
        SELECT id
        FROM employees
        WHERE position IN ('admin', 'manager', 'ceo') AND active = true
    )
);

-- Employees can view reconciliation jobs
CREATE POLICY "Employees can view reconciliation jobs"
ON reconciliation_jobs FOR SELECT
USING (
    auth.uid() IN (
        SELECT id FROM employees
        WHERE active = true
    )
);

-- Employees can view reconciliation runs
CREATE POLICY "Employees can view reconciliation runs"
ON reconciliation_runs FOR SELECT
USING (
    auth.uid() IN (
        SELECT id FROM employees
        WHERE active = true
    )
);

-- Employees can view discrepancy records
CREATE POLICY "Employees can view discrepancies"
ON discrepancy_records FOR SELECT
USING (
    auth.uid() IN (
        SELECT id FROM employees
        WHERE active = true
    )
);

-- Admins can manage discrepancy records
CREATE POLICY "Admins can manage discrepancies"
ON discrepancy_records FOR ALL
USING (
    auth.uid() IN (
        SELECT id
        FROM employees
        WHERE position IN ('admin', 'manager', 'ceo') AND active = true
    )
);

-- Service role can manage all
CREATE POLICY "Service role can manage reconciliation jobs"
ON reconciliation_jobs FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role');

CREATE POLICY "Service role can manage reconciliation runs"
ON reconciliation_runs FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role');

CREATE POLICY "Service role can manage discrepancies"
ON discrepancy_records FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role');

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON TABLE reconciliation_jobs IS 'Automated data integrity reconciliation jobs';
COMMENT ON TABLE reconciliation_runs IS 'History of reconciliation job executions';
COMMENT ON TABLE discrepancy_records IS 'Individual discrepancies found during reconciliation';
COMMENT ON FUNCTION reconcile_payments_to_invoices IS 'Find mismatches between payments and invoices';
COMMENT ON FUNCTION find_orphaned_payments IS 'Find payments not linked to invoices or bookings';
COMMENT ON FUNCTION find_bookings_without_invoices IS 'Find completed bookings without invoices';
COMMENT ON FUNCTION find_duplicate_customers IS 'Find duplicate customer records';
COMMENT ON FUNCTION get_reconciliation_summary IS 'Get summary of reconciliation system status';
