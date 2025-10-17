-- Migration: Add employee_email_change_otps table for 2FA email verification
-- Created: 2025-10-10

-- Create employee_email_change_otps table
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

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_employee_email_otps_employee_id ON employee_email_change_otps(employee_id);
CREATE INDEX IF NOT EXISTS idx_employee_email_otps_expires_at ON employee_email_change_otps(expires_at);

-- Add RLS policies
ALTER TABLE employee_email_change_otps ENABLE ROW LEVEL SECURITY;

-- Employees can only view their own OTP records
CREATE POLICY "Employees can view own OTP records"
  ON employee_email_change_otps
  FOR SELECT
  USING (employee_id = auth.uid());

-- Add updated_at trigger
CREATE TRIGGER update_employee_email_change_otps_updated_at
  BEFORE UPDATE ON employee_email_change_otps
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add comment
COMMENT ON TABLE employee_email_change_otps IS 'Stores OTP codes for employee email change verification (2FA)';
