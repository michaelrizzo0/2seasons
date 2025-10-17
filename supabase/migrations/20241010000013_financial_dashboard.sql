-- =====================================================
-- Financial Dashboard Migration
-- Revenue tracking, analytics, and reporting views
-- =====================================================

-- Create expenses table
CREATE TABLE IF NOT EXISTS expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL CHECK (category IN ('parts', 'equipment', 'payroll', 'insurance', 'vehicle', 'marketing', 'utilities', 'rent', 'other')),
  description TEXT NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  expense_date DATE NOT NULL,
  paid_by UUID REFERENCES employees(id) ON DELETE SET NULL,
  payment_method TEXT CHECK (payment_method IN ('cash', 'check', 'card', 'ach', 'other')),
  receipt_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create revenue view
CREATE OR REPLACE VIEW revenue_summary AS
SELECT
  DATE_TRUNC('month', invoice_date) as month,
  COUNT(*) as invoice_count,
  SUM(total) as total_revenue,
  SUM(CASE WHEN status = 'paid' THEN total ELSE 0 END) as paid_revenue,
  SUM(CASE WHEN status = 'unpaid' OR status = 'partial' THEN total - amount_paid ELSE 0 END) as outstanding_revenue,
  SUM(CASE WHEN status = 'overdue' THEN total - amount_paid ELSE 0 END) as overdue_revenue
FROM invoices
WHERE status != 'void'
GROUP BY month
ORDER BY month DESC;

-- Create monthly profit/loss view
CREATE OR REPLACE VIEW monthly_pnl AS
SELECT
  month,
  total_revenue as revenue,
  total_expenses as expenses,
  (total_revenue - total_expenses) as net_profit,
  CASE
    WHEN total_revenue > 0 THEN ((total_revenue - total_expenses) / total_revenue * 100)
    ELSE 0
  END as profit_margin_percent
FROM (
  SELECT
    DATE_TRUNC('month', invoice_date) as month,
    COALESCE(SUM(total), 0) as total_revenue
  FROM invoices
  WHERE status = 'paid'
  GROUP BY month
) revenue
LEFT JOIN (
  SELECT
    DATE_TRUNC('month', expense_date) as month,
    COALESCE(SUM(amount), 0) as total_expenses
  FROM expenses
  GROUP BY month
) expenses USING (month)
ORDER BY month DESC;

-- Create customer lifetime value view
CREATE OR REPLACE VIEW customer_lifetime_value AS
SELECT
  c.id as customer_id,
  c.first_name,
  c.last_name,
  c.email,
  COUNT(DISTINCT i.id) as total_invoices,
  COALESCE(SUM(CASE WHEN i.status = 'paid' THEN i.total ELSE 0 END), 0) as total_paid,
  COALESCE(SUM(CASE WHEN i.status != 'void' THEN i.total ELSE 0 END), 0) as total_billed,
  COALESCE(AVG(CASE WHEN i.status = 'paid' THEN i.total ELSE NULL END), 0) as avg_invoice_value,
  MIN(i.invoice_date) as first_invoice_date,
  MAX(i.invoice_date) as last_invoice_date
FROM customers c
LEFT JOIN invoices i ON c.id = i.customer_id
GROUP BY c.id, c.first_name, c.last_name, c.email
ORDER BY total_paid DESC;

-- Create technician performance view
CREATE OR REPLACE VIEW technician_performance AS
SELECT
  e.id as technician_id,
  e.first_name,
  e.last_name,
  COUNT(DISTINCT wh.id) as jobs_completed,
  COALESCE(SUM(wh.total_cost), 0) as total_revenue_generated,
  COALESCE(AVG(wh.customer_satisfaction_rating), 0) as avg_rating,
  COUNT(DISTINCT CASE WHEN wh.status = 'completed' THEN wh.id END) as completed_jobs,
  COUNT(DISTINCT CASE WHEN wh.status = 'cancelled' THEN wh.id END) as cancelled_jobs
FROM employees e
LEFT JOIN work_history wh ON e.id = ANY(wh.performed_by)
WHERE e.position IN ('hvac_tech', 'apprentice', 'lead_tech')
  AND e.active = true
GROUP BY e.id, e.first_name, e.last_name
ORDER BY total_revenue_generated DESC;

-- Function to get revenue by period
CREATE OR REPLACE FUNCTION get_revenue_by_period(
  p_start_date DATE,
  p_end_date DATE,
  p_group_by TEXT DEFAULT 'day'
)
RETURNS TABLE (
  period TEXT,
  revenue DECIMAL(10, 2),
  invoice_count BIGINT
) AS $$
BEGIN
  IF p_group_by = 'day' THEN
    RETURN QUERY
    SELECT
      TO_CHAR(invoice_date, 'YYYY-MM-DD') as period,
      COALESCE(SUM(total), 0)::DECIMAL(10, 2) as revenue,
      COUNT(*)::BIGINT as invoice_count
    FROM invoices
    WHERE invoice_date >= p_start_date
      AND invoice_date <= p_end_date
      AND status = 'paid'
    GROUP BY invoice_date
    ORDER BY invoice_date;
  ELSIF p_group_by = 'week' THEN
    RETURN QUERY
    SELECT
      TO_CHAR(DATE_TRUNC('week', invoice_date), 'YYYY-MM-DD') as period,
      COALESCE(SUM(total), 0)::DECIMAL(10, 2) as revenue,
      COUNT(*)::BIGINT as invoice_count
    FROM invoices
    WHERE invoice_date >= p_start_date
      AND invoice_date <= p_end_date
      AND status = 'paid'
    GROUP BY DATE_TRUNC('week', invoice_date)
    ORDER BY DATE_TRUNC('week', invoice_date);
  ELSE -- month
    RETURN QUERY
    SELECT
      TO_CHAR(DATE_TRUNC('month', invoice_date), 'YYYY-MM') as period,
      COALESCE(SUM(total), 0)::DECIMAL(10, 2) as revenue,
      COUNT(*)::BIGINT as invoice_count
    FROM invoices
    WHERE invoice_date >= p_start_date
      AND invoice_date <= p_end_date
      AND status = 'paid'
    GROUP BY DATE_TRUNC('month', invoice_date)
    ORDER BY DATE_TRUNC('month', invoice_date);
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_expenses_expense_date ON expenses(expense_date);
CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category);
CREATE INDEX IF NOT EXISTS idx_expenses_paid_by ON expenses(paid_by);

-- RLS Policies
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS service_role_all ON expenses;
CREATE POLICY service_role_all ON expenses FOR ALL TO service_role USING (true);

-- Analyze tables
ANALYZE expenses;
