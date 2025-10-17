-- Create table for employee sidebar customization preferences
CREATE TABLE IF NOT EXISTS employee_sidebar_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  navigation_order JSONB NOT NULL DEFAULT '[]'::jsonb,
  hidden_items TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(employee_id)
);

-- Add RLS policies
ALTER TABLE employee_sidebar_preferences ENABLE ROW LEVEL SECURITY;

-- Policy: Employees can view their own preferences
CREATE POLICY "Employees can view own sidebar preferences"
  ON employee_sidebar_preferences
  FOR SELECT
  USING (employee_id = auth.uid());

-- Policy: Employees can insert their own preferences
CREATE POLICY "Employees can insert own sidebar preferences"
  ON employee_sidebar_preferences
  FOR INSERT
  WITH CHECK (employee_id = auth.uid());

-- Policy: Employees can update their own preferences
CREATE POLICY "Employees can update own sidebar preferences"
  ON employee_sidebar_preferences
  FOR UPDATE
  USING (employee_id = auth.uid());

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_sidebar_prefs_employee
  ON employee_sidebar_preferences(employee_id);

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_sidebar_preferences_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER sidebar_preferences_updated_at
  BEFORE UPDATE ON employee_sidebar_preferences
  FOR EACH ROW
  EXECUTE FUNCTION update_sidebar_preferences_updated_at();
