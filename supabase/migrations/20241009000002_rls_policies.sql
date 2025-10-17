-- =====================================================
-- Migration: Row Level Security (RLS) Policies
-- Description: Comprehensive security policies to protect PII and enforce access control
-- =====================================================

-- =====================================================
-- ENABLE RLS ON ALL TABLES
-- =====================================================

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE technicians ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE approved_zips ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE otp_codes ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- CUSTOMERS TABLE - RLS POLICIES
-- Customers can only see their own data
-- Service role can see all (for admin/API operations)
-- =====================================================

-- Policy: Service role has full access (for server-side operations)
CREATE POLICY "Service role full access to customers"
  ON customers
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Policy: Authenticated users can read their own data
-- Note: In a real app, you'd use auth.uid() = id or a customer_user_id FK
CREATE POLICY "Customers can view own profile"
  ON customers
  FOR SELECT
  TO authenticated
  USING (
    -- Allow if this is their record (assuming Supabase Auth integration)
    id::text = (current_setting('request.jwt.claims', true)::json->>'customer_id')
  );

-- Policy: Customers can update their own data (except verification fields)
CREATE POLICY "Customers can update own profile"
  ON customers
  FOR UPDATE
  TO authenticated
  USING (
    id::text = (current_setting('request.jwt.claims', true)::json->>'customer_id')
  )
  WITH CHECK (
    id::text = (current_setting('request.jwt.claims', true)::json->>'customer_id')
    -- Prevent customers from self-verifying
    AND verified_email = (SELECT verified_email FROM customers WHERE id = customers.id)
    AND verified_phone = (SELECT verified_phone FROM customers WHERE id = customers.id)
  );

-- Policy: Anonymous users can create customers (for signup)
CREATE POLICY "Anonymous can create customer"
  ON customers
  FOR INSERT
  TO anon
  WITH CHECK (true);

-- =====================================================
-- ADDRESSES TABLE - RLS POLICIES
-- Users can only access addresses linked to their customer record
-- =====================================================

CREATE POLICY "Service role full access to addresses"
  ON addresses
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Customers can view own addresses"
  ON addresses
  FOR SELECT
  TO authenticated
  USING (
    customer_id::text = (current_setting('request.jwt.claims', true)::json->>'customer_id')
  );

CREATE POLICY "Customers can manage own addresses"
  ON addresses
  FOR ALL
  TO authenticated
  USING (
    customer_id::text = (current_setting('request.jwt.claims', true)::json->>'customer_id')
  )
  WITH CHECK (
    customer_id::text = (current_setting('request.jwt.claims', true)::json->>'customer_id')
  );

-- =====================================================
-- TECHNICIANS TABLE - RLS POLICIES
-- Public can view basic info, full details for service role
-- =====================================================

CREATE POLICY "Service role full access to technicians"
  ON technicians
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Policy: Public can view active technicians (limited fields via view)
CREATE POLICY "Public can view active technicians"
  ON technicians
  FOR SELECT
  TO anon, authenticated
  USING (active = TRUE AND deleted_at IS NULL);

-- Note: Create a view for public-facing technician data
CREATE OR REPLACE VIEW public_technicians AS
SELECT
  id,
  first_name,
  last_name,
  role,
  skills,
  specializations,
  avatar_url,
  bio,
  years_experience
FROM technicians
WHERE active = TRUE AND deleted_at IS NULL;

-- =====================================================
-- SERVICE_AREAS TABLE - RLS POLICIES
-- Public read access, service role for management
-- =====================================================

CREATE POLICY "Service role full access to service_areas"
  ON service_areas
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can view active service areas"
  ON service_areas
  FOR SELECT
  TO anon, authenticated
  USING (active = TRUE);

-- =====================================================
-- APPROVED_ZIPS TABLE - RLS POLICIES
-- Public read for ZIP validation, service role for management
-- =====================================================

CREATE POLICY "Service role full access to approved_zips"
  ON approved_zips
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can view active approved zips"
  ON approved_zips
  FOR SELECT
  TO anon, authenticated
  USING (active = TRUE);

-- =====================================================
-- BOOKINGS TABLE - RLS POLICIES
-- Customers see their bookings, techs see assigned, service role sees all
-- =====================================================

CREATE POLICY "Service role full access to bookings"
  ON bookings
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Customers can view own bookings"
  ON bookings
  FOR SELECT
  TO authenticated
  USING (
    customer_id::text = (current_setting('request.jwt.claims', true)::json->>'customer_id')
  );

CREATE POLICY "Customers can create bookings"
  ON bookings
  FOR INSERT
  TO authenticated, anon
  WITH CHECK (true); -- Additional validation in application layer

CREATE POLICY "Customers can update own pending bookings"
  ON bookings
  FOR UPDATE
  TO authenticated
  USING (
    customer_id::text = (current_setting('request.jwt.claims', true)::json->>'customer_id')
    AND status = 'pending'
  )
  WITH CHECK (
    customer_id::text = (current_setting('request.jwt.claims', true)::json->>'customer_id')
  );

-- =====================================================
-- OTP_CODES TABLE - RLS POLICIES
-- Highly restricted - only service role access
-- =====================================================

CREATE POLICY "Service role only access to otp_codes"
  ON otp_codes
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- No public access to OTP codes - all operations via server-side API

-- =====================================================
-- SECURITY FUNCTIONS
-- Helper functions for RLS policies
-- =====================================================

-- Function to check if current user is admin (example)
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (
    current_setting('request.jwt.claims', true)::json->>'role' = 'admin'
  );
EXCEPTION
  WHEN OTHERS THEN
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Function to get current customer ID from JWT
CREATE OR REPLACE FUNCTION current_customer_id()
RETURNS UUID AS $$
BEGIN
  RETURN (current_setting('request.jwt.claims', true)::json->>'customer_id')::uuid;
EXCEPTION
  WHEN OTHERS THEN
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Function to check if user can access booking
CREATE OR REPLACE FUNCTION can_access_booking(p_booking_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_customer_id UUID;
  v_is_tech BOOLEAN;
BEGIN
  v_customer_id := current_customer_id();

  -- Check if user is the customer
  IF EXISTS(
    SELECT 1 FROM bookings
    WHERE id = p_booking_id
    AND customer_id = v_customer_id
  ) THEN
    RETURN TRUE;
  END IF;

  -- Check if user is assigned technician
  SELECT EXISTS(
    SELECT 1 FROM bookings b
    INNER JOIN technicians t ON t.id = ANY(b.tech_ids)
    WHERE b.id = p_booking_id
    AND t.email = (current_setting('request.jwt.claims', true)::json->>'email')
  ) INTO v_is_tech;

  RETURN v_is_tech;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- =====================================================
-- AUDIT LOGGING (Optional but recommended)
-- Track changes to sensitive tables
-- =====================================================

CREATE TABLE IF NOT EXISTS audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name TEXT NOT NULL,
  record_id UUID NOT NULL,
  action TEXT NOT NULL, -- 'INSERT', 'UPDATE', 'DELETE'
  old_data JSONB,
  new_data JSONB,
  changed_by UUID,
  changed_at TIMESTAMPTZ DEFAULT NOW(),
  ip_address INET
);

CREATE INDEX idx_audit_log_table_record ON audit_log(table_name, record_id);
CREATE INDEX idx_audit_log_changed_at ON audit_log(changed_at);

-- Audit trigger function
CREATE OR REPLACE FUNCTION audit_trigger()
RETURNS TRIGGER AS $$
DECLARE
  v_old_data JSONB;
  v_new_data JSONB;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_old_data := row_to_json(OLD)::jsonb;
    v_new_data := NULL;
  ELSIF TG_OP = 'UPDATE' THEN
    v_old_data := row_to_json(OLD)::jsonb;
    v_new_data := row_to_json(NEW)::jsonb;
  ELSIF TG_OP = 'INSERT' THEN
    v_old_data := NULL;
    v_new_data := row_to_json(NEW)::jsonb;
  END IF;

  INSERT INTO audit_log (
    table_name,
    record_id,
    action,
    old_data,
    new_data,
    changed_by
  ) VALUES (
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id),
    TG_OP,
    v_old_data,
    v_new_data,
    current_customer_id()
  );

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Apply audit triggers to sensitive tables
CREATE TRIGGER audit_customers
  AFTER INSERT OR UPDATE OR DELETE ON customers
  FOR EACH ROW EXECUTE FUNCTION audit_trigger();

CREATE TRIGGER audit_bookings
  AFTER INSERT OR UPDATE OR DELETE ON bookings
  FOR EACH ROW EXECUTE FUNCTION audit_trigger();

-- =====================================================
-- RATE LIMITING (Prevent abuse)
-- =====================================================

CREATE TABLE IF NOT EXISTS rate_limit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  identifier TEXT NOT NULL, -- IP, customer_id, or email
  action TEXT NOT NULL, -- 'otp_request', 'booking_create'
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_rate_limit_identifier_action ON rate_limit_log(identifier, action, created_at);

-- Function to check rate limit
CREATE OR REPLACE FUNCTION check_rate_limit(
  p_identifier TEXT,
  p_action TEXT,
  p_max_attempts INTEGER,
  p_window_minutes INTEGER
)
RETURNS BOOLEAN AS $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count
  FROM rate_limit_log
  WHERE identifier = p_identifier
    AND action = p_action
    AND created_at > NOW() - (p_window_minutes || ' minutes')::INTERVAL;

  IF v_count >= p_max_attempts THEN
    RETURN FALSE;
  END IF;

  -- Log this attempt
  INSERT INTO rate_limit_log (identifier, action)
  VALUES (p_identifier, p_action);

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- Cleanup old rate limit logs (keep last 7 days)
CREATE OR REPLACE FUNCTION cleanup_rate_limit_log()
RETURNS void AS $$
BEGIN
  DELETE FROM rate_limit_log
  WHERE created_at < NOW() - INTERVAL '7 days';
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- DATA MASKING FUNCTIONS (for logs and exports)
-- =====================================================

-- Mask email (show first 2 chars + domain)
CREATE OR REPLACE FUNCTION mask_email(p_email TEXT)
RETURNS TEXT AS $$
BEGIN
  IF p_email IS NULL THEN
    RETURN NULL;
  END IF;
  RETURN REGEXP_REPLACE(p_email, '(.{2})(.*)(@.*)', '\1***\3');
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Mask phone (show last 4 digits)
CREATE OR REPLACE FUNCTION mask_phone(p_phone TEXT)
RETURNS TEXT AS $$
BEGIN
  IF p_phone IS NULL THEN
    RETURN NULL;
  END IF;
  RETURN '***-***-' || RIGHT(REGEXP_REPLACE(p_phone, '[^0-9]', '', 'g'), 4);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- =====================================================
-- VIEWS FOR SAFE PUBLIC ACCESS
-- =====================================================

-- Safe customer summary (for admin dashboards)
CREATE OR REPLACE VIEW customer_summary AS
SELECT
  c.id,
  c.first_name,
  c.last_name,
  mask_email(c.email) AS masked_email,
  mask_phone(c.phone) AS masked_phone,
  c.verified_email,
  c.verified_phone,
  c.customer_since,
  c.last_contact_at,
  COUNT(DISTINCT b.id) AS total_bookings,
  COUNT(DISTINCT b.id) FILTER (WHERE b.status = 'completed') AS completed_bookings,
  MAX(b.scheduled_start) AS last_booking_date
FROM customers c
LEFT JOIN bookings b ON b.customer_id = c.id
WHERE c.deleted_at IS NULL
GROUP BY c.id, c.first_name, c.last_name, c.email, c.phone,
         c.verified_email, c.verified_phone, c.customer_since, c.last_contact_at;

COMMENT ON VIEW customer_summary IS 'Safe customer overview with masked PII for dashboards';

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON POLICY "Service role full access to customers" ON customers IS
  'Service role (backend API) has unrestricted access for business operations';

COMMENT ON POLICY "Customers can view own profile" ON customers IS
  'Authenticated customers can only view their own profile data';

COMMENT ON FUNCTION check_rate_limit IS
  'Prevents abuse by limiting actions per identifier within a time window';

COMMENT ON FUNCTION mask_email IS
  'Masks email addresses for safe display in logs and exports';

COMMENT ON FUNCTION mask_phone IS
  'Masks phone numbers showing only last 4 digits';
