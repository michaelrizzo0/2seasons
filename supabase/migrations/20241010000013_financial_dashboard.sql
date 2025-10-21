-- =====================================================
-- Financial Dashboard Migration
-- Revenue tracking, analytics, and reporting views
-- =====================================================

-- Create expenses table
CREATE TABLE IF NOT EXISTS expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category TEXT NOT NULL CHECK (
        category IN (
            'parts',
            'equipment',
            'payroll',
            'insurance',
            'vehicle',
            'marketing',
            'utilities',
            'rent',
            'other'
        )
    ),
    description TEXT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    expense_date DATE NOT NULL,
    paid_by UUID REFERENCES employees (id) ON DELETE SET NULL,
    payment_method TEXT CHECK (
        payment_method IN ('cash', 'check', 'card', 'ach', 'other')
    ),
    receipt_url TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create revenue view
CREATE OR REPLACE VIEW revenue_summary AS
SELECT
    date_trunc('month', invoice_date) AS month,
    count(*) AS invoice_count,
    sum(total) AS total_revenue,
    sum(CASE WHEN status = 'paid' THEN total ELSE 0 END) AS paid_revenue,
    sum(
        CASE
            WHEN
                status = 'unpaid' OR status = 'partial'
                THEN total - amount_paid
            ELSE 0
        END
    ) AS outstanding_revenue,
    sum(CASE WHEN status = 'overdue' THEN total - amount_paid ELSE 0 END)
        AS overdue_revenue
FROM invoices
WHERE status != 'void'
GROUP BY month
ORDER BY month DESC;

-- Create monthly profit/loss view
CREATE OR REPLACE VIEW monthly_pnl AS
WITH expenses AS (
    SELECT
        date_trunc('month', expense_date) AS month,
        coalesce(sum(amount), 0) AS total_expenses
    FROM expenses
    GROUP BY month
)

SELECT
    month,
    total_revenue AS revenue,
    total_expenses AS expenses,
    (total_revenue - total_expenses) AS net_profit,
    CASE
        WHEN
            total_revenue > 0
            THEN ((total_revenue - total_expenses) / total_revenue * 100)
        ELSE 0
    END AS profit_margin_percent
FROM (
    SELECT
        date_trunc('month', invoice_date) AS month,
        coalesce(sum(total), 0) AS total_revenue
    FROM invoices
    WHERE status = 'paid'
    GROUP BY month
) AS revenue
LEFT JOIN expenses ON revenue.month = expenses.month
ORDER BY month DESC;

-- Create customer lifetime value view
CREATE OR REPLACE VIEW customer_lifetime_value AS
SELECT
    c.id AS customer_id,
    c.first_name,
    c.last_name,
    c.email,
    count(DISTINCT i.id) AS total_invoices,
    coalesce(sum(CASE WHEN i.status = 'paid' THEN i.total ELSE 0 END), 0)
        AS total_paid,
    coalesce(sum(CASE WHEN i.status != 'void' THEN i.total ELSE 0 END), 0)
        AS total_billed,
    coalesce(avg(CASE WHEN i.status = 'paid' THEN i.total END), 0)
        AS avg_invoice_value,
    min(i.invoice_date) AS first_invoice_date,
    max(i.invoice_date) AS last_invoice_date
FROM customers AS c
LEFT JOIN invoices AS i ON c.id = i.customer_id
GROUP BY c.id, c.first_name, c.last_name, c.email
ORDER BY total_paid DESC;

-- Create technician performance view
CREATE OR REPLACE VIEW technician_performance AS
SELECT
    e.id AS technician_id,
    e.first_name,
    e.last_name,
    count(DISTINCT wh.id) AS jobs_completed,
    coalesce(sum(wh.total_cost), 0) AS total_revenue_generated,
    coalesce(avg(wh.customer_satisfaction_rating), 0) AS avg_rating,
    count(DISTINCT CASE WHEN wh.status = 'completed' THEN wh.id END)
        AS completed_jobs,
    count(DISTINCT CASE WHEN wh.status = 'cancelled' THEN wh.id END)
        AS cancelled_jobs
FROM employees AS e
LEFT JOIN work_history AS wh ON e.id = any(wh.performed_by)
WHERE
    e.position IN ('hvac_tech', 'apprentice', 'lead_tech')
    AND e.active = TRUE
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
CREATE INDEX IF NOT EXISTS idx_expenses_expense_date ON expenses (expense_date);
CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses (category);
CREATE INDEX IF NOT EXISTS idx_expenses_paid_by ON expenses (paid_by);

-- RLS Policies
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS service_role_all ON expenses;
CREATE POLICY service_role_all ON expenses FOR ALL TO service_role USING (TRUE);

-- Analyze tables
ANALYZE expenses;
