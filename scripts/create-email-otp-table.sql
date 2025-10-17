-- Create employee_email_change_otps table for 2FA email verification
-- Run this manually in Supabase SQL Editor if migrations fail

-- Create table
CREATE TABLE IF NOT EXISTS employee_email_change_otps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  new_email TEXT NOT NULL,
  otp_code TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_employee_email_otps_employee_id ON employee_email_change_otps(employee_id);
CREATE INDEX IF NOT EXISTS idx_employee_email_otps_expires_at ON employee_email_change_otps(expires_at);

-- Enable RLS
ALTER TABLE employee_email_change_otps ENABLE ROW LEVEL SECURITY;

-- Add RLS policy
DROP POLICY IF EXISTS "Employees can view own OTP records" ON employee_email_change_otps;
CREATE POLICY "Employees can view own OTP records"
  ON employee_email_change_otps
  FOR SELECT
  USING (employee_id = auth.uid());

-- Add updated_at trigger (if function exists)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_updated_at_column') THEN
    DROP TRIGGER IF EXISTS update_employee_email_change_otps_updated_at ON employee_email_change_otps;
    CREATE TRIGGER update_employee_email_change_otps_updated_at
      BEFORE UPDATE ON employee_email_change_otps
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;

-- Add comment
COMMENT ON TABLE employee_email_change_otps IS 'Stores OTP codes for employee email change verification (2FA)';
