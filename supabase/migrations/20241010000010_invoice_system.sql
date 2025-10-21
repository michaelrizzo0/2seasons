-- =====================================================
-- Invoice System Migration
-- Complete invoicing with line items, payments, and PDF generation
-- =====================================================

-- Update invoices table with additional fields if needed
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS invoice_date DATE
DEFAULT CURRENT_DATE;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS terms TEXT DEFAULT 'Net 30';
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(
    10, 2
) DEFAULT 0;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS discount_percentage DECIMAL(
    5, 2
) DEFAULT 0;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS sent_at TIMESTAMPTZ;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS pdf_url TEXT;

-- Create invoice templates table for reusable templates
CREATE TABLE IF NOT EXISTS invoice_templates (
    id UUID PRIMARY KEY DEFAULT GEN_RANDOM_UUID(),
    name TEXT NOT NULL,
    terms TEXT DEFAULT 'Net 30',
    notes TEXT,
    default_tax_rate DECIMAL(5, 2) DEFAULT 0,
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create invoice line items table with more detail
ALTER TABLE invoice_items ADD COLUMN IF NOT EXISTS item_type TEXT CHECK (
    item_type IN ('labor', 'part', 'service', 'other')
) DEFAULT 'service';
ALTER TABLE invoice_items ADD COLUMN IF NOT EXISTS tax_rate DECIMAL(
    5, 2
) DEFAULT 0;
ALTER TABLE invoice_items ADD COLUMN IF NOT EXISTS tax_amount DECIMAL(
    10, 2
) DEFAULT 0;

-- Create invoice payments tracking
CREATE TABLE IF NOT EXISTS invoice_payments (
    id UUID PRIMARY KEY DEFAULT GEN_RANDOM_UUID(),
    invoice_id UUID REFERENCES invoices (id) ON DELETE CASCADE,
    payment_id UUID REFERENCES payments (id) ON DELETE CASCADE,
    amount DECIMAL(10, 2) NOT NULL,
    applied_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create invoice activity log
CREATE TABLE IF NOT EXISTS invoice_activity (
    id UUID PRIMARY KEY DEFAULT GEN_RANDOM_UUID(),
    invoice_id UUID REFERENCES invoices (id) ON DELETE CASCADE,
    employee_id UUID REFERENCES employees (id) ON DELETE SET NULL,
    action TEXT NOT NULL CHECK (
        action IN (
            'created',
            'sent',
            'viewed',
            'paid',
            'partial_paid',
            'voided',
            'reminded'
        )
    ),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_invoice_payments_invoice_id ON invoice_payments (
    invoice_id
);
CREATE INDEX IF NOT EXISTS idx_invoice_payments_payment_id ON invoice_payments (
    payment_id
);
CREATE INDEX IF NOT EXISTS idx_invoice_activity_invoice_id ON invoice_activity (
    invoice_id
);
CREATE INDEX IF NOT EXISTS idx_invoice_activity_created_at ON invoice_activity (
    created_at DESC
);
CREATE INDEX IF NOT EXISTS idx_invoices_invoice_date ON invoices (invoice_date);
CREATE INDEX IF NOT EXISTS idx_invoices_invoice_number ON invoices (
    invoice_number
);

-- Function to calculate invoice totals
CREATE OR REPLACE FUNCTION CALCULATE_INVOICE_TOTALS(p_invoice_id UUID)
RETURNS TABLE (
    subtotal DECIMAL(10, 2),
    tax_total DECIMAL(10, 2),
    discount_total DECIMAL(10, 2),
    total DECIMAL(10, 2)
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COALESCE(SUM(ii.total), 0) as subtotal,
    COALESCE(SUM(ii.tax_amount), 0) as tax_total,
    COALESCE((SELECT discount_amount FROM invoices WHERE id = p_invoice_id), 0) as discount_total,
    COALESCE(SUM(ii.total), 0) + COALESCE(SUM(ii.tax_amount), 0) - COALESCE((SELECT discount_amount FROM invoices WHERE id = p_invoice_id), 0) as total
  FROM invoice_items ii
  WHERE ii.invoice_id = p_invoice_id;
END;
$$ LANGUAGE plpgsql;

-- Function to generate invoice number
CREATE OR REPLACE FUNCTION GENERATE_INVOICE_NUMBER()
RETURNS TEXT AS $$
DECLARE
  current_year TEXT;
  next_number INTEGER;
  invoice_number TEXT;
BEGIN
  current_year := TO_CHAR(CURRENT_DATE, 'YYYY');

  -- Get the next number for this year
  SELECT COALESCE(MAX(CAST(SUBSTRING(invoice_number FROM 6) AS INTEGER)), 0) + 1
  INTO next_number
  FROM invoices
  WHERE invoice_number LIKE current_year || '-%';

  invoice_number := current_year || '-' || LPAD(next_number::TEXT, 4, '0');

  RETURN invoice_number;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-generate invoice number if not provided
CREATE OR REPLACE FUNCTION SET_INVOICE_NUMBER()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.invoice_number IS NULL THEN
    NEW.invoice_number := generate_invoice_number();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_set_invoice_number ON invoices;
CREATE TRIGGER trigger_set_invoice_number
BEFORE INSERT ON invoices
FOR EACH ROW
EXECUTE FUNCTION SET_INVOICE_NUMBER();

-- Trigger to update invoice status based on payments
CREATE OR REPLACE FUNCTION UPDATE_INVOICE_STATUS()
RETURNS TRIGGER AS $$
DECLARE
  invoice_total DECIMAL(10, 2);
  paid_amount DECIMAL(10, 2);
BEGIN
  -- Get invoice total
  SELECT total INTO invoice_total
  FROM invoices
  WHERE id = NEW.invoice_id;

  -- Get total paid amount
  SELECT COALESCE(SUM(amount), 0) INTO paid_amount
  FROM invoice_payments
  WHERE invoice_id = NEW.invoice_id;

  -- Update status
  IF paid_amount >= invoice_total THEN
    UPDATE invoices SET status = 'paid', paid_at = NOW(), amount_paid = paid_amount WHERE id = NEW.invoice_id;
  ELSIF paid_amount > 0 THEN
    UPDATE invoices SET status = 'partial', amount_paid = paid_amount WHERE id = NEW.invoice_id;
  ELSE
    -- Check if overdue
    UPDATE invoices
    SET status = CASE
      WHEN due_date < CURRENT_DATE THEN 'overdue'
      ELSE 'unpaid'
    END,
    amount_paid = 0
    WHERE id = NEW.invoice_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_invoice_status ON invoice_payments;
CREATE TRIGGER trigger_update_invoice_status
AFTER INSERT OR UPDATE ON invoice_payments
FOR EACH ROW
EXECUTE FUNCTION UPDATE_INVOICE_STATUS();

-- RLS Policies
ALTER TABLE invoice_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_activity ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS service_role_all ON invoice_templates;
CREATE POLICY service_role_all ON invoice_templates
FOR ALL TO service_role USING (true);

DROP POLICY IF EXISTS service_role_all ON invoice_payments;
CREATE POLICY service_role_all ON invoice_payments
FOR ALL TO service_role USING (true);

DROP POLICY IF EXISTS service_role_all ON invoice_activity;
CREATE POLICY service_role_all ON invoice_activity
FOR ALL TO service_role USING (true);

-- Analyze tables
ANALYZE invoices;
ANALYZE invoice_items;
ANALYZE invoice_payments;
ANALYZE invoice_activity;
