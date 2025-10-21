-- Performance Optimization: Add Indexes for Frequently Queried Fields
-- These indexes will significantly improve query performance
-- for the employee portal

-- ============================================================================
-- EMPLOYEES TABLE INDEXES
-- ============================================================================

-- Index for employee login (email lookup)
CREATE INDEX IF NOT EXISTS idx_employees_email ON employees (email);

-- Index for active employees (frequently filtered)
CREATE INDEX IF NOT EXISTS idx_employees_active ON employees (
    active
) WHERE active
= true;

-- Index for technician lookups
CREATE INDEX IF NOT EXISTS idx_employees_position ON employees (position);

-- ============================================================================
-- BOOKINGS TABLE INDEXES
-- ============================================================================

-- Index for calendar date range queries (most common query)
CREATE INDEX IF NOT EXISTS idx_bookings_scheduled_start ON bookings (
    scheduled_start
);
CREATE INDEX IF NOT EXISTS idx_bookings_scheduled_end ON bookings (
    scheduled_end
);

-- Composite index for date range queries
CREATE INDEX IF NOT EXISTS idx_bookings_date_range ON bookings (
    scheduled_start, scheduled_end
);

-- GIN index for tech_ids array (for filtering by technician)
CREATE INDEX IF NOT EXISTS idx_bookings_tech_ids ON bookings USING gin (
    tech_ids
);

-- Index for booking status
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings (status);

-- Index for customer lookups
CREATE INDEX IF NOT EXISTS idx_bookings_customer_id ON bookings (customer_id);

-- Index for emergency bookings
CREATE INDEX IF NOT EXISTS idx_bookings_emergency ON bookings (
    is_emergency
) WHERE is_emergency
= true;

-- ============================================================================
-- CUSTOMERS TABLE INDEXES
-- ============================================================================

-- Index for customer email lookups
CREATE INDEX IF NOT EXISTS idx_customers_email ON customers (email);

-- Index for customer phone lookups
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers (phone);

-- Full-text search index for customer search
CREATE INDEX IF NOT EXISTS idx_customers_search ON customers USING gin (
    to_tsvector(
        'english',
        first_name || ' '
        || last_name || ' '
        || coalesce(email, '') || ' '
        || coalesce(phone, '')
    )
);

-- ============================================================================
-- ADDRESSES TABLE INDEXES
-- ============================================================================

-- Index for customer addresses
CREATE INDEX IF NOT EXISTS idx_addresses_customer_id ON addresses (customer_id);

-- Index for location-based queries (if using lat/lng)
CREATE INDEX IF NOT EXISTS idx_addresses_location ON addresses (
    lat, lng
) WHERE lat IS NOT null
AND lng IS NOT null;

-- Index for city/state lookups
CREATE INDEX IF NOT EXISTS idx_addresses_city_state ON addresses (city, state);

-- ============================================================================
-- EQUIPMENT TABLE INDEXES
-- ============================================================================
-- Note: Equipment table structure varies by implementation
-- Only create indexes for columns that exist

-- Index for equipment type (if column exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'equipment' AND column_name = 'equipment_type'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_equipment_type ON equipment(equipment_type);
  END IF;
END $$;

-- Index for brand/model searches (if column exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'equipment' AND column_name = 'brand'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_equipment_brand ON equipment(brand);
  END IF;
END $$;

-- ============================================================================
-- SESSIONS TABLE INDEXES
-- ============================================================================
-- Only create if sessions table exists

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sessions') THEN
    CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
    CREATE INDEX IF NOT EXISTS idx_sessions_employee_id ON sessions(employee_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
  END IF;
END $$;

-- ============================================================================
-- AUDIT LOG INDEXES
-- ============================================================================
-- Only create if audit_log table exists

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'audit_log') THEN
    CREATE INDEX IF NOT EXISTS idx_audit_log_employee_id ON audit_log(employee_id);
    CREATE INDEX IF NOT EXISTS idx_audit_log_timestamp ON audit_log(timestamp DESC);
    CREATE INDEX IF NOT EXISTS idx_audit_log_table ON audit_log(table_name);
    CREATE INDEX IF NOT EXISTS idx_audit_log_employee_timestamp ON audit_log(employee_id, timestamp DESC);
  END IF;
END $$;

-- ============================================================================
-- EMPLOYEE PREFERENCES TABLE INDEXES
-- ============================================================================
-- Only create if employee_preferences table exists

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'employee_preferences') THEN
    CREATE INDEX IF NOT EXISTS idx_employee_preferences_employee_id ON employee_preferences(employee_id);
  END IF;
END $$;

-- ============================================================================
-- ANALYZE TABLES
-- ============================================================================
-- Update table statistics for query planner (only if tables exist)

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'employees') THEN
    ANALYZE employees;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'bookings') THEN
    ANALYZE bookings;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'customers') THEN
    ANALYZE customers;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'addresses') THEN
    ANALYZE addresses;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'equipment') THEN
    ANALYZE equipment;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sessions') THEN
    ANALYZE sessions;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'audit_log') THEN
    ANALYZE audit_log;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'employee_preferences') THEN
    ANALYZE employee_preferences;
  END IF;
END $$;
