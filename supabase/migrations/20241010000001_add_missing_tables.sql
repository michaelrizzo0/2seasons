-- =====================================================
-- Migration: Add Missing Tables for Complete System
-- Description:
-- Adds work_history, invoices, payments, equipment inventory, suppliers,
-- and notifications
-- =====================================================

-- =====================================================
-- TABLE: customer_equipment
-- Equipment installed at customer locations
-- =====================================================

CREATE TABLE IF NOT EXISTS customer_equipment (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID REFERENCES customers (id) ON DELETE CASCADE,
    address_id UUID REFERENCES addresses (id) ON DELETE SET NULL,
    equipment_type TEXT NOT NULL CHECK (equipment_type IN (
        'furnace',
        'air_conditioner',
        'heat_pump',
        'mini_split',
        'humidifier',
        'air_purifier',
        'thermostat',
        'other'
    )),
    brand TEXT,
    model_number TEXT,
    serial_number TEXT,
    installation_date DATE,
    installed_by UUID REFERENCES employees (id) ON DELETE SET NULL,
    warranty_start DATE,
    warranty_end DATE,
    warranty_type TEXT,
    warranty_terms TEXT,
    requires_maintenance BOOLEAN DEFAULT false,
    maintenance_frequency_days INTEGER,
    filter_size TEXT,
    filter_type TEXT,
    filter_replacement_frequency_days INTEGER DEFAULT 90,
    notes TEXT,
    additional_info JSONB,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_customer_equipment_customer_id
ON customer_equipment (
    customer_id
);
CREATE INDEX IF NOT EXISTS idx_customer_equipment_address_id
ON customer_equipment (
    address_id
);

-- =====================================================
-- TABLE: equipment
-- Equipment inventory/catalog
-- =====================================================

CREATE TABLE IF NOT EXISTS equipment (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brand TEXT NOT NULL,
    model_number TEXT NOT NULL,
    description TEXT,
    category TEXT,
    cost DECIMAL(10, 2),
    price DECIMAL(10, 2),
    quantity_in_stock INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- =====================================================
-- TABLE: work_history
-- Completed jobs/services
-- =====================================================

CREATE TABLE IF NOT EXISTS work_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID REFERENCES customers (id) ON DELETE CASCADE,
    booking_id UUID REFERENCES bookings (id) ON DELETE SET NULL,
    address_id UUID REFERENCES addresses (id) ON DELETE SET NULL,
    service_type TEXT NOT NULL,
    description TEXT,
    performed_by UUID [] NOT NULL,
    performed_date DATE NOT NULL,
    labor_cost DECIMAL(10, 2),
    parts_cost DECIMAL(10, 2),
    total_cost DECIMAL(10, 2),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_work_history_customer_id ON work_history (
    customer_id
);
-- Note:
-- service_date column exists in work_history (created in earlier migration)
-- Check if column exists before creating index
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_name = 'work_history' AND column_name = 'performed_date') THEN
CREATE INDEX IF NOT EXISTS idx_work_history_performed_date
ON work_history(performed_date DESC);
    ELSIF EXISTS (SELECT 1 FROM information_schema.columns
                  WHERE table_name = 'work_history' AND column_name = 'service_date') THEN
CREATE INDEX IF NOT EXISTS idx_work_history_service_date
ON work_history(service_date DESC);
    END IF;
END $$;

-- =====================================================
-- TABLE: invoices
-- Customer invoices
-- =====================================================

CREATE TABLE IF NOT EXISTS invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID REFERENCES customers (id) ON DELETE CASCADE,
    booking_id UUID REFERENCES bookings (id) ON DELETE SET NULL,
    work_history_id UUID REFERENCES work_history (id) ON DELETE SET NULL,
    invoice_number TEXT UNIQUE NOT NULL,
    issue_date DATE NOT NULL,
    due_date DATE,
    subtotal DECIMAL(10, 2) NOT NULL,
    tax DECIMAL(10, 2) DEFAULT 0,
    total DECIMAL(10, 2) NOT NULL,
    amount_paid DECIMAL(10, 2) DEFAULT 0,
    status TEXT DEFAULT 'unpaid' CHECK (
        status IN ('unpaid', 'partial', 'paid', 'overdue')
    ),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_invoices_customer_id ON invoices (customer_id);
-- Note: invoices table uses payment_status column, not status
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_name = 'invoices' AND column_name = 'status') THEN
        CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
    ELSIF EXISTS (SELECT 1 FROM information_schema.columns
                  WHERE table_name = 'invoices' AND column_name = 'payment_status') THEN
CREATE INDEX IF NOT EXISTS idx_invoices_payment_status
ON invoices(payment_status);
    END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_invoices_due_date ON invoices (due_date);

-- =====================================================
-- TABLE: invoice_items
-- Line items for invoices
-- =====================================================

CREATE TABLE IF NOT EXISTS invoice_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID REFERENCES invoices (id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    quantity DECIMAL(10, 2) DEFAULT 1,
    unit_price DECIMAL(10, 2) NOT NULL,
    total DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice_id ON invoice_items (
    invoice_id
);

-- =====================================================
-- TABLE: payments
-- Payment records
-- =====================================================

CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID REFERENCES invoices (id) ON DELETE CASCADE,
    amount DECIMAL(10, 2) NOT NULL,
    payment_method TEXT CHECK (
        payment_method IN ('cash', 'check', 'card', 'ach', 'other')
    ),
    payment_date DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payments_invoice_id ON payments (invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_payment_date ON payments (
    payment_date DESC
);

-- =====================================================
-- TABLE: suppliers
-- Vendor/supplier management
-- =====================================================

CREATE TABLE IF NOT EXISTS suppliers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    contact_name TEXT,
    email TEXT,
    phone TEXT,
    address TEXT,
    website TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- =====================================================
-- TABLE: notifications
-- In-app notifications for employees
-- =====================================================

CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID REFERENCES employees (id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (
        type IN ('booking', 'payment', 'system', 'alert')
    ),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    link TEXT,
    read BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_employee_id ON notifications (
    employee_id
);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications (
    employee_id, read
) WHERE read
= false;
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications (
    created_at DESC
);

-- =====================================================
-- UPDATED_AT TRIGGERS
-- =====================================================

DROP TRIGGER IF EXISTS trigger_customer_equipment_updated_at
ON customer_equipment;
CREATE TRIGGER trigger_customer_equipment_updated_at
BEFORE UPDATE ON customer_equipment
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS trigger_equipment_updated_at ON equipment;
CREATE TRIGGER trigger_equipment_updated_at
BEFORE UPDATE ON equipment
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS trigger_work_history_updated_at ON work_history;
CREATE TRIGGER trigger_work_history_updated_at
BEFORE UPDATE ON work_history
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS trigger_invoices_updated_at ON invoices;
CREATE TRIGGER trigger_invoices_updated_at
BEFORE UPDATE ON invoices
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS trigger_suppliers_updated_at ON suppliers;
CREATE TRIGGER trigger_suppliers_updated_at
BEFORE UPDATE ON suppliers
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- RLS POLICIES FOR NEW TABLES
-- =====================================================

ALTER TABLE customer_equipment ENABLE ROW LEVEL SECURITY;
ALTER TABLE equipment ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Service role bypass for all tables
DROP POLICY IF EXISTS service_role_all ON customer_equipment;
CREATE POLICY service_role_all ON customer_equipment
FOR ALL TO service_role USING (true);

DROP POLICY IF EXISTS service_role_all ON equipment;
CREATE POLICY service_role_all ON equipment FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON work_history;
CREATE POLICY service_role_all ON work_history FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON invoices;
CREATE POLICY service_role_all ON invoices FOR ALL TO service_role USING (true);

DROP POLICY IF EXISTS service_role_all ON invoice_items;
CREATE POLICY service_role_all ON invoice_items FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON payments;
CREATE POLICY service_role_all ON payments FOR ALL TO service_role USING (true);

DROP POLICY IF EXISTS service_role_all ON suppliers;
CREATE POLICY service_role_all ON suppliers FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON notifications;
CREATE POLICY service_role_all ON notifications FOR ALL TO service_role USING (
    true
);

-- =====================================================
-- SEED DATA
-- =====================================================

-- Sample equipment catalog
-- Note:
-- equipment table schema has retail_price (not price) and no quantity_in_stock
INSERT INTO equipment (
    brand, model_number, description, category, cost, retail_price
)
VALUES
(
    'Carrier',
    '59MN7',
    'Performance 96 Two-Stage Gas Furnace',
    'Furnace',
    1200.00,
    2400.00
),
(
    'Carrier',
    '24ACC6',
    'Comfort 16 SEER Air Conditioner',
    'Air Conditioner',
    1500.00,
    3000.00
),
(
    'Carrier',
    '38MARBQ',
    'Ductless Multi-Zone Heat Pump',
    'Mini Split',
    2000.00,
    4000.00
),
('Aprilaire', '600', 'Whole-Home Humidifier', 'Humidifier', 250.00, 500.00),
('Honeywell', 'T6-PRO', 'Programmable Thermostat', 'Thermostat', 75.00, 150.00),
(
    'Lennox',
    'EL296V',
    'Elite Series Variable-Speed Furnace',
    'Furnace',
    1800.00,
    3600.00
),
(
    'Trane',
    'XV20i',
    'TruComfort Variable Speed AC',
    'Air Conditioner',
    2200.00,
    4400.00
)
ON CONFLICT (brand, model_number) DO NOTHING;

-- Sample suppliers
-- Note: suppliers table uses company_name, salesperson_name, salesperson_email,
-- salesperson_phone, address_line1
INSERT INTO suppliers (
    company_name,
    salesperson_name,
    salesperson_email,
    salesperson_phone,
    address_line1,
    website
)
VALUES
(
    'Ferguson HVAC',
    'John Smith',
    'john@ferguson.com',
    '555-1000',
    '123 Industrial Dr, Milwaukee, WI',
    'https://ferguson.com'
),
(
    'Johnstone Supply',
    'Mary Johnson',
    'mary@johnstone.com',
    '555-1001',
    '456 Commerce St, Sheboygan, WI',
    'https://johnstone.com'
),
(
    'Baker Distributing',
    'Bob Williams',
    'bob@bakerdist.com',
    '555-1002',
    '789 Supply Rd, West Bend, WI',
    'https://bakerdist.com'
)
ON CONFLICT DO NOTHING;
