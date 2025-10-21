-- =====================================================
-- Migration: Seed Scheduling Rules
-- Description: Insert default scheduling rules for all service types
-- =====================================================

-- Insert default scheduling rules for all service categories
INSERT INTO service_scheduling_rules (
    service_category,
    allowed_days_of_week,
    earliest_start_time,
    latest_end_time,
    min_duration_minutes,
    max_duration_minutes,
    default_duration_minutes,
    prep_time_minutes,
    cleanup_time_minutes,
    travel_time_minutes,
    requires_certified_tech,
    min_techs_required,
    max_techs_allowed,
    min_advance_notice_hours,
    max_booking_days,
    active
) VALUES
-- Heating repairs/service
(
    'heating',
    ARRAY[0, 1, 2, 3, 4, 5, 6], -- All days
    '07:00:00',
    '18:00:00',
    60,
    480,
    120,
    15,
    15,
    30,
    true, -- Requires certified tech
    1,
    2,
    4, -- 4 hours advance notice
    28,
    true
),
-- Cooling repairs/service
(
    'cooling',
    ARRAY[0, 1, 2, 3, 4, 5, 6], -- All days
    '07:00:00',
    '18:00:00',
    60,
    480,
    120,
    15,
    15,
    30,
    true, -- Requires certified tech
    1,
    2,
    4, -- 4 hours advance notice
    28,
    true
),
-- Mini-split systems
(
    'mini_split',
    ARRAY[1, 2, 3, 4, 5], -- Weekdays only
    '08:00:00',
    '17:00:00',
    120,
    480,
    180,
    30,
    30,
    30,
    true, -- Requires certified tech
    1,
    2,
    24, -- 1 day advance notice
    28,
    true
),
-- Humidifier service
(
    'humidifier',
    ARRAY[1, 2, 3, 4, 5], -- Weekdays only
    '08:00:00',
    '17:00:00',
    60,
    240,
    90,
    10,
    10,
    30,
    false, -- Can be done by apprentice
    1,
    1,
    24, -- 1 day advance notice
    28,
    true
),
-- Maintenance (only on Fridays per requirements)
(
    'maintenance',
    ARRAY[5], -- Fridays only
    '08:00:00',
    '16:00:00',
    90,
    240,
    120,
    15,
    15,
    30,
    true, -- Requires certified tech
    1,
    1,
    48, -- 2 days advance notice
    28,
    true
),
-- Installation (major project)
(
    'installation',
    ARRAY[1, 2, 3, 4, 5], -- Weekdays only
    '07:00:00',
    '17:00:00',
    240,
    960, -- Up to 16 hours (2 days)
    480, -- Default 8 hours
    60,
    60,
    45,
    true, -- Requires certified tech
    2, -- Minimum 2 techs
    3,
    72, -- 3 days advance notice
    28,
    true
),
-- Emergency service
(
    'emergency',
    ARRAY[0, 1, 2, 3, 4, 5, 6], -- All days
    '00:00:00', -- 24/7
    '23:59:59',
    60,
    480,
    120,
    0, -- No prep time for emergency
    15,
    15,
    true, -- Requires certified tech
    1,
    2,
    0, -- No advance notice required
    7, -- Can only book emergency within 1 week
    true
),
-- Other services
(
    'other',
    ARRAY[1, 2, 3, 4, 5], -- Weekdays only
    '08:00:00',
    '17:00:00',
    60,
    480,
    120,
    15,
    15,
    30,
    false,
    1,
    2,
    24, -- 1 day advance notice
    28,
    true
)
ON CONFLICT (service_category) DO UPDATE SET
    allowed_days_of_week = excluded.allowed_days_of_week,
    earliest_start_time = excluded.earliest_start_time,
    latest_end_time = excluded.latest_end_time,
    min_duration_minutes = excluded.min_duration_minutes,
    max_duration_minutes = excluded.max_duration_minutes,
    default_duration_minutes = excluded.default_duration_minutes,
    prep_time_minutes = excluded.prep_time_minutes,
    cleanup_time_minutes = excluded.cleanup_time_minutes,
    travel_time_minutes = excluded.travel_time_minutes,
    requires_certified_tech = excluded.requires_certified_tech,
    min_techs_required = excluded.min_techs_required,
    max_techs_allowed = excluded.max_techs_allowed,
    min_advance_notice_hours = excluded.min_advance_notice_hours,
    max_booking_days = excluded.max_booking_days,
    updated_at = NOW();

COMMENT ON TABLE service_scheduling_rules IS
'Updated scheduling rules: maintenance Fridays;
installs require two technicians';
