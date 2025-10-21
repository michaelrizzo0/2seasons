-- Migration: Password Reset System
-- Description: Add password reset functionality for admin to reset employee/customer passwords
-- Created: 2025-10-19

-- ============================================================================
-- 1. Add password reset columns to employees table
-- ============================================================================
ALTER TABLE employees
ADD COLUMN IF NOT EXISTS force_password_change BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS password_reset_token TEXT,
ADD COLUMN IF NOT EXISTS password_reset_expires_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS password_last_changed TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS failed_login_attempts INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS account_locked_until TIMESTAMP WITH TIME ZONE;

-- ============================================================================
-- 2. Add password reset columns to customers table
-- ============================================================================
ALTER TABLE customers
ADD COLUMN IF NOT EXISTS force_password_change BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS password_reset_token TEXT,
ADD COLUMN IF NOT EXISTS password_reset_expires_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS password_last_changed TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS failed_login_attempts INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS account_locked_until TIMESTAMP WITH TIME ZONE;

-- ============================================================================
-- 3. Create password_reset_audit table
-- ============================================================================
CREATE TABLE IF NOT EXISTS password_reset_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID REFERENCES employees(id),
  admin_email TEXT NOT NULL,
  target_user_id TEXT NOT NULL,
  target_email TEXT NOT NULL,
  target_type VARCHAR(20) NOT NULL CHECK (target_type IN ('employee', 'customer')),
  ip_address INET,
  user_agent TEXT,
  reset_successful BOOLEAN DEFAULT TRUE,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for fast lookups
CREATE INDEX IF NOT EXISTS idx_password_reset_audit_target
  ON password_reset_audit(target_user_id);

CREATE INDEX IF NOT EXISTS idx_password_reset_audit_admin
  ON password_reset_audit(admin_user_id);

CREATE INDEX IF NOT EXISTS idx_password_reset_audit_created
  ON password_reset_audit(created_at DESC);

-- ============================================================================
-- 4. Add employee status tracking
-- ============================================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'employees'
    AND column_name = 'status'
  ) THEN
    ALTER TABLE employees
    ADD COLUMN status VARCHAR(20) DEFAULT 'active'
      CHECK (status IN ('active', 'inactive', 'terminated', 'on_leave'));

    CREATE INDEX idx_employees_status ON employees(status);
  END IF;
END $$;

ALTER TABLE employees
ADD COLUMN IF NOT EXISTS termination_date DATE,
ADD COLUMN IF NOT EXISTS termination_reason TEXT,
ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS onboarding_completed_at TIMESTAMP WITH TIME ZONE;

-- ============================================================================
-- 5. Create job reassignment log table
-- ============================================================================
CREATE TABLE IF NOT EXISTS job_reassignment_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES bookings(id),
  previous_tech_id UUID REFERENCES employees(id),
  new_tech_id UUID REFERENCES employees(id),
  reason TEXT,
  reassigned_by UUID REFERENCES employees(id),
  reassigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_job_reassignment_booking
  ON job_reassignment_log(booking_id);

CREATE INDEX IF NOT EXISTS idx_job_reassignment_previous_tech
  ON job_reassignment_log(previous_tech_id);

-- ============================================================================
-- 6. Create employee onboarding progress table
-- ============================================================================
CREATE TABLE IF NOT EXISTS employee_onboarding_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID REFERENCES employees(id) UNIQUE NOT NULL,
  password_changed BOOLEAN DEFAULT FALSE,
  email_verified BOOLEAN DEFAULT FALSE,
  phone_verified BOOLEAN DEFAULT FALSE,
  address_confirmed BOOLEAN DEFAULT FALSE,
  emergency_contact_added BOOLEAN DEFAULT FALSE,
  banking_info_added BOOLEAN DEFAULT FALSE,
  profile_picture_uploaded BOOLEAN DEFAULT FALSE,
  completed_at TIMESTAMP WITH TIME ZONE,
  reminder_sent_count INTEGER DEFAULT 0,
  last_reminder_sent TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_onboarding_progress_employee
  ON employee_onboarding_progress(employee_id);

-- ============================================================================
-- 7. RLS Policies - Disabled (using API-level auth instead)
-- ============================================================================

-- Note: This project uses custom session-based authentication at the API layer
-- via verifyEmployeeSession() and employee_permissions table checks.
-- RLS is disabled for these tables as access control is handled in API routes.

-- Disable RLS (access controlled at API layer)
ALTER TABLE password_reset_audit DISABLE ROW LEVEL SECURITY;
ALTER TABLE job_reassignment_log DISABLE ROW LEVEL SECURITY;
ALTER TABLE employee_onboarding_progress DISABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 10. Create function to update onboarding progress timestamp
-- ============================================================================
CREATE OR REPLACE FUNCTION update_onboarding_progress_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();

  -- Check if all required steps are completed
  IF NEW.password_changed
    AND NEW.email_verified
    AND NEW.phone_verified
    AND NEW.address_confirmed
    AND NEW.emergency_contact_added
    AND NEW.banking_info_added
    AND NEW.completed_at IS NULL THEN

    NEW.completed_at = NOW();

    -- Update employee onboarding_completed status
    UPDATE employees
    SET onboarding_completed = TRUE,
        onboarding_completed_at = NOW()
    WHERE id = NEW.employee_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger
DROP TRIGGER IF EXISTS trigger_update_onboarding_progress ON employee_onboarding_progress;
CREATE TRIGGER trigger_update_onboarding_progress
  BEFORE UPDATE ON employee_onboarding_progress
  FOR EACH ROW
  EXECUTE FUNCTION update_onboarding_progress_timestamp();

-- ============================================================================
-- 11. Comments for documentation
-- ============================================================================
COMMENT ON TABLE password_reset_audit IS 'Audit log for all password reset actions performed by admins';
COMMENT ON TABLE job_reassignment_log IS 'Log of all job reassignments when techs are deleted or unavailable';
COMMENT ON TABLE employee_onboarding_progress IS 'Track employee onboarding completion progress';

COMMENT ON COLUMN employees.force_password_change IS 'User must change password on next login';
COMMENT ON COLUMN employees.password_reset_token IS 'Token for password reset verification';
COMMENT ON COLUMN employees.status IS 'Employee status: active, inactive, terminated, on_leave';

-- ============================================================================
-- Migration Complete
-- ============================================================================
