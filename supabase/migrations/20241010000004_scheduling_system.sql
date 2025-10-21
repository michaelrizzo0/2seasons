-- =====================================================
-- Migration: Scheduling System
-- Description: Service scheduling rules, employee schedules,
-- certifications, and time-off
-- =====================================================

-- Service Scheduling Rules
-- Defines constraints for when services can be scheduled
CREATE TABLE IF NOT EXISTS service_scheduling_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_category VARCHAR(50) NOT NULL,

    -- Time constraints
    -- 0=Sunday, 6=Saturday
    allowed_days_of_week INTEGER [] DEFAULT ARRAY[0, 1, 2, 3, 4, 5, 6],
    blocked_dates DATE [], -- Specific dates when service is blocked
    earliest_start_time TIME DEFAULT '07:00:00',
    latest_end_time TIME DEFAULT '18:00:00',

    -- Duration constraints
    min_duration_minutes INTEGER DEFAULT 60,
    max_duration_minutes INTEGER DEFAULT 480,
    default_duration_minutes INTEGER DEFAULT 120,

    -- Buffer times
    prep_time_minutes INTEGER DEFAULT 0, -- Time before service
    cleanup_time_minutes INTEGER DEFAULT 0, -- Time after service
    travel_time_minutes INTEGER DEFAULT 30, -- Default travel time between jobs

    -- Capacity constraints
    requires_certified_tech BOOLEAN DEFAULT false,
    min_techs_required INTEGER DEFAULT 1,
    max_techs_allowed INTEGER DEFAULT 2,

    -- Booking window
    min_advance_notice_hours INTEGER DEFAULT 24, -- Minimum hours in advance
    -- Maximum days in advance (4 weeks default)
    max_booking_days INTEGER DEFAULT 28,

    -- Availability
    active BOOLEAN DEFAULT true,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT unique_service_rule UNIQUE (service_category)
);

-- Employee Work Schedules
-- Regular weekly schedules for employees
CREATE TABLE IF NOT EXISTS employee_schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,

    -- Day of week (0=Sunday, 6=Saturday)
    day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),

    -- Work hours for this day
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,

    -- Break times (optional)
    break_start_time TIME,
    break_end_time TIME,

    -- Availability
    is_available BOOLEAN DEFAULT true,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT valid_work_hours CHECK (end_time > start_time),
    CONSTRAINT valid_break_times CHECK (
        (break_start_time IS null AND break_end_time IS null)
        OR (
            break_start_time IS NOT null
            AND break_end_time IS NOT null
            AND break_end_time > break_start_time
        )
    )
);

-- Employee Service Certifications
-- Tracks which employees are certified for which services
CREATE TABLE IF NOT EXISTS employee_service_certifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,
    service_category VARCHAR(50) NOT NULL,

    -- Certification details
    certified_date DATE DEFAULT current_date,
    expiration_date DATE, -- NULL = no expiration
    certification_number VARCHAR(100),

    -- Status
    is_active BOOLEAN DEFAULT true,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT unique_employee_service UNIQUE (employee_id, service_category)
);

-- Employee Time Off Requests
-- Tracks vacation, sick days, and other time off
CREATE TABLE IF NOT EXISTS employee_time_off (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,

    -- Time off period
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    start_time TIME DEFAULT '00:00:00', -- For partial days
    end_time TIME DEFAULT '23:59:59',

    -- Type of time off
    time_off_type VARCHAR(50) NOT NULL, -- vacation, sick, personal, etc.

    -- Approval
    -- pending, approved, denied, cancelled
    status VARCHAR(20) DEFAULT 'pending',
    approved_by UUID REFERENCES employees (id),
    approved_at TIMESTAMPTZ,

    -- Notes
    reason TEXT,
    notes TEXT,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT valid_time_off_dates CHECK (end_date >= start_date)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_service_scheduling_rules_category
ON service_scheduling_rules (service_category);
CREATE INDEX IF NOT EXISTS idx_employee_schedules_employee
ON employee_schedules (employee_id);
CREATE INDEX IF NOT EXISTS idx_employee_schedules_day
ON employee_schedules (day_of_week);
CREATE INDEX IF NOT EXISTS idx_employee_certifications_employee
ON employee_service_certifications (employee_id);
CREATE INDEX IF NOT EXISTS idx_employee_certifications_service
ON employee_service_certifications (service_category);
CREATE INDEX IF NOT EXISTS idx_employee_time_off_employee
ON employee_time_off (employee_id);
CREATE INDEX IF NOT EXISTS idx_employee_time_off_dates
ON employee_time_off (start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_employee_time_off_status
ON employee_time_off (status);

-- Update triggers
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trigger_service_scheduling_rules_updated_at'
  ) THEN
    CREATE TRIGGER trigger_service_scheduling_rules_updated_at
      BEFORE UPDATE ON service_scheduling_rules
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trigger_employee_schedules_updated_at'
  ) THEN
    CREATE TRIGGER trigger_employee_schedules_updated_at
      BEFORE UPDATE ON employee_schedules
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trigger_employee_certifications_updated_at'
  ) THEN
    CREATE TRIGGER trigger_employee_certifications_updated_at
      BEFORE UPDATE ON employee_service_certifications
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trigger_employee_time_off_updated_at'
  ) THEN
    CREATE TRIGGER trigger_employee_time_off_updated_at
      BEFORE UPDATE ON employee_time_off
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END;
$$;

-- Enable RLS
ALTER TABLE service_scheduling_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_service_certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_time_off ENABLE ROW LEVEL SECURITY;

-- Service role bypass
DROP POLICY IF EXISTS service_role_all ON service_scheduling_rules;
CREATE POLICY service_role_all ON service_scheduling_rules
FOR ALL TO service_role USING (true);

DROP POLICY IF EXISTS service_role_all ON employee_schedules;
CREATE POLICY service_role_all ON employee_schedules
FOR ALL TO service_role USING (true);

DROP POLICY IF EXISTS service_role_all ON employee_service_certifications;
CREATE POLICY service_role_all ON employee_service_certifications
FOR ALL TO service_role USING (true);

DROP POLICY IF EXISTS service_role_all ON employee_time_off;
CREATE POLICY service_role_all ON employee_time_off
FOR ALL TO service_role USING (true);

-- Comments
COMMENT ON TABLE service_scheduling_rules IS
'Defines scheduling constraints and rules for each service type';
COMMENT ON TABLE employee_schedules IS
'Regular weekly work schedules for employees';
COMMENT ON TABLE employee_service_certifications IS
'Tracks which employees are certified for which services';
COMMENT ON TABLE employee_time_off IS
'Employee time off requests and approvals';
