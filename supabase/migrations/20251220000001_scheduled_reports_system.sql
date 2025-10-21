-- Scheduled Reports System
-- Automated report generation and delivery

-- =====================================================
-- REPORT CONFIGURATIONS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS report_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Report details
    name TEXT NOT NULL,
    description TEXT,
    report_type TEXT NOT NULL CHECK (report_type IN (
        'revenue',
        'bookings',
        'technician_performance',
        'customer_satisfaction',
        'payment_collection',
        'equipment_sales',
        'service_requests',
        'cash_flow',
        'aging_receivables', 'inventory', 'custom'
    )),

    -- Schedule
    frequency TEXT NOT NULL CHECK (
        frequency IN ('daily', 'weekly', 'monthly', 'quarterly')
    ),
    schedule_time TIME DEFAULT '08:00:00', -- Time of day to run
    -- For weekly reports (0=Sunday)
    schedule_day_of_week INTEGER CHECK (schedule_day_of_week BETWEEN 0 AND 6),
    -- For monthly reports
    schedule_day_of_month INTEGER CHECK (
        schedule_day_of_month BETWEEN 1 AND 31
    ),

    -- Format
    format TEXT NOT NULL CHECK (
        format IN ('csv', 'pdf', 'xlsx', 'json')
    ) DEFAULT 'csv',

    -- Recipients
    recipients TEXT [] NOT NULL DEFAULT '{}',
    cc_recipients TEXT [] DEFAULT '{}',

    -- Filters (JSONB for flexibility)
    filters JSONB DEFAULT '{}',
    columns TEXT [] DEFAULT '{}', -- Specific columns to include
    sort_by TEXT,
    sort_order TEXT CHECK (sort_order IN ('asc', 'desc')) DEFAULT 'desc',

    -- Status
    enabled BOOLEAN DEFAULT true,
    last_run_at TIMESTAMPTZ,
    next_run_at TIMESTAMPTZ,
    last_status TEXT CHECK (last_status IN ('success', 'failed', 'pending')),

    -- Owner
    created_by UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,

    -- Metadata
    metadata JSONB DEFAULT '{}',

    -- Audit
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX idx_report_configs_enabled ON report_configs (
    enabled
) WHERE enabled
= true;
CREATE INDEX idx_report_configs_next_run ON report_configs (
    next_run_at
) WHERE enabled
= true;
CREATE INDEX idx_report_configs_type ON report_configs (report_type);
CREATE INDEX idx_report_configs_frequency ON report_configs (frequency);

-- =====================================================
-- REPORT HISTORY TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS report_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Report reference
    report_config_id UUID REFERENCES report_configs (id) ON DELETE CASCADE,
    report_type TEXT NOT NULL,
    frequency TEXT NOT NULL,
    format TEXT NOT NULL,

    -- Execution details
    generated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    execution_time_ms INTEGER, -- Time taken to generate
    file_size_bytes INTEGER,
    file_path TEXT, -- S3 path or local path

    -- Status
    status TEXT NOT NULL CHECK (
        status IN ('success', 'failed', 'partial')
    ) DEFAULT 'success',
    error_message TEXT,

    -- Recipients
    recipients TEXT [] NOT NULL DEFAULT '{}',
    delivered_at TIMESTAMPTZ,

    -- Data stats
    rows_exported INTEGER,
    date_range_start DATE,
    date_range_end DATE,

    -- Metadata
    metadata JSONB DEFAULT '{}',

    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX idx_report_history_config_id ON report_history (report_config_id);
CREATE INDEX idx_report_history_generated_at ON report_history (
    generated_at DESC
);
CREATE INDEX idx_report_history_status ON report_history (status);
CREATE INDEX idx_report_history_type ON report_history (
    report_type, generated_at DESC
);

-- =====================================================
-- FUNCTIONS
-- =====================================================

-- Function: Calculate next run time
CREATE OR REPLACE FUNCTION calculate_next_report_run(
    p_frequency TEXT,
    p_schedule_time TIME,
    p_schedule_day_of_week INTEGER,
    p_schedule_day_of_month INTEGER,
    p_from_time TIMESTAMPTZ DEFAULT now()
)
RETURNS TIMESTAMPTZ AS $$
DECLARE
  v_next_run TIMESTAMPTZ;
  v_current_date DATE;
  v_current_dow INTEGER;
BEGIN
  v_current_date := p_from_time::DATE;
  v_current_dow := EXTRACT(DOW FROM p_from_time);

  CASE p_frequency
    WHEN 'daily' THEN
      -- Run at specified time each day
      v_next_run := (v_current_date + INTERVAL '1 day' + p_schedule_time)::TIMESTAMPTZ;
      IF v_next_run <= p_from_time THEN
        v_next_run := v_next_run + INTERVAL '1 day';
      END IF;

    WHEN 'weekly' THEN
      -- Run on specific day of week at specified time
      IF p_schedule_day_of_week IS NULL THEN
        RAISE EXCEPTION 'schedule_day_of_week required for weekly frequency';
      END IF;

      v_next_run := (v_current_date + ((p_schedule_day_of_week - v_current_dow + 7) % 7)::INTEGER + p_schedule_time)::TIMESTAMPTZ;
      IF v_next_run <= p_from_time THEN
        v_next_run := v_next_run + INTERVAL '7 days';
      END IF;

    WHEN 'monthly' THEN
      -- Run on specific day of month at specified time
      IF p_schedule_day_of_month IS NULL THEN
        RAISE EXCEPTION 'schedule_day_of_month required for monthly frequency';
      END IF;

      v_next_run := make_timestamptz(
        EXTRACT(YEAR FROM p_from_time)::INTEGER,
        EXTRACT(MONTH FROM p_from_time)::INTEGER,
        LEAST(p_schedule_day_of_month, EXTRACT(DAY FROM (DATE_TRUNC('month', p_from_time) + INTERVAL '1 month' - INTERVAL '1 day'))::INTEGER),
        EXTRACT(HOUR FROM p_schedule_time)::INTEGER,
        EXTRACT(MINUTE FROM p_schedule_time)::INTEGER,
        0,
        'UTC'
      );

      IF v_next_run <= p_from_time THEN
        v_next_run := v_next_run + INTERVAL '1 month';
      END IF;

    WHEN 'quarterly' THEN
      -- Run on first day of quarter at specified time
      v_next_run := DATE_TRUNC('quarter', p_from_time) + INTERVAL '3 months' + p_schedule_time;

      IF v_next_run <= p_from_time THEN
        v_next_run := v_next_run + INTERVAL '3 months';
      END IF;

    ELSE
      RAISE EXCEPTION 'Invalid frequency: %', p_frequency;
  END CASE;

  RETURN v_next_run;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function: Update next run time after execution
CREATE OR REPLACE FUNCTION update_report_next_run()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE report_configs
  SET
    last_run_at = NEW.generated_at,
    last_status = NEW.status,
    next_run_at = calculate_next_report_run(
      frequency,
      schedule_time,
      schedule_day_of_week,
      schedule_day_of_month,
      NEW.generated_at
    ),
    updated_at = NOW()
  WHERE id = NEW.report_config_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_report_next_run
AFTER INSERT ON report_history
FOR EACH ROW
EXECUTE FUNCTION update_report_next_run();

-- Function: Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_report_config_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_report_config_timestamp
BEFORE UPDATE ON report_configs
FOR EACH ROW
EXECUTE FUNCTION update_report_config_timestamp();

-- Function: Get due reports
CREATE OR REPLACE FUNCTION get_due_reports()
RETURNS TABLE (
    id UUID,
    name TEXT,
    report_type TEXT,
    frequency TEXT,
    format TEXT,
    recipients TEXT [],
    filters JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    rc.id,
    rc.name,
    rc.report_type,
    rc.frequency,
    rc.format,
    rc.recipients,
    rc.filters
  FROM report_configs rc
  WHERE rc.enabled = true
    AND (rc.next_run_at IS NULL OR rc.next_run_at <= NOW())
  ORDER BY rc.next_run_at NULLS FIRST;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- RLS POLICIES
-- =====================================================

ALTER TABLE report_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_history ENABLE ROW LEVEL SECURITY;

-- Admin and managers can manage all report configs
CREATE POLICY "Admins can manage report configs"
ON report_configs FOR ALL
USING (
    auth.uid() IN (
        SELECT id
        FROM employees
        WHERE position IN ('admin', 'manager', 'ceo') AND active = true
    )
);

-- Employees can view report configs
CREATE POLICY "Employees can view report configs"
ON report_configs FOR SELECT
USING (
    auth.uid() IN (
        SELECT id FROM employees
        WHERE active = true
    )
);

-- Admins and managers can view all report history
CREATE POLICY "Admins can view report history"
ON report_history FOR SELECT
USING (
    auth.uid() IN (
        SELECT id
        FROM employees
        WHERE position IN ('admin', 'manager', 'ceo') AND active = true
    )
);

-- Service role can manage all
CREATE POLICY "Service role can manage reports"
ON report_configs FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role');

CREATE POLICY "Service role can manage report history"
ON report_history FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role');

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON TABLE report_configs IS 'Configuration for scheduled automated reports';
COMMENT ON TABLE report_history IS 'History of generated reports';
COMMENT ON FUNCTION calculate_next_report_run IS 'Calculate the next run time for a scheduled report';
COMMENT ON FUNCTION get_due_reports IS 'Get all reports that are due to run';
