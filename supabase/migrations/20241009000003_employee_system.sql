-- =====================================================
-- Migration: Employee Management System
-- Description: Complete employee authentication, permissions, and tracking
-- =====================================================

-- =====================================================
-- ENUM TYPES FOR EMPLOYEES
-- =====================================================

CREATE TYPE employee_position AS ENUM (
    'ceo',
    'manager',
    'secretary',
    'hvac_tech',
    'apprentice',
    'admin'
);

CREATE TYPE permission_level AS ENUM (
    'none',
    'read',
    'write',
    'admin'
);

CREATE TYPE time_off_status AS ENUM (
    'pending',
    'approved',
    'denied',
    'cancelled'
);

CREATE TYPE payment_status AS ENUM (
    'unpaid',
    'partial',
    'paid',
    'financed',
    'check_pending'
);

CREATE TYPE audit_action AS ENUM (
    'create',
    'update',
    'delete',
    'login',
    'logout',
    'view'
);

-- =====================================================
-- TABLE: employees
-- Core employee information and authentication
-- =====================================================

CREATE TABLE employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Link to technician if applicable
    technician_id UUID REFERENCES technicians (id) ON DELETE SET NULL,

    -- Personal Information
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL,

    -- Address
    address_line1 VARCHAR(255),
    address_line2 VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(2),
    zip VARCHAR(10),

    -- Authentication
    password_hash TEXT, -- bcrypt hash, NULL until employee sets password
    password_reset_token TEXT,
    password_reset_expires TIMESTAMPTZ,
    last_login_at TIMESTAMPTZ,

    -- Position & Permissions
    position EMPLOYEE_POSITION NOT NULL,
    manager_id UUID REFERENCES employees (id) ON DELETE SET NULL,

    -- Profile
    profile_picture_url TEXT,
    bio TEXT,

    -- Banking Information (encrypted)
    bank_account_number_encrypted TEXT,
    bank_routing_number_encrypted TEXT,
    bank_name VARCHAR(100),

    -- Employment Details
    hire_date DATE NOT NULL DEFAULT current_date,
    -- 'full_time', 'part_time', 'contractor'
    employment_type VARCHAR(50) DEFAULT 'full_time',
    hourly_rate DECIMAL(10, 2),
    salary DECIMAL(10, 2),

    -- Time Off
    pto_hours_available DECIMAL(6, 2) DEFAULT 0,
    pto_hours_used DECIMAL(6, 2) DEFAULT 0,
    sick_hours_available DECIMAL(6, 2) DEFAULT 0,
    sick_hours_used DECIMAL(6, 2) DEFAULT 0,

    -- Status
    active BOOLEAN DEFAULT TRUE,
    termination_date DATE,
    termination_reason TEXT,

    -- Preferences
    theme VARCHAR(20) DEFAULT 'system', -- 'light', 'dark', 'system'
    notification_preferences JSONB DEFAULT jsonb_build_object(
        'email', TRUE,
        'sms', FALSE,
        'push', TRUE
    ),

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    deleted_at TIMESTAMPTZ,

    CONSTRAINT valid_email CHECK (
        email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'
    ),
    CONSTRAINT valid_phone_format CHECK (phone ~ '^\+?[1-9]\d{1,14}$'),
    CONSTRAINT valid_state_code CHECK (state IS NULL OR state ~ '^[A-Z]{2}$'),
    CONSTRAINT valid_zip_format CHECK (zip IS NULL OR zip ~ '^\d{5}(-\d{4})?$')
);

CREATE INDEX idx_employees_email ON employees (email) WHERE deleted_at IS NULL;
CREATE INDEX idx_employees_position ON employees (position);
CREATE INDEX idx_employees_manager ON employees (manager_id);
CREATE INDEX idx_employees_active ON employees (active) WHERE active = TRUE;

-- =====================================================
-- TABLE: employee_permissions
-- Fine-grained permission control
-- =====================================================

CREATE TABLE employee_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,

    -- Module Permissions
    calendar_access PERMISSION_LEVEL DEFAULT 'none',
    client_database_access PERMISSION_LEVEL DEFAULT 'none',
    equipment_database_access PERMISSION_LEVEL DEFAULT 'none',
    supplier_database_access PERMISSION_LEVEL DEFAULT 'none',
    employee_management_access PERMISSION_LEVEL DEFAULT 'none',
    financial_dashboard_access PERMISSION_LEVEL DEFAULT 'none',
    unpaid_balance_access PERMISSION_LEVEL DEFAULT 'none',
    service_areas_access PERMISSION_LEVEL DEFAULT 'none',
    audit_log_access PERMISSION_LEVEL DEFAULT 'none',

    -- Special Permissions
    can_approve_time_off BOOLEAN DEFAULT FALSE,
    can_edit_rates BOOLEAN DEFAULT FALSE,
    can_delete_records BOOLEAN DEFAULT FALSE,
    can_export_data BOOLEAN DEFAULT FALSE,
    can_manage_users BOOLEAN DEFAULT FALSE,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT unique_employee_permissions UNIQUE (employee_id)
);

-- =====================================================
-- TABLE: time_off_requests
-- Employee time off tracking
-- =====================================================

CREATE TABLE time_off_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,

    -- Request Details
    request_type VARCHAR(50) NOT NULL, -- 'pto', 'sick', 'unpaid'
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    hours_requested DECIMAL(6, 2) NOT NULL,
    reason TEXT,

    -- Approval
    status TIME_OFF_STATUS DEFAULT 'pending',
    reviewed_by UUID REFERENCES employees (id),
    reviewed_at TIMESTAMPTZ,
    review_comment TEXT,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT valid_date_range CHECK (end_date >= start_date),
    CONSTRAINT positive_hours CHECK (hours_requested > 0)
);

CREATE INDEX idx_time_off_employee ON time_off_requests (employee_id);
CREATE INDEX idx_time_off_status ON time_off_requests (status);
CREATE INDEX idx_time_off_dates ON time_off_requests (start_date, end_date);

-- =====================================================
-- TABLE: time_entries
-- Clock in/out tracking
-- =====================================================

CREATE TABLE time_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,

    -- Time Tracking
    clock_in TIMESTAMPTZ NOT NULL,
    clock_out TIMESTAMPTZ,
    hours_worked DECIMAL(6, 2) GENERATED ALWAYS AS (
        CASE
            WHEN clock_out IS NOT NULL
                THEN extract(EPOCH FROM (clock_out - clock_in)) / 3600
        END
    ) STORED,

    -- Break Tracking
    break_start TIMESTAMPTZ,
    break_end TIMESTAMPTZ,
    break_minutes INTEGER DEFAULT 0,

    -- Location (if GPS tracking enabled)
    clock_in_lat DECIMAL(10, 8),
    clock_in_lng DECIMAL(11, 8),
    clock_out_lat DECIMAL(10, 8),
    clock_out_lng DECIMAL(11, 8),

    -- Notes
    notes TEXT,

    -- Admin Adjustments
    adjusted_by UUID REFERENCES employees (id),
    adjustment_reason TEXT,
    adjusted_at TIMESTAMPTZ,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT valid_clock_times CHECK (
        clock_out IS NULL OR clock_out > clock_in
    ),
    CONSTRAINT valid_break_times CHECK (
        break_end IS NULL OR break_end > break_start
    )
);

CREATE INDEX idx_time_entries_employee ON time_entries (employee_id);
CREATE INDEX idx_time_entries_date ON time_entries (clock_in);
CREATE INDEX idx_time_entries_open ON time_entries (
    employee_id, clock_in
) WHERE clock_out IS NULL;

-- =====================================================
-- TABLE: pay_stubs
-- Payroll records
-- =====================================================

CREATE TABLE pay_stubs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE RESTRICT,

    -- Pay Period
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    pay_date DATE NOT NULL,

    -- Hours
    regular_hours DECIMAL(6, 2) DEFAULT 0,
    overtime_hours DECIMAL(6, 2) DEFAULT 0,
    pto_hours DECIMAL(6, 2) DEFAULT 0,
    sick_hours DECIMAL(6, 2) DEFAULT 0,

    -- Pay
    regular_pay DECIMAL(10, 2) DEFAULT 0,
    overtime_pay DECIMAL(10, 2) DEFAULT 0,
    bonus DECIMAL(10, 2) DEFAULT 0,
    commission DECIMAL(10, 2) DEFAULT 0,

    -- Deductions
    federal_tax DECIMAL(10, 2) DEFAULT 0,
    state_tax DECIMAL(10, 2) DEFAULT 0,
    social_security DECIMAL(10, 2) DEFAULT 0,
    medicare DECIMAL(10, 2) DEFAULT 0,
    health_insurance DECIMAL(10, 2) DEFAULT 0,
    retirement_401k DECIMAL(10, 2) DEFAULT 0,
    other_deductions DECIMAL(10, 2) DEFAULT 0,

    -- Totals
    gross_pay DECIMAL(10, 2) GENERATED ALWAYS AS (
        regular_pay + overtime_pay + bonus + commission
    ) STORED,
    total_deductions DECIMAL(10, 2) GENERATED ALWAYS AS (
        federal_tax + state_tax + social_security + medicare
        + health_insurance + retirement_401k + other_deductions
    ) STORED,
    net_pay DECIMAL(10, 2) GENERATED ALWAYS AS (
        regular_pay + overtime_pay + bonus + commission
        - (
            federal_tax + state_tax + social_security + medicare
            + health_insurance + retirement_401k + other_deductions
        )
    ) STORED,

    -- Document
    pdf_url TEXT,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT valid_pay_period CHECK (period_end >= period_start)
);

CREATE INDEX idx_pay_stubs_employee ON pay_stubs (employee_id);
CREATE INDEX idx_pay_stubs_period ON pay_stubs (period_start, period_end);

-- =====================================================
-- TABLE: employee_documents
-- Store employee contracts, handbooks, etc.
-- =====================================================

CREATE TABLE employee_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    employee_id UUID REFERENCES employees (id) ON DELETE CASCADE,

    -- Document Details
    title VARCHAR(255) NOT NULL,
    description TEXT,
    -- 'contract', 'handbook', 'policy', 'certification'
    document_type VARCHAR(50) NOT NULL,
    file_url TEXT NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_size INTEGER, -- bytes
    mime_type VARCHAR(100),

    -- Access Control
    is_confidential BOOLEAN DEFAULT FALSE,
    requires_signature BOOLEAN DEFAULT FALSE,
    signed_at TIMESTAMPTZ,
    signature_data JSONB,

    -- Expiration (for certifications)
    expires_at TIMESTAMPTZ,

    -- System fields
    uploaded_by UUID REFERENCES employees (id),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_employee_documents_employee ON employee_documents (
    employee_id
);
CREATE INDEX idx_employee_documents_type ON employee_documents (document_type);
CREATE INDEX idx_employee_documents_expiring ON employee_documents (expires_at)
WHERE expires_at IS NOT NULL;

-- =====================================================
-- TABLE: equipment
-- Equipment/product catalog
-- =====================================================

CREATE TABLE equipment (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Basic Info
    brand VARCHAR(100) NOT NULL,
    model_number VARCHAR(100) NOT NULL,
    part_number VARCHAR(100),
    serial_number VARCHAR(100),

    -- Details
    -- 'furnace', 'ac', 'mini_split', 'humidifier', etc.
    category VARCHAR(50) NOT NULL,
    description TEXT NOT NULL,
    specifications JSONB DEFAULT '{}'::JSONB,

    -- Media
    image_url TEXT,
    manual_url TEXT,
    manual_file_name VARCHAR(255),

    -- Pricing
    cost DECIMAL(10, 2),
    retail_price DECIMAL(10, 2),

    -- Metadata
    is_bookmarked BOOLEAN DEFAULT FALSE,
    bookmark_categories TEXT [] DEFAULT '{}',
    notes TEXT,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT unique_brand_model UNIQUE (brand, model_number)
);

CREATE INDEX idx_equipment_brand ON equipment (brand);
CREATE INDEX idx_equipment_category ON equipment (category);
CREATE INDEX idx_equipment_bookmarked ON equipment (
    is_bookmarked
) WHERE is_bookmarked
= TRUE;
CREATE INDEX idx_equipment_search ON equipment USING gin (to_tsvector(
    'english',
    brand
    || ' '
    || model_number
    || ' '
    || coalesce(part_number, '')
    || ' '
    || description
));

-- =====================================================
-- TABLE: equipment_parts
-- Parts associated with equipment
-- =====================================================

CREATE TABLE equipment_parts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    equipment_id UUID REFERENCES equipment (id) ON DELETE CASCADE,

    -- Part Details
    part_number VARCHAR(100) NOT NULL,
    part_name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(50),

    -- Pricing
    cost DECIMAL(10, 2),
    retail_price DECIMAL(10, 2),

    -- Availability
    in_stock BOOLEAN DEFAULT TRUE,
    stock_quantity INTEGER DEFAULT 0,
    reorder_level INTEGER DEFAULT 5,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_equipment_parts_equipment ON equipment_parts (equipment_id);
CREATE INDEX idx_equipment_parts_number ON equipment_parts (part_number);

-- =====================================================
-- TABLE: suppliers
-- Supplier/vendor management
-- =====================================================

CREATE TABLE suppliers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Company Info
    company_name VARCHAR(255) NOT NULL,
    brand VARCHAR(100),

    -- Contact Person
    salesperson_name VARCHAR(100),
    salesperson_email VARCHAR(255),
    salesperson_phone VARCHAR(20),

    -- Company Contact
    main_phone VARCHAR(20),
    main_email VARCHAR(255),
    website TEXT,

    -- Address
    address_line1 VARCHAR(255),
    address_line2 VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(2),
    zip VARCHAR(10),

    -- Terms
    payment_terms VARCHAR(100),
    credit_limit DECIMAL(12, 2),
    tax_id VARCHAR(50),

    -- Notes
    notes TEXT,

    -- Status
    active BOOLEAN DEFAULT TRUE,
    preferred BOOLEAN DEFAULT FALSE,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_suppliers_active ON suppliers (active) WHERE active = TRUE;
CREATE INDEX idx_suppliers_preferred ON suppliers (preferred) WHERE preferred
= TRUE;

-- =====================================================
-- TABLE: supplier_products
-- Products available from suppliers
-- =====================================================

CREATE TABLE supplier_products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    supplier_id UUID NOT NULL REFERENCES suppliers (id) ON DELETE CASCADE,

    -- Product Info
    model_number VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(50) NOT NULL,
    brand VARCHAR(100),

    -- Pricing
    cost DECIMAL(10, 2) NOT NULL,
    retail_suggested DECIMAL(10, 2),

    -- Availability
    available BOOLEAN DEFAULT TRUE,
    lead_time_days INTEGER DEFAULT 0,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT unique_supplier_model UNIQUE (supplier_id, model_number)
);

CREATE INDEX idx_supplier_products_supplier ON supplier_products (supplier_id);
CREATE INDEX idx_supplier_products_category ON supplier_products (category);
CREATE INDEX idx_supplier_products_available ON supplier_products (
    available
) WHERE available
= TRUE;

-- =====================================================
-- TABLE: purchase_orders
-- Track orders to suppliers
-- =====================================================

CREATE TABLE purchase_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    supplier_id UUID NOT NULL REFERENCES suppliers (id) ON DELETE RESTRICT,
    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE RESTRICT,

    -- Order Info
    po_number VARCHAR(50) UNIQUE NOT NULL,
    order_date DATE NOT NULL DEFAULT current_date,
    expected_delivery DATE,
    actual_delivery DATE,

    -- Items (stored as JSONB for flexibility)
    items JSONB NOT NULL DEFAULT '[]'::JSONB,

    -- Financials
    subtotal DECIMAL(12, 2) NOT NULL,
    tax DECIMAL(12, 2) DEFAULT 0,
    shipping DECIMAL(12, 2) DEFAULT 0,
    total DECIMAL(12, 2) GENERATED ALWAYS AS (subtotal + tax + shipping) STORED,

    -- Status
    -- 'pending', 'sent', 'confirmed', 'delivered', 'cancelled'
    status VARCHAR(50) DEFAULT 'pending',

    -- Notes
    notes TEXT,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_purchase_orders_supplier ON purchase_orders (supplier_id);
CREATE INDEX idx_purchase_orders_employee ON purchase_orders (employee_id);
CREATE INDEX idx_purchase_orders_status ON purchase_orders (status);
CREATE INDEX idx_purchase_orders_date ON purchase_orders (order_date);

-- =====================================================
-- TABLE: customer_equipment
-- Track equipment installed at customer locations
-- =====================================================

CREATE TABLE customer_equipment (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    address_id UUID REFERENCES addresses (id) ON DELETE SET NULL,

    -- Equipment Details
    equipment_type VARCHAR(50) NOT NULL, -- 'furnace', 'ac', 'mini_split', etc.
    brand VARCHAR(100),
    model_number VARCHAR(100),
    serial_number VARCHAR(100),

    -- Installation
    installation_date DATE,
    installed_by UUID REFERENCES technicians (id),

    -- Warranty
    warranty_start DATE,
    warranty_end DATE,
    warranty_type VARCHAR(50), -- 'manufacturer', 'extended', 'labor'
    warranty_terms TEXT,

    -- Maintenance
    requires_maintenance BOOLEAN DEFAULT FALSE,
    maintenance_frequency_days INTEGER, -- e.g., 180 for 6 months
    last_maintenance_date DATE,
    next_maintenance_due DATE,

    -- Filter Info (for HVAC systems)
    filter_size VARCHAR(50),
    filter_type VARCHAR(50),
    filter_replacement_frequency_days INTEGER DEFAULT 90,
    last_filter_replacement DATE,

    -- Notes
    notes TEXT,
    additional_info JSONB DEFAULT '{}'::JSONB,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_customer_equipment_customer ON customer_equipment (
    customer_id
);
CREATE INDEX idx_customer_equipment_type ON customer_equipment (equipment_type);
CREATE INDEX idx_customer_equipment_warranty ON customer_equipment (
    warranty_end
)
WHERE warranty_end IS NOT NULL;
CREATE INDEX idx_customer_equipment_maintenance ON customer_equipment (
    next_maintenance_due
)
WHERE requires_maintenance = TRUE;

-- =====================================================
-- TABLE: invoices
-- Financial records for completed work
-- =====================================================

CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE RESTRICT,
    booking_id UUID REFERENCES bookings (id) ON DELETE SET NULL,

    -- Invoice Details
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    invoice_date DATE NOT NULL DEFAULT current_date,
    due_date DATE NOT NULL,

    -- Line Items
    items JSONB NOT NULL DEFAULT '[]'::JSONB,

    -- Financials
    subtotal DECIMAL(10, 2) NOT NULL,
    tax DECIMAL(10, 2) DEFAULT 0,
    discount DECIMAL(10, 2) DEFAULT 0,
    total DECIMAL(10, 2) GENERATED ALWAYS AS (subtotal + tax - discount) STORED,

    -- Payment
    payment_status PAYMENT_STATUS DEFAULT 'unpaid',
    amount_paid DECIMAL(10, 2) DEFAULT 0,
    balance_due DECIMAL(10, 2) GENERATED ALWAYS AS (
        subtotal + tax - discount - amount_paid
    ) STORED,

    -- Payment Methods Used
    -- [{"method": "card", "amount": 100, "date": "2024-01-01"}]
    payment_methods JSONB DEFAULT '[]'::JSONB,

    -- Terms
    terms TEXT,

    -- Notes
    notes TEXT,
    internal_notes TEXT,

    -- Document
    pdf_url TEXT,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT valid_due_date CHECK (due_date >= invoice_date)
);

CREATE INDEX idx_invoices_customer ON invoices (customer_id);
CREATE INDEX idx_invoices_booking ON invoices (booking_id);
CREATE INDEX idx_invoices_status ON invoices (payment_status);
CREATE INDEX idx_invoices_date ON invoices (invoice_date);
CREATE INDEX idx_invoices_unpaid ON invoices (payment_status, due_date)
WHERE payment_status IN ('unpaid', 'partial');

-- =====================================================
-- TABLE: payments
-- Payment transaction log
-- =====================================================

CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    invoice_id UUID NOT NULL REFERENCES invoices (id) ON DELETE RESTRICT,

    -- Payment Details
    payment_date DATE NOT NULL DEFAULT current_date,
    amount DECIMAL(10, 2) NOT NULL,
    payment_method VARCHAR(50) NOT NULL, -- 'card', 'check', 'cash', 'financing'

    -- Check Details
    check_number VARCHAR(50),
    check_status VARCHAR(50), -- 'pending', 'cleared', 'bounced'
    check_cleared_date DATE,

    -- Card Details (last 4 only, never store full numbers)
    card_last_four VARCHAR(4),
    card_type VARCHAR(50),
    transaction_id VARCHAR(100),

    -- Financing Details
    financing_company VARCHAR(100),
    financing_account VARCHAR(50),

    -- Notes
    notes TEXT,

    -- Processed By
    processed_by UUID REFERENCES employees (id),

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT positive_amount CHECK (amount > 0)
);

CREATE INDEX idx_payments_invoice ON payments (invoice_id);
CREATE INDEX idx_payments_date ON payments (payment_date);
CREATE INDEX idx_payments_method ON payments (payment_method);
CREATE INDEX idx_payments_check_pending ON payments (
    payment_method, check_status
)
WHERE payment_method = 'check' AND check_status = 'pending';

-- =====================================================
-- TABLE: work_history
-- Complete service history for customers
-- =====================================================

CREATE TABLE work_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    booking_id UUID REFERENCES bookings (id) ON DELETE SET NULL,
    invoice_id UUID REFERENCES invoices (id) ON DELETE SET NULL,

    -- Service Details
    service_date DATE NOT NULL,
    service_type VARCHAR(50) NOT NULL,
    services_performed TEXT [] DEFAULT '{}',

    -- Assignment
    tech_ids UUID [] DEFAULT '{}',

    -- Financials
    amount DECIMAL(10, 2),
    payment_status PAYMENT_STATUS DEFAULT 'unpaid',

    -- Work Details
    description TEXT,
    completion_notes TEXT,

    -- Photos
    photo_urls TEXT [] DEFAULT '{}',

    -- Equipment Worked On
    equipment_ids UUID [] DEFAULT '{}',

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_work_history_customer ON work_history (customer_id);
CREATE INDEX idx_work_history_booking ON work_history (booking_id);
CREATE INDEX idx_work_history_date ON work_history (service_date);
CREATE INDEX idx_work_history_techs ON work_history USING gin (tech_ids);

-- =====================================================
-- TABLE: audit_log
-- Track all changes across the system
-- =====================================================

DROP TABLE IF EXISTS audit_log CASCADE;

CREATE TABLE audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Who
    employee_id UUID REFERENCES employees (id) ON DELETE SET NULL,
    employee_name VARCHAR(255) NOT NULL, -- Denormalized for history
    employee_position EMPLOYEE_POSITION,

    -- What
    action AUDIT_ACTION NOT NULL,
    table_name VARCHAR(100) NOT NULL,
    record_id UUID,

    -- Details
    old_values JSONB,
    new_values JSONB,
    changes JSONB, -- Computed diff

    -- Context
    ip_address INET,
    user_agent TEXT,
    request_url TEXT,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_audit_log_employee ON audit_log (employee_id);
CREATE INDEX idx_audit_log_table ON audit_log (table_name, record_id);
CREATE INDEX idx_audit_log_action ON audit_log (action);
CREATE INDEX idx_audit_log_created ON audit_log (created_at DESC);

-- =====================================================
-- UPDATED_AT TRIGGERS FOR NEW TABLES
-- =====================================================

CREATE TRIGGER trigger_employees_updated_at
BEFORE UPDATE ON employees
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_employee_permissions_updated_at
BEFORE UPDATE ON employee_permissions
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_time_off_requests_updated_at
BEFORE UPDATE ON time_off_requests
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_time_entries_updated_at
BEFORE UPDATE ON time_entries
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_pay_stubs_updated_at
BEFORE UPDATE ON pay_stubs
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_employee_documents_updated_at
BEFORE UPDATE ON employee_documents
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_equipment_updated_at
BEFORE UPDATE ON equipment
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_equipment_parts_updated_at
BEFORE UPDATE ON equipment_parts
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_suppliers_updated_at
BEFORE UPDATE ON suppliers
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_supplier_products_updated_at
BEFORE UPDATE ON supplier_products
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_purchase_orders_updated_at
BEFORE UPDATE ON purchase_orders
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_customer_equipment_updated_at
BEFORE UPDATE ON customer_equipment
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_invoices_updated_at
BEFORE UPDATE ON invoices
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_payments_updated_at
BEFORE UPDATE ON payments
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_work_history_updated_at
BEFORE UPDATE ON work_history
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- HELPER FUNCTIONS
-- =====================================================

-- Function to automatically set permissions based on position
CREATE OR REPLACE FUNCTION set_default_permissions()
RETURNS TRIGGER AS $$
BEGIN
  -- Create permission entry with defaults based on position
  INSERT INTO employee_permissions (employee_id)
  VALUES (NEW.id);

  -- Set permissions based on position
  IF NEW.position = 'ceo' THEN
    UPDATE employee_permissions SET
      calendar_access = 'admin',
      client_database_access = 'admin',
      equipment_database_access = 'admin',
      supplier_database_access = 'admin',
      employee_management_access = 'admin',
      financial_dashboard_access = 'admin',
      unpaid_balance_access = 'admin',
      service_areas_access = 'admin',
      audit_log_access = 'admin',
      can_approve_time_off = TRUE,
      can_edit_rates = TRUE,
      can_delete_records = TRUE,
      can_export_data = TRUE,
      can_manage_users = TRUE
    WHERE employee_id = NEW.id;

  ELSIF NEW.position = 'manager' THEN
    UPDATE employee_permissions SET
      calendar_access = 'admin',
      client_database_access = 'write',
      equipment_database_access = 'write',
      supplier_database_access = 'write',
      employee_management_access = 'write',
      financial_dashboard_access = 'read',
      unpaid_balance_access = 'write',
      service_areas_access = 'write',
      audit_log_access = 'read',
      can_approve_time_off = TRUE,
      can_edit_rates = FALSE,
      can_delete_records = FALSE,
      can_export_data = TRUE,
      can_manage_users = FALSE
    WHERE employee_id = NEW.id;

  ELSIF NEW.position = 'secretary' THEN
    UPDATE employee_permissions SET
      calendar_access = 'write',
      client_database_access = 'write',
      equipment_database_access = 'read',
      supplier_database_access = 'read',
      employee_management_access = 'read',
      financial_dashboard_access = 'none',
      unpaid_balance_access = 'write',
      service_areas_access = 'read',
      audit_log_access = 'none',
      can_approve_time_off = FALSE,
      can_edit_rates = FALSE,
      can_delete_records = FALSE,
      can_export_data = TRUE,
      can_manage_users = FALSE
    WHERE employee_id = NEW.id;

  ELSIF NEW.position IN ('hvac_tech', 'apprentice') THEN
    UPDATE employee_permissions SET
      calendar_access = 'read',
      client_database_access = 'read',
      equipment_database_access = 'read',
      supplier_database_access = 'read',
      employee_management_access = 'none',
      financial_dashboard_access = 'none',
      unpaid_balance_access = 'none',
      service_areas_access = 'read',
      audit_log_access = 'none',
      can_approve_time_off = FALSE,
      can_edit_rates = FALSE,
      can_delete_records = FALSE,
      can_export_data = FALSE,
      can_manage_users = FALSE
    WHERE employee_id = NEW.id;

  ELSIF NEW.position = 'admin' THEN
    UPDATE employee_permissions SET
      calendar_access = 'admin',
      client_database_access = 'admin',
      equipment_database_access = 'admin',
      supplier_database_access = 'admin',
      employee_management_access = 'admin',
      financial_dashboard_access = 'admin',
      unpaid_balance_access = 'admin',
      service_areas_access = 'admin',
      audit_log_access = 'admin',
      can_approve_time_off = TRUE,
      can_edit_rates = TRUE,
      can_delete_records = TRUE,
      can_export_data = TRUE,
      can_manage_users = TRUE
    WHERE employee_id = NEW.id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_set_employee_permissions
AFTER INSERT ON employees
FOR EACH ROW
EXECUTE FUNCTION set_default_permissions();

-- Function to calculate days past due for invoices
CREATE OR REPLACE FUNCTION get_days_past_due(p_invoice_id UUID)
RETURNS INTEGER AS $$
DECLARE
  v_due_date DATE;
  v_payment_status payment_status;
BEGIN
  SELECT due_date, payment_status INTO v_due_date, v_payment_status
  FROM invoices
  WHERE id = p_invoice_id;

  IF v_payment_status = 'paid' THEN
    RETURN 0;
  END IF;

  IF v_due_date < CURRENT_DATE THEN
    RETURN CURRENT_DATE - v_due_date;
  END IF;

  RETURN 0;
END;
$$ LANGUAGE plpgsql STABLE;

-- Function to update work history when booking is completed
CREATE OR REPLACE FUNCTION sync_work_history_from_booking()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
    INSERT INTO work_history (
      customer_id,
      booking_id,
      service_date,
      service_type,
      services_performed,
      tech_ids,
      amount,
      description,
      completion_notes
    ) VALUES (
      NEW.customer_id,
      NEW.id,
      COALESCE(NEW.actual_end::DATE, NEW.scheduled_start::DATE),
      NEW.service_category::VARCHAR,
      NEW.subservices,
      NEW.tech_ids,
      NEW.actual_cost,
      NEW.description,
      NEW.completion_notes
    )
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_sync_work_history
AFTER INSERT OR UPDATE ON bookings
FOR EACH ROW
EXECUTE FUNCTION sync_work_history_from_booking();

-- =====================================================
-- COMMENTS FOR DOCUMENTATION
-- =====================================================

COMMENT ON TABLE employees IS
'Employee information, authentication, and profile data';
COMMENT ON TABLE employee_permissions IS
'Fine-grained permission control for each employee';
COMMENT ON TABLE time_off_requests IS
'PTO, sick leave, and unpaid time off requests';
COMMENT ON TABLE time_entries IS 'Clock in/out tracking for payroll';
COMMENT ON TABLE pay_stubs IS 'Payroll records with calculated totals';
COMMENT ON TABLE employee_documents IS
'Contracts, certifications, and employee files';
COMMENT ON TABLE equipment IS 'Product catalog with manuals and specifications';
COMMENT ON TABLE equipment_parts IS 'Parts inventory linked to equipment';
COMMENT ON TABLE suppliers IS 'Vendor and supplier contact information';
COMMENT ON TABLE supplier_products IS
'Products available from each supplier with pricing';
COMMENT ON TABLE purchase_orders IS 'Orders placed with suppliers';
COMMENT ON TABLE customer_equipment IS
'Equipment installed at customer locations with warranty tracking';
COMMENT ON TABLE invoices IS 'Financial records for completed work';
COMMENT ON TABLE payments IS
'Payment transaction log with multiple payment methods';
COMMENT ON TABLE work_history IS
'Complete service history timeline for customers';
COMMENT ON TABLE audit_log IS
'System-wide change tracking for security and compliance';
