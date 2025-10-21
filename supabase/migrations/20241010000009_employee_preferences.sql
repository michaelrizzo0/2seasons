-- =====================================================
-- Migration: Employee Preferences
-- Description: Store per-employee calendar color preferences
-- =====================================================

CREATE TABLE IF NOT EXISTS employee_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,

    -- Color preferences for services
    service_colors JSONB DEFAULT '{}'::JSONB,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT unique_employee_preferences UNIQUE (employee_id)
);

CREATE INDEX IF NOT EXISTS idx_employee_preferences_employee
ON employee_preferences (employee_id);

-- Update trigger
DROP TRIGGER IF EXISTS trigger_employee_preferences_updated_at
ON employee_preferences;
CREATE TRIGGER trigger_employee_preferences_updated_at
BEFORE UPDATE ON employee_preferences
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE employee_preferences ENABLE ROW LEVEL SECURITY;

-- Service role bypass
DROP POLICY IF EXISTS service_role_all ON employee_preferences;
CREATE POLICY service_role_all ON employee_preferences
FOR ALL TO service_role USING (true);

COMMENT ON TABLE employee_preferences IS
'Per-employee calendar preferences including service color assignments';
