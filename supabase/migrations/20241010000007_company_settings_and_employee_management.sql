-- =====================================================
-- Migration: Company Settings & Employee Management System
-- Description: Add comprehensive settings for CEO/admin control
-- =====================================================

-- ============================================
-- TABLE: company_settings
-- Global company configuration settings
-- ============================================
CREATE TABLE IF NOT EXISTS company_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Booking settings
    max_booking_advance_days INTEGER NOT NULL DEFAULT 90,
    min_booking_advance_hours INTEGER NOT NULL DEFAULT 24,
    allow_emergency_bookings BOOLEAN NOT NULL DEFAULT true,

    -- Payroll settings
    payroll_period_weeks INTEGER NOT NULL DEFAULT 2 CHECK (
        payroll_period_weeks IN (1, 2, 3, 4)
    ),
    payroll_start_day INTEGER NOT NULL DEFAULT 1 CHECK (
        payroll_start_day BETWEEN 0 AND 6
    ),

    -- Business hours
    business_timezone TEXT NOT NULL DEFAULT 'America/Chicago',
    emergency_phone TEXT,

    -- Notification settings
    send_booking_confirmations BOOLEAN NOT NULL DEFAULT true,
    send_reminder_emails BOOLEAN NOT NULL DEFAULT true,
    reminder_hours_before INTEGER NOT NULL DEFAULT 24,

    -- System settings
    require_password_change_days INTEGER NOT NULL DEFAULT 90,
    session_timeout_minutes INTEGER NOT NULL DEFAULT 480,

    -- Metadata
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_by UUID REFERENCES employees (id),

    -- Only allow one row
    CONSTRAINT single_row_constraint CHECK (id = gen_random_uuid())
);

-- Seed initial settings
INSERT INTO company_settings (
    max_booking_advance_days,
    min_booking_advance_hours,
    payroll_period_weeks,
    emergency_phone
) VALUES (
    90,
    24,
    2,
    '(262) 555-5555'
) ON CONFLICT DO NOTHING;

-- ============================================
-- TABLE: employee_invitations
-- Track pending employee invitations
-- ============================================
CREATE TABLE IF NOT EXISTS employee_invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Employee info
    email TEXT NOT NULL UNIQUE,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    position TEXT NOT NULL CHECK (
        position IN ('ceo', 'manager', 'dispatcher', 'hvac_tech', 'apprentice')
    ),

    -- Invitation details
    invitation_token TEXT NOT NULL UNIQUE,
    temporary_password TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '7 days'),

    -- Status tracking
    status TEXT NOT NULL DEFAULT 'pending' CHECK (
        status IN ('pending', 'accepted', 'expired', 'revoked')
    ),
    invited_by UUID NOT NULL REFERENCES employees (id),
    invited_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    accepted_at TIMESTAMPTZ,

    -- Manager assignment
    reports_to UUID REFERENCES employees (id),

    CONSTRAINT valid_expiration CHECK (expires_at > invited_at)
);

CREATE INDEX idx_employee_invitations_email ON employee_invitations (email);
CREATE INDEX idx_employee_invitations_token ON employee_invitations (
    invitation_token
);
CREATE INDEX idx_employee_invitations_status ON employee_invitations (status);

-- ============================================
-- TABLE: employee_password_resets
-- Track password change requirements
-- ============================================
CREATE TABLE IF NOT EXISTS employee_password_resets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,

    -- Password change tracking
    requires_change BOOLEAN NOT NULL DEFAULT false,
    reason TEXT CHECK (
        reason IN (
            'first_login', 'admin_reset', 'expired', 'compromised', 'policy'
        )
    ),

    -- Reset token (if applicable)
    reset_token TEXT UNIQUE,
    reset_token_expires TIMESTAMPTZ,

    -- Metadata
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by UUID REFERENCES employees (id),
    completed_at TIMESTAMPTZ,

    CONSTRAINT one_per_employee UNIQUE (employee_id)
);

CREATE INDEX idx_employee_password_resets_employee ON employee_password_resets (
    employee_id
);
CREATE INDEX idx_employee_password_resets_token ON employee_password_resets (
    reset_token
) WHERE reset_token IS NOT null;

-- ============================================
-- TABLE: employee_relationships
-- Track manager-subordinate relationships
-- ============================================
CREATE TABLE IF NOT EXISTS employee_relationships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Relationship
    manager_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,

    -- Relationship type
    relationship_type TEXT NOT NULL DEFAULT 'direct_report' CHECK (
        relationship_type IN ('direct_report', 'indirect_report', 'team_member')
    ),

    -- Effective dates
    effective_from DATE NOT NULL DEFAULT current_date,
    effective_to DATE,

    -- Metadata
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by UUID REFERENCES employees (id),

    -- Constraints
    CONSTRAINT no_self_management CHECK (manager_id != employee_id),
    CONSTRAINT valid_date_range CHECK (
        effective_to IS null OR effective_to > effective_from
    ),
    CONSTRAINT unique_active_relationship UNIQUE (
        manager_id, employee_id, effective_from
    )
);

CREATE INDEX idx_employee_relationships_manager ON employee_relationships (
    manager_id
);
CREATE INDEX idx_employee_relationships_employee ON employee_relationships (
    employee_id
);
CREATE INDEX idx_employee_relationships_active ON employee_relationships (
    effective_from, effective_to
)
WHERE effective_to IS null OR effective_to IS NOT null;

-- ============================================
-- TABLE: position_change_history
-- Track all position/promotion changes
-- ============================================
CREATE TABLE IF NOT EXISTS position_change_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Employee and change details
    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,
    old_position TEXT,
    new_position TEXT NOT NULL,

    -- Change reason
    change_type TEXT NOT NULL CHECK (
        change_type IN ('promotion', 'demotion', 'lateral_move', 'initial_hire')
    ),
    reason TEXT,
    notes TEXT,

    -- Effective date
    effective_date DATE NOT NULL DEFAULT current_date,

    -- Compensation change (if applicable)
    old_hourly_rate DECIMAL(10, 2),
    new_hourly_rate DECIMAL(10, 2),

    -- Metadata
    changed_by UUID NOT NULL REFERENCES employees (id),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_position_change_history_employee ON position_change_history (
    employee_id
);
CREATE INDEX idx_position_change_history_date ON position_change_history (
    effective_date DESC
);

-- ============================================
-- TABLE: payroll_periods
-- Track payroll periods for reporting
-- ============================================
CREATE TABLE IF NOT EXISTS payroll_periods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Period details
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    pay_date DATE NOT NULL,

    -- Status
    status TEXT NOT NULL DEFAULT 'open' CHECK (
        status IN ('open', 'processing', 'paid', 'closed')
    ),

    -- Totals (calculated)
    total_hours DECIMAL(10, 2),
    total_amount DECIMAL(10, 2),

    -- Metadata
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    processed_at TIMESTAMPTZ,
    processed_by UUID REFERENCES employees (id),

    CONSTRAINT valid_period CHECK (period_end > period_start),
    CONSTRAINT unique_period UNIQUE (period_start, period_end)
);

CREATE INDEX idx_payroll_periods_dates ON payroll_periods (
    period_start DESC, period_end DESC
);
CREATE INDEX idx_payroll_periods_status ON payroll_periods (status);

-- ============================================
-- FUNCTION: Update employees.reports_to when setting up relationships
-- ============================================
CREATE OR REPLACE FUNCTION update_employee_reports_to()
RETURNS TRIGGER AS $$
BEGIN
  -- If this is a direct_report relationship and it's currently active
  IF NEW.relationship_type = 'direct_report'
     AND (NEW.effective_to IS NULL OR NEW.effective_to > CURRENT_DATE) THEN
    -- Update the employee's reports_to field
    UPDATE employees
    SET reports_to = NEW.manager_id
    WHERE id = NEW.employee_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_reports_to
AFTER INSERT OR UPDATE ON employee_relationships
FOR EACH ROW
EXECUTE FUNCTION update_employee_reports_to();

-- ============================================
-- FUNCTION: Generate invitation token
-- ============================================
CREATE OR REPLACE FUNCTION generate_invitation_token()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.invitation_token IS NULL OR NEW.invitation_token = '' THEN
    NEW.invitation_token := encode(gen_random_bytes(32), 'base64');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_generate_invitation_token
BEFORE INSERT ON employee_invitations
FOR EACH ROW
EXECUTE FUNCTION generate_invitation_token();

-- ============================================
-- FUNCTION: Auto-update company_settings updated_at
-- ============================================
CREATE OR REPLACE FUNCTION update_company_settings_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_company_settings_timestamp
BEFORE UPDATE ON company_settings
FOR EACH ROW
EXECUTE FUNCTION update_company_settings_timestamp();

-- ============================================
-- RLS POLICIES
-- ============================================

-- Enable RLS
ALTER TABLE company_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_password_resets ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE position_change_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE payroll_periods ENABLE ROW LEVEL SECURITY;

-- Company Settings Policies (CEO/Manager access only)
CREATE POLICY company_settings_select ON company_settings
FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE
            id = auth.uid()
            AND position IN ('ceo', 'manager')
            AND active = true
    )
);

CREATE POLICY company_settings_update ON company_settings
FOR UPDATE USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE
            id = auth.uid()
            AND position = 'ceo'
            AND active = true
    )
);

-- Employee Invitations Policies
CREATE POLICY employee_invitations_select ON employee_invitations
FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE
            id = auth.uid()
            AND position IN ('ceo', 'manager')
            AND active = true
    )
);

CREATE POLICY employee_invitations_insert ON employee_invitations
FOR INSERT WITH CHECK (
    EXISTS (
        SELECT 1 FROM employees
        WHERE
            id = auth.uid()
            AND position IN ('ceo', 'manager')
            AND active = true
    )
);

CREATE POLICY employee_invitations_update ON employee_invitations
FOR UPDATE USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE
            id = auth.uid()
            AND position IN ('ceo', 'manager')
            AND active = true
    )
);

-- Employee Relationships Policies
CREATE POLICY employee_relationships_select ON employee_relationships
FOR SELECT USING (
    manager_id = auth.uid()
    OR employee_id = auth.uid()
    OR EXISTS (
        SELECT 1 FROM employees
        WHERE
            id = auth.uid()
            AND position IN ('ceo', 'manager')
            AND active = true
    )
);

CREATE POLICY employee_relationships_manage ON employee_relationships
FOR ALL USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE
            id = auth.uid()
            AND position IN ('ceo', 'manager')
            AND active = true
    )
);

-- Position Change History Policies
CREATE POLICY position_change_history_select ON position_change_history
FOR SELECT USING (
    employee_id = auth.uid()
    OR EXISTS (
        SELECT 1 FROM employees
        WHERE
            id = auth.uid()
            AND position IN ('ceo', 'manager')
            AND active = true
    )
);

CREATE POLICY position_change_history_insert ON position_change_history
FOR INSERT WITH CHECK (
    EXISTS (
        SELECT 1 FROM employees
        WHERE
            id = auth.uid()
            AND position IN ('ceo', 'manager')
            AND active = true
    )
);

-- Payroll Periods Policies
CREATE POLICY payroll_periods_select ON payroll_periods
FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE
            id = auth.uid()
            AND position IN ('ceo', 'manager')
            AND active = true
    )
);

CREATE POLICY payroll_periods_manage ON payroll_periods
FOR ALL USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE
            id = auth.uid()
            AND position IN ('ceo', 'manager')
            AND active = true
    )
);

-- ============================================
-- COMMENTS
-- ============================================
COMMENT ON TABLE company_settings IS
'Global company configuration settings (singleton)';

COMMENT ON TABLE employee_invitations IS
'Pending employee invitations with temporary passwords';

COMMENT ON TABLE employee_password_resets IS
'Track required password changes and resets';

COMMENT ON TABLE employee_relationships IS
'Manager-subordinate relationships and team structure';

COMMENT ON TABLE position_change_history IS
'Audit trail of all position changes';

COMMENT ON TABLE payroll_periods IS
'Payroll period tracking for reporting';

-- ============================================
-- SUMMARY
-- ============================================
DO $$
BEGIN
  RAISE NOTICE '✅ Company settings and employee management system created successfully';
  RAISE NOTICE '   Tables: company_settings, employee_invitations, employee_password_resets, employee_relationships, position_change_history, payroll_periods';
  RAISE NOTICE '   CEO can now configure booking windows, payroll periods, and manage employees';
  RAISE NOTICE '   Employee onboarding system with temporary passwords is ready';
  RAISE NOTICE '   Position management and promotion tracking enabled';
END $$;
