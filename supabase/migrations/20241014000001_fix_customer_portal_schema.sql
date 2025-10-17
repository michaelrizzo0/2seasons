-- Migration: Fix Customer Portal Schema Issues
-- Date: 2024-10-14
-- Purpose: Fix broken foreign keys and unify customer data model

-- ============================================================================
-- CRITICAL FIX #1: Create 'clients' view as alias for 'customers'
-- This fixes all broken references to non-existent 'clients' table
-- ============================================================================

-- Drop existing clients table/view if it exists
DROP TABLE IF EXISTS clients CASCADE;
DROP VIEW IF EXISTS clients CASCADE;

-- Create as view
CREATE VIEW clients AS
SELECT * FROM customers;

-- ============================================================================
-- CRITICAL FIX #2: Add authentication fields to customers table
-- This allows customers table to serve as single source of truth
-- ============================================================================

ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS password_hash TEXT,
  ADD COLUMN IF NOT EXISTS email_verification_token TEXT,
  ADD COLUMN IF NOT EXISTS reset_password_token TEXT,
  ADD COLUMN IF NOT EXISTS reset_password_expires TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_login TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS is_portal_active BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS portal_created_at TIMESTAMPTZ;

-- Create index for email lookups (case-insensitive)
CREATE INDEX IF NOT EXISTS idx_customers_email_lower
  ON customers(LOWER(email))
  WHERE deleted_at IS NULL;

-- Create index for portal active users
CREATE INDEX IF NOT EXISTS idx_customers_portal_active
  ON customers(is_portal_active)
  WHERE deleted_at IS NULL AND is_portal_active = true;

-- ============================================================================
-- CRITICAL FIX #3: Fix customer_accounts table if it exists
-- Update to reference customers instead of non-existent clients
-- ============================================================================

DO $$
BEGIN
  -- Check if customer_accounts table exists
  IF EXISTS (SELECT FROM pg_tables WHERE tablename = 'customer_accounts') THEN

    -- Drop the broken foreign key constraint
    ALTER TABLE customer_accounts DROP CONSTRAINT IF EXISTS customer_accounts_client_id_fkey;

    -- Rename client_id to customer_id for consistency
    IF EXISTS (
      SELECT FROM information_schema.columns
      WHERE table_name = 'customer_accounts' AND column_name = 'client_id'
    ) THEN
      ALTER TABLE customer_accounts RENAME COLUMN client_id TO customer_id;
    END IF;

    -- Add proper foreign key to customers table
    ALTER TABLE customer_accounts
      ADD CONSTRAINT customer_accounts_customer_id_fkey
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE;

  END IF;
END $$;

-- ============================================================================
-- CRITICAL FIX #4: Fix service_requests table
-- Update to reference correct tables
-- ============================================================================

DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE tablename = 'service_requests') THEN

    -- Drop broken constraints
    ALTER TABLE service_requests DROP CONSTRAINT IF EXISTS service_requests_client_id_fkey;
    ALTER TABLE service_requests DROP CONSTRAINT IF EXISTS service_requests_scheduled_appointment_id_fkey;

    -- Remove client_id column if it exists (use customer_id instead)
    IF EXISTS (
      SELECT FROM information_schema.columns
      WHERE table_name = 'service_requests' AND column_name = 'client_id'
    ) THEN
      ALTER TABLE service_requests DROP COLUMN client_id;
    END IF;

    -- Ensure customer_id column exists and has proper constraint
    IF NOT EXISTS (
      SELECT FROM information_schema.columns
      WHERE table_name = 'service_requests' AND column_name = 'customer_id'
    ) THEN
      ALTER TABLE service_requests ADD COLUMN customer_id UUID;
    END IF;

    ALTER TABLE service_requests
      DROP CONSTRAINT IF EXISTS service_requests_customer_id_fkey;
    ALTER TABLE service_requests
      ADD CONSTRAINT service_requests_customer_id_fkey
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE;

    -- Fix appointment reference (should be booking_id not scheduled_appointment_id)
    IF EXISTS (
      SELECT FROM information_schema.columns
      WHERE table_name = 'service_requests' AND column_name = 'scheduled_appointment_id'
    ) THEN
      ALTER TABLE service_requests RENAME COLUMN scheduled_appointment_id TO scheduled_booking_id;
    END IF;

    -- Add proper foreign key to bookings table
    IF EXISTS (
      SELECT FROM information_schema.columns
      WHERE table_name = 'service_requests' AND column_name = 'scheduled_booking_id'
    ) THEN
      ALTER TABLE service_requests
        DROP CONSTRAINT IF EXISTS service_requests_scheduled_booking_id_fkey;
      ALTER TABLE service_requests
        ADD CONSTRAINT service_requests_scheduled_booking_id_fkey
        FOREIGN KEY (scheduled_booking_id) REFERENCES bookings(id) ON DELETE SET NULL;
    END IF;

  END IF;
END $$;

-- ============================================================================
-- CRITICAL FIX #5: Fix customer_reviews table
-- Update to reference bookings instead of appointments
-- ============================================================================

DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE tablename = 'customer_reviews') THEN

    -- Drop broken appointment constraint
    ALTER TABLE customer_reviews DROP CONSTRAINT IF EXISTS customer_reviews_appointment_id_fkey;

    -- Rename appointment_id to booking_id (only if booking_id doesn't exist)
    IF EXISTS (
      SELECT FROM information_schema.columns
      WHERE table_name = 'customer_reviews' AND column_name = 'appointment_id'
    ) AND NOT EXISTS (
      SELECT FROM information_schema.columns
      WHERE table_name = 'customer_reviews' AND column_name = 'booking_id'
    ) THEN
      ALTER TABLE customer_reviews RENAME COLUMN appointment_id TO booking_id;
    END IF;

    -- Add proper foreign key to bookings table
    IF EXISTS (
      SELECT FROM information_schema.columns
      WHERE table_name = 'customer_reviews' AND column_name = 'booking_id'
    ) THEN
      ALTER TABLE customer_reviews
        DROP CONSTRAINT IF EXISTS customer_reviews_booking_id_fkey;
      ALTER TABLE customer_reviews
        ADD CONSTRAINT customer_reviews_booking_id_fkey
        FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE;
    END IF;

  END IF;
END $$;

-- ============================================================================
-- CRITICAL FIX #6: Fix documents table
-- Update to reference customers instead of clients
-- ============================================================================

DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE tablename = 'documents') THEN

    -- Drop broken client_id constraint
    ALTER TABLE documents DROP CONSTRAINT IF EXISTS documents_client_id_fkey;

    -- Rename client_id to customer_id (only if customer_id doesn't exist)
    IF EXISTS (
      SELECT FROM information_schema.columns
      WHERE table_name = 'documents' AND column_name = 'client_id'
    ) AND NOT EXISTS (
      SELECT FROM information_schema.columns
      WHERE table_name = 'documents' AND column_name = 'customer_id'
    ) THEN
      ALTER TABLE documents RENAME COLUMN client_id TO customer_id;
    END IF;

    -- Add proper foreign key
    IF EXISTS (
      SELECT FROM information_schema.columns
      WHERE table_name = 'documents' AND column_name = 'customer_id'
    ) THEN
      ALTER TABLE documents
        DROP CONSTRAINT IF EXISTS documents_customer_id_fkey;
      ALTER TABLE documents
        ADD CONSTRAINT documents_customer_id_fkey
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE;
    END IF;

  END IF;
END $$;

-- ============================================================================
-- CRITICAL FIX #7: Fix customer_notifications table
-- Ensure it uses unified customer model
-- ============================================================================

DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE tablename = 'customer_notifications') THEN

    -- Update to reference customers table properly
    ALTER TABLE customer_notifications DROP CONSTRAINT IF EXISTS customer_notifications_customer_id_fkey;

    IF EXISTS (
      SELECT FROM information_schema.columns
      WHERE table_name = 'customer_notifications' AND column_name = 'customer_id'
    ) THEN
      ALTER TABLE customer_notifications
        ADD CONSTRAINT customer_notifications_customer_id_fkey
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE;
    END IF;

  END IF;
END $$;

-- ============================================================================
-- DATA MIGRATION: Merge customer_accounts into customers if data exists
-- ============================================================================

DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE tablename = 'customer_accounts') THEN

    -- Migrate customer_accounts data to customers table
    -- Match by email address (case-insensitive)
    UPDATE customers c
    SET
      password_hash = ca.password_hash,
      email_verification_token = ca.email_verification_token,
      reset_password_token = ca.reset_password_token,
      reset_password_expires = ca.reset_password_expires,
      last_login = ca.last_login,
      is_portal_active = true,
      portal_created_at = ca.created_at,
      updated_at = NOW()
    FROM customer_accounts ca
    WHERE LOWER(c.email) = LOWER(ca.email)
      AND c.deleted_at IS NULL;

    -- Log migration results
    RAISE NOTICE 'Migrated % customer accounts to customers table',
      (SELECT COUNT(*) FROM customer_accounts ca
       WHERE EXISTS (SELECT 1 FROM customers c WHERE LOWER(c.email) = LOWER(ca.email)));

  END IF;
END $$;

-- ============================================================================
-- RLS POLICIES: Update for unified customer access
-- ============================================================================

-- Drop old customer_accounts policies if they exist
DROP POLICY IF EXISTS "Customers can view own profile" ON customer_accounts;
DROP POLICY IF EXISTS "Customers can update own profile" ON customer_accounts;

-- Update customers table RLS for dual portal access
DROP POLICY IF EXISTS "Customers can view own profile" ON customers;
CREATE POLICY "Customers can view own profile"
  ON customers FOR SELECT
  USING (
    -- Customer portal access (via Supabase Auth)
    auth.uid()::text = id::text
    OR
    -- Employee portal access (via JWT claims)
    id::text = (current_setting('request.jwt.claims', true)::json->>'customer_id')
    OR
    -- Service role bypass
    auth.jwt()->>'role' = 'service_role'
  );

DROP POLICY IF EXISTS "Customers can update own profile" ON customers;
CREATE POLICY "Customers can update own profile"
  ON customers FOR UPDATE
  USING (
    auth.uid()::text = id::text
    OR
    id::text = (current_setting('request.jwt.claims', true)::json->>'customer_id')
    OR
    auth.jwt()->>'role' = 'service_role'
  )
  WITH CHECK (
    auth.uid()::text = id::text
    OR
    id::text = (current_setting('request.jwt.claims', true)::json->>'customer_id')
    OR
    auth.jwt()->>'role' = 'service_role'
  );

-- ============================================================================
-- AUDIT LOGGING: Track portal source for changes
-- ============================================================================

-- Add column to track which portal made changes
ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS last_modified_by_portal VARCHAR(20);

-- Update trigger to track modification source
CREATE OR REPLACE FUNCTION track_customer_modification_source()
RETURNS TRIGGER AS $$
BEGIN
  NEW.last_modified_by_portal :=
    COALESCE(
      current_setting('app.portal_source', true),
      'system'
    );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_track_customer_modifications ON customers;
CREATE TRIGGER trigger_track_customer_modifications
  BEFORE UPDATE ON customers
  FOR EACH ROW
  EXECUTE FUNCTION track_customer_modification_source();

-- ============================================================================
-- MONITORING FUNCTIONS: Data integrity checks
-- ============================================================================

-- Function to check for customers with portal activity but no portal account
CREATE OR REPLACE FUNCTION check_customers_missing_portal()
RETURNS TABLE (
  customer_id UUID,
  customer_email TEXT,
  has_bookings BOOLEAN,
  has_invoices BOOLEAN,
  customer_since DATE
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    c.id,
    c.email,
    EXISTS(SELECT 1 FROM bookings WHERE customer_id = c.id) as has_bookings,
    EXISTS(SELECT 1 FROM invoices WHERE customer_id = c.id) as has_invoices,
    c.customer_since
  FROM customers c
  WHERE c.is_portal_active = FALSE
    AND c.email IS NOT NULL
    AND c.deleted_at IS NULL
    AND (
      EXISTS(SELECT 1 FROM bookings WHERE customer_id = c.id)
      OR EXISTS(SELECT 1 FROM invoices WHERE customer_id = c.id)
    )
  ORDER BY c.customer_since DESC;
END;
$$ LANGUAGE plpgsql;

-- Function to check for duplicate emails
CREATE OR REPLACE FUNCTION check_duplicate_customer_emails()
RETURNS TABLE (
  email_address TEXT,
  customer_count BIGINT,
  customer_ids UUID[]
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    LOWER(c.email) as email_address,
    COUNT(*)::BIGINT as customer_count,
    ARRAY_AGG(c.id) as customer_ids
  FROM customers c
  WHERE c.email IS NOT NULL
    AND c.deleted_at IS NULL
  GROUP BY LOWER(c.email)
  HAVING COUNT(*) > 1;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- CLEANUP: Optional - Remove customer_accounts table if migration successful
-- ============================================================================

-- UNCOMMENT BELOW AFTER VERIFYING MIGRATION SUCCESS:
-- DROP TABLE IF EXISTS customer_accounts CASCADE;
-- DROP TABLE IF EXISTS customer_portal_users CASCADE;
-- DROP TABLE IF EXISTS customer_portal_sessions CASCADE;

-- ============================================================================
-- COMMENTS & DOCUMENTATION
-- ============================================================================

COMMENT ON VIEW clients IS 'Alias view for customers table to maintain backward compatibility';
COMMENT ON COLUMN customers.password_hash IS 'Hashed password for customer portal authentication';
COMMENT ON COLUMN customers.is_portal_active IS 'Indicates if customer has activated their portal account';
COMMENT ON COLUMN customers.last_modified_by_portal IS 'Tracks which portal (employee_portal, customer_portal, system) last modified this record';
COMMENT ON FUNCTION check_customers_missing_portal IS 'Identifies customers with activity who could benefit from portal access';
COMMENT ON FUNCTION check_duplicate_customer_emails IS 'Detects email duplicates that need manual resolution';

-- ============================================================================
-- COMPLETION LOG
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Customer Portal Schema Fix Complete';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Fixed Issues:';
  RAISE NOTICE '  ✓ Created clients view as alias for customers';
  RAISE NOTICE '  ✓ Added authentication fields to customers table';
  RAISE NOTICE '  ✓ Fixed customer_accounts foreign keys';
  RAISE NOTICE '  ✓ Fixed service_requests references';
  RAISE NOTICE '  ✓ Fixed customer_reviews to use bookings';
  RAISE NOTICE '  ✓ Fixed documents table references';
  RAISE NOTICE '  ✓ Migrated customer_accounts data to customers';
  RAISE NOTICE '  ✓ Updated RLS policies for dual portal access';
  RAISE NOTICE '  ✓ Added audit logging for portal sources';
  RAISE NOTICE '  ✓ Created monitoring functions';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Next Steps:';
  RAISE NOTICE '  1. Verify data migration: SELECT * FROM check_customers_missing_portal();';
  RAISE NOTICE '  2. Check for duplicates: SELECT * FROM check_duplicate_customer_emails();';
  RAISE NOTICE '  3. Test customer portal login';
  RAISE NOTICE '  4. Test employee portal customer management';
  RAISE NOTICE '  5. If successful, uncomment DROP TABLE statements at end of migration';
  RAISE NOTICE '========================================';
END $$;
