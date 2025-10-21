-- =====================================================
-- Time Tracking System Migration
-- Employee time clock, PTO, and payroll data
-- =====================================================

-- Create time entries table
CREATE TABLE IF NOT EXISTS time_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID REFERENCES employees (id) ON DELETE CASCADE,
    clock_in TIMESTAMPTZ NOT NULL,
    clock_out TIMESTAMPTZ,
    break_duration_minutes INTEGER DEFAULT 0,
    notes TEXT,
    approved_by UUID REFERENCES employees (id) ON DELETE SET NULL,
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create PTO requests table
CREATE TABLE IF NOT EXISTS pto_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID REFERENCES employees (id) ON DELETE CASCADE,
    request_type TEXT CHECK (
        request_type IN ('vacation', 'sick', 'personal', 'unpaid')
    ) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    days_requested DECIMAL(5, 2) NOT NULL,
    reason TEXT,
    status TEXT CHECK (
        status IN ('pending', 'approved', 'denied', 'cancelled')
    ) DEFAULT 'pending',
    reviewed_by UUID REFERENCES employees (id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    review_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create PTO balances table
CREATE TABLE IF NOT EXISTS pto_balances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID REFERENCES employees (id) ON DELETE CASCADE UNIQUE,
    vacation_days DECIMAL(5, 2) DEFAULT 0,
    sick_days DECIMAL(5, 2) DEFAULT 0,
    personal_days DECIMAL(5, 2) DEFAULT 0,
    year INTEGER DEFAULT extract(YEAR FROM current_date),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create payroll data table (for integration)
CREATE TABLE IF NOT EXISTS payroll_data (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID REFERENCES employees (id) ON DELETE CASCADE,
    pay_period_start DATE NOT NULL,
    pay_period_end DATE NOT NULL,
    regular_hours DECIMAL(5, 2) DEFAULT 0,
    overtime_hours DECIMAL(5, 2) DEFAULT 0,
    pto_hours DECIMAL(5, 2) DEFAULT 0,
    hourly_rate DECIMAL(10, 2),
    gross_pay DECIMAL(10, 2),
    status TEXT CHECK (
        status IN ('draft', 'pending', 'approved', 'paid')
    ) DEFAULT 'draft',
    exported_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Function to calculate hours worked
CREATE OR REPLACE FUNCTION calculate_hours_worked(
    p_employee_id UUID, p_start_date DATE, p_end_date DATE
)
RETURNS TABLE (
    regular_hours DECIMAL(5, 2),
    overtime_hours DECIMAL(5, 2)
) AS $$
DECLARE
  total_minutes INTEGER;
  total_hours DECIMAL(5, 2);
BEGIN
  -- Calculate total minutes worked
  SELECT COALESCE(SUM(
    EXTRACT(EPOCH FROM (clock_out - clock_in)) / 60 - COALESCE(break_duration_minutes, 0)
  ), 0)
  INTO total_minutes
  FROM time_entries
  WHERE employee_id = p_employee_id
    AND DATE(clock_in) >= p_start_date
    AND DATE(clock_in) <= p_end_date
    AND clock_out IS NOT NULL;

  total_hours := total_minutes / 60.0;

  -- Calculate regular and overtime (40 hours per week)
  IF total_hours <= 40 THEN
    RETURN QUERY SELECT total_hours, 0::DECIMAL(5, 2);
  ELSE
    RETURN QUERY SELECT 40::DECIMAL(5, 2), (total_hours - 40)::DECIMAL(5, 2);
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update PTO balance when request is approved
CREATE OR REPLACE FUNCTION update_pto_balance()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'approved' AND OLD.status != 'approved' THEN
    UPDATE pto_balances
    SET
      vacation_days = CASE WHEN NEW.request_type = 'vacation' THEN vacation_days - NEW.days_requested ELSE vacation_days END,
      sick_days = CASE WHEN NEW.request_type = 'sick' THEN sick_days - NEW.days_requested ELSE sick_days END,
      personal_days = CASE WHEN NEW.request_type = 'personal' THEN personal_days - NEW.days_requested ELSE personal_days END,
      updated_at = NOW()
    WHERE employee_id = NEW.employee_id;
  ELSIF NEW.status != 'approved' AND OLD.status = 'approved' THEN
    -- Restore balance if unapproved
    UPDATE pto_balances
    SET
      vacation_days = CASE WHEN NEW.request_type = 'vacation' THEN vacation_days + NEW.days_requested ELSE vacation_days END,
      sick_days = CASE WHEN NEW.request_type = 'sick' THEN sick_days + NEW.days_requested ELSE sick_days END,
      personal_days = CASE WHEN NEW.request_type = 'personal' THEN personal_days + NEW.days_requested ELSE personal_days END,
      updated_at = NOW()
    WHERE employee_id = NEW.employee_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_pto_balance ON pto_requests;
CREATE TRIGGER trigger_update_pto_balance
AFTER UPDATE ON pto_requests
FOR EACH ROW
EXECUTE FUNCTION update_pto_balance();

-- Indexes
CREATE INDEX IF NOT EXISTS idx_time_entries_employee_id ON time_entries (
    employee_id
);
CREATE INDEX IF NOT EXISTS idx_time_entries_clock_in ON time_entries (clock_in);
CREATE INDEX IF NOT EXISTS idx_pto_requests_employee_id ON pto_requests (
    employee_id
);
CREATE INDEX IF NOT EXISTS idx_pto_requests_status ON pto_requests (status);
CREATE INDEX IF NOT EXISTS idx_pto_requests_start_date ON pto_requests (
    start_date
);
CREATE INDEX IF NOT EXISTS idx_payroll_data_employee_id ON payroll_data (
    employee_id
);
CREATE INDEX IF NOT EXISTS idx_payroll_data_period ON payroll_data (
    pay_period_start, pay_period_end
);

-- RLS Policies
ALTER TABLE time_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE pto_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE pto_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE payroll_data ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS service_role_all ON time_entries;
CREATE POLICY service_role_all ON time_entries FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON pto_requests;
CREATE POLICY service_role_all ON pto_requests FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON pto_balances;
CREATE POLICY service_role_all ON pto_balances FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON payroll_data;
CREATE POLICY service_role_all ON payroll_data FOR ALL TO service_role USING (
    true
);

-- Analyze tables
ANALYZE time_entries;
ANALYZE pto_requests;
ANALYZE pto_balances;
ANALYZE payroll_data;
