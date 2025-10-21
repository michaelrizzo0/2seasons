-- =====================================================
-- Payroll Integration Migration
-- Framework for integrating with QuickBooks, ADP, Gusto, Paychex
-- =====================================================

-- Create payroll integrations table
CREATE TABLE IF NOT EXISTS payroll_integrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider TEXT CHECK (
        provider IN ('quickbooks', 'adp', 'gusto', 'paychex', 'manual')
    ) NOT NULL,
    is_active BOOLEAN DEFAULT false,
    api_key_encrypted TEXT,
    client_id TEXT,
    company_id TEXT,
    last_sync_at TIMESTAMPTZ,
    sync_frequency TEXT CHECK (
        sync_frequency IN ('daily', 'weekly', 'biweekly', 'monthly')
    ) DEFAULT 'biweekly',
    config JSONB DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create payroll sync log
CREATE TABLE IF NOT EXISTS payroll_sync_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    integration_id UUID REFERENCES payroll_integrations (id) ON DELETE CASCADE,
    sync_started_at TIMESTAMPTZ NOT NULL,
    sync_completed_at TIMESTAMPTZ,
    status TEXT CHECK (
        status IN ('pending', 'processing', 'completed', 'failed')
    ) DEFAULT 'pending',
    records_synced INTEGER DEFAULT 0,
    errors JSONB DEFAULT '[]'::JSONB,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Create payroll export batches
CREATE TABLE IF NOT EXISTS payroll_export_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    integration_id UUID REFERENCES payroll_integrations (id) ON DELETE SET NULL,
    pay_period_start DATE NOT NULL,
    pay_period_end DATE NOT NULL,
    export_format TEXT CHECK (
        export_format IN ('csv', 'json', 'xml', 'api')
    ) DEFAULT 'csv',
    file_url TEXT,
    exported_by UUID REFERENCES employees (id) ON DELETE SET NULL,
    exported_at TIMESTAMPTZ DEFAULT now(),
    status TEXT CHECK (
        status IN ('draft', 'exported', 'imported', 'processed')
    ) DEFAULT 'draft',
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Create payroll export items (links to payroll_data)
CREATE TABLE IF NOT EXISTS payroll_export_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id UUID REFERENCES payroll_export_batches (id) ON DELETE CASCADE,
    payroll_data_id UUID REFERENCES payroll_data (id) ON DELETE CASCADE,
    employee_external_id TEXT, -- ID in external payroll system
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Add employee payroll fields
-- External payroll system ID
ALTER TABLE employees ADD COLUMN IF NOT EXISTS payroll_id TEXT;
ALTER TABLE employees ADD COLUMN IF NOT EXISTS hourly_rate DECIMAL(10, 2);
ALTER TABLE employees ADD COLUMN IF NOT EXISTS salary_annual DECIMAL(10, 2);
ALTER TABLE employees ADD COLUMN IF NOT EXISTS pay_type TEXT CHECK (
    pay_type IN ('hourly', 'salary')
) DEFAULT 'hourly';
ALTER TABLE employees ADD COLUMN IF NOT EXISTS tax_status TEXT; -- W2, 1099, etc
ALTER TABLE employees ADD COLUMN IF NOT EXISTS benefits_enrolled BOOLEAN DEFAULT false;

-- Function to prepare payroll export
CREATE OR REPLACE FUNCTION prepare_payroll_export(
    p_pay_period_start DATE,
    p_pay_period_end DATE
)
RETURNS UUID AS $$
DECLARE
  batch_id UUID;
BEGIN
  -- Create new batch
  INSERT INTO payroll_export_batches (pay_period_start, pay_period_end, status)
  VALUES (p_pay_period_start, p_pay_period_end, 'draft')
  RETURNING id INTO batch_id;

  -- Calculate and insert payroll data for all active employees
  INSERT INTO payroll_data (
    employee_id,
    pay_period_start,
    pay_period_end,
    regular_hours,
    overtime_hours,
    hourly_rate,
    gross_pay,
    status
  )
  SELECT
    e.id as employee_id,
    p_pay_period_start,
    p_pay_period_end,
    hours.regular_hours,
    hours.overtime_hours,
    e.hourly_rate,
    (hours.regular_hours * e.hourly_rate) + (hours.overtime_hours * e.hourly_rate * 1.5) as gross_pay,
    'draft'
  FROM employees e
  CROSS JOIN LATERAL calculate_hours_worked(e.id, p_pay_period_start, p_pay_period_end) as hours
  WHERE e.active = true
    AND e.pay_type = 'hourly';

  -- Link payroll data to batch
  INSERT INTO payroll_export_items (batch_id, payroll_data_id, employee_external_id)
  SELECT
    batch_id,
    pd.id,
    e.payroll_id
  FROM payroll_data pd
  JOIN employees e ON pd.employee_id = e.id
  WHERE pd.pay_period_start = p_pay_period_start
    AND pd.pay_period_end = p_pay_period_end
    AND pd.status = 'draft';

  RETURN batch_id;
END;
$$ LANGUAGE plpgsql;

-- Function to export payroll to CSV format
CREATE OR REPLACE FUNCTION generate_payroll_csv(p_batch_id UUID)
RETURNS TEXT AS $$
DECLARE
  csv_content TEXT;
BEGIN
  SELECT string_agg(
    CONCAT_WS(',',
      e.payroll_id,
      e.first_name,
      e.last_name,
      pd.regular_hours,
      pd.overtime_hours,
      pd.pto_hours,
      pd.gross_pay
    ),
    E'\n'
  )
  INTO csv_content
  FROM payroll_export_items pei
  JOIN payroll_data pd ON pei.payroll_data_id = pd.id
  JOIN employees e ON pd.employee_id = e.id
  WHERE pei.batch_id = p_batch_id;

  RETURN 'Employee ID,First Name,Last Name,Regular Hours,Overtime Hours,PTO Hours,Gross Pay' || E'\n' || COALESCE(csv_content, '');
END;
$$ LANGUAGE plpgsql;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_payroll_integrations_provider ON payroll_integrations (
    provider
);
CREATE INDEX IF NOT EXISTS idx_payroll_integrations_active ON payroll_integrations (
    is_active
) WHERE is_active
= true;
CREATE INDEX IF NOT EXISTS idx_payroll_sync_log_integration_id ON payroll_sync_log (
    integration_id
);
CREATE INDEX IF NOT EXISTS idx_payroll_export_batches_period ON payroll_export_batches (
    pay_period_start, pay_period_end
);
CREATE INDEX IF NOT EXISTS idx_payroll_export_items_batch_id ON payroll_export_items (
    batch_id
);
CREATE INDEX IF NOT EXISTS idx_employees_payroll_id ON employees (payroll_id);

-- RLS Policies
ALTER TABLE payroll_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE payroll_sync_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE payroll_export_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE payroll_export_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS service_role_all ON payroll_integrations;
CREATE POLICY service_role_all ON payroll_integrations FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON payroll_sync_log;
CREATE POLICY service_role_all ON payroll_sync_log FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON payroll_export_batches;
CREATE POLICY service_role_all ON payroll_export_batches FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON payroll_export_items;
CREATE POLICY service_role_all ON payroll_export_items FOR ALL TO service_role USING (
    true
);

-- Analyze tables
ANALYZE payroll_integrations;
ANALYZE payroll_sync_log;
ANALYZE payroll_export_batches;
ANALYZE payroll_export_items;
