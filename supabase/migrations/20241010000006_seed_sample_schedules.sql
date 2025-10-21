-- =====================================================
-- Migration: Seed Sample Employee Schedules & Certifications
-- Description: Add realistic work schedules and certifications for testing
-- =====================================================

-- -----------------------------------------------------
-- Weekday schedules (Monday–Friday)
-- -----------------------------------------------------
WITH base_techs AS (
    SELECT e.id AS employee_id
    FROM employees AS e
    WHERE
        e.position IN ('hvac_tech', 'apprentice')
        AND e.active = true
    ORDER BY
        e.id
    LIMIT 5
),

weekday_template AS (
    SELECT
        1 AS day_of_week,
        time '08:00:00' AS start_time,
        time '17:00:00' AS end_time,
        time '12:00:00' AS break_start_time,
        time '13:00:00' AS break_end_time
    UNION ALL
    SELECT
        2 AS day_of_week,
        time '08:00:00' AS start_time,
        time '17:00:00' AS end_time,
        time '12:00:00' AS break_start_time,
        time '13:00:00' AS break_end_time
    UNION ALL
    SELECT
        3 AS day_of_week,
        time '08:00:00' AS start_time,
        time '17:00:00' AS end_time,
        time '12:00:00' AS break_start_time,
        time '13:00:00' AS break_end_time
    UNION ALL
    SELECT
        4 AS day_of_week,
        time '08:00:00' AS start_time,
        time '17:00:00' AS end_time,
        time '12:00:00' AS break_start_time,
        time '13:00:00' AS break_end_time
    UNION ALL
    SELECT
        5 AS day_of_week,
        time '08:00:00' AS start_time,
        time '17:00:00' AS end_time,
        time '12:00:00' AS break_start_time,
        time '13:00:00' AS break_end_time
)

INSERT INTO employee_schedules (
    employee_id,
    day_of_week,
    start_time,
    end_time,
    break_start_time,
    break_end_time,
    is_available
)
SELECT
    bt.employee_id,
    wt.day_of_week,
    wt.start_time,
    wt.end_time,
    wt.break_start_time,
    wt.break_end_time,
    true AS is_available
FROM base_techs AS bt
CROSS JOIN weekday_template AS wt
ON CONFLICT DO NOTHING;

-- -----------------------------------------------------
-- Saturday emergency rotation
-- -----------------------------------------------------
WITH saturday_techs AS (
    SELECT e.id AS employee_id
    FROM employees AS e
    WHERE
        e.position = 'hvac_tech'
        AND e.active = true
    ORDER BY
        e.id
    LIMIT 2
)

INSERT INTO employee_schedules (
    employee_id,
    day_of_week,
    start_time,
    end_time,
    is_available
)
SELECT
    st.employee_id,
    6 AS day_of_week,
    time '09:00:00' AS start_time,
    time '15:00:00' AS end_time,
    true AS is_available
FROM saturday_techs AS st
ON CONFLICT DO NOTHING;

-- -----------------------------------------------------
-- Certifications for HVAC technicians
-- -----------------------------------------------------
WITH hvac_techs AS (
    SELECT e.id AS employee_id
    FROM employees AS e
    WHERE
        e.position = 'hvac_tech'
        AND e.active = true
    ORDER BY
        e.id
    LIMIT 5
),

hvac_services AS (
    SELECT 'heating' AS service_category
    UNION ALL
    SELECT 'cooling'
    UNION ALL
    SELECT 'mini_split'
    UNION ALL
    SELECT 'maintenance'
    UNION ALL
    SELECT 'installation'
    UNION ALL
    SELECT 'emergency'
)

INSERT INTO employee_service_certifications (
    employee_id,
    service_category,
    certified_date,
    is_active
)
SELECT
    ht.employee_id,
    hs.service_category,
    current_date - interval '2 years' AS certified_date,
    true AS is_active
FROM hvac_techs AS ht
CROSS JOIN hvac_services AS hs
ON CONFLICT (employee_id, service_category) DO NOTHING;

-- -----------------------------------------------------
-- Certifications for apprentices
-- -----------------------------------------------------
WITH apprentice_techs AS (
    SELECT e.id AS employee_id
    FROM employees AS e
    WHERE
        e.position = 'apprentice'
        AND e.active = true
    ORDER BY
        e.id
    LIMIT 2
),

apprentice_services AS (
    SELECT 'humidifier' AS service_category
    UNION ALL
    SELECT 'maintenance'
)

INSERT INTO employee_service_certifications (
    employee_id,
    service_category,
    certified_date,
    is_active
)
SELECT
    aptech.employee_id,
    aps.service_category,
    current_date - interval '6 months' AS certified_date,
    true AS is_active
FROM apprentice_techs AS aptech
CROSS JOIN apprentice_services AS aps
ON CONFLICT (employee_id, service_category) DO NOTHING;

-- -----------------------------------------------------
-- Vacation time-off request
-- -----------------------------------------------------
WITH timeoff_candidates AS (
    SELECT e.id AS employee_id
    FROM employees AS e
    WHERE
        e.position IN ('hvac_tech', 'apprentice')
        AND e.active = true
    ORDER BY
        e.id
    LIMIT 3
),

selected_vacation AS (
    SELECT tc.employee_id
    FROM timeoff_candidates AS tc
    ORDER BY
        tc.employee_id
    LIMIT 1
)

INSERT INTO employee_time_off (
    employee_id,
    start_date,
    end_date,
    time_off_type,
    status,
    reason
)
SELECT
    sv.employee_id,
    current_date + interval '14 days' AS start_date,
    current_date + interval '18 days' AS end_date,
    'vacation' AS time_off_type,
    'approved' AS status,
    'Family vacation' AS reason
FROM selected_vacation AS sv
ON CONFLICT DO NOTHING;

-- -----------------------------------------------------
-- Pending personal time-off request
-- -----------------------------------------------------
WITH personal_candidate AS (
    SELECT e.id AS employee_id
    FROM employees AS e
    WHERE
        e.position = 'hvac_tech'
        AND e.active = true
    ORDER BY
        e.id
    LIMIT 1
)

INSERT INTO employee_time_off (
    employee_id,
    start_date,
    end_date,
    time_off_type,
    status,
    reason
)
SELECT
    pc.employee_id,
    current_date + interval '7 days' AS start_date,
    current_date + interval '7 days' AS end_date,
    'personal' AS time_off_type,
    'pending' AS status,
    'Personal appointment' AS reason
FROM personal_candidate AS pc
ON CONFLICT DO NOTHING;

-- -----------------------------------------------------
-- Summary comments
-- -----------------------------------------------------
COMMENT ON TABLE employee_schedules IS
'Sample data: weekday shifts with lunch breaks; Saturday rotation.';

COMMENT ON TABLE employee_service_certifications IS
'Sample data: HVAC technicians fully certified; apprentices basic.';

COMMENT ON TABLE employee_time_off IS
'Sample data: vacation and personal time-off requests.';

-- -----------------------------------------------------
-- Display summary of seeded rows
-- -----------------------------------------------------
DO $$
DECLARE
    schedule_count INTEGER;
    certification_count INTEGER;
    timeoff_count INTEGER;
BEGIN
    SELECT
        count(*)
    INTO schedule_count
    FROM employee_schedules;

    SELECT
        count(*)
    INTO certification_count
    FROM employee_service_certifications;

    SELECT
        count(*)
    INTO timeoff_count
    FROM employee_time_off;

    RAISE NOTICE
        'Seed data counts -> schedules: %, certs: %, time off: %',
        schedule_count,
        certification_count,
        timeoff_count;
END $$;
