-- =====================================================
-- Migration: Seed Sample Employee Schedules & Certifications
-- Description: Add realistic work schedules and certifications for testing
-- =====================================================

-- Get employee IDs (these should exist from previous seed data)
-- We'll use CTEs to get the IDs dynamically

-- Add work schedules for all technicians
-- Standard schedule: Monday-Friday 8am-5pm with 12-1pm lunch break

WITH tech_ids AS (
  SELECT id, first_name, last_name
  FROM employees
  WHERE position IN ('hvac_tech', 'apprentice')
  AND active = true
  LIMIT 5
)
INSERT INTO employee_schedules (employee_id, day_of_week, start_time, end_time, break_start_time, break_end_time, is_available)
SELECT
  id,
  day_of_week,
  '08:00:00'::TIME,
  '17:00:00'::TIME,
  '12:00:00'::TIME,
  '13:00:00'::TIME,
  true
FROM tech_ids
CROSS JOIN (
  -- Monday through Friday
  SELECT 1 AS day_of_week
  UNION ALL SELECT 2
  UNION ALL SELECT 3
  UNION ALL SELECT 4
  UNION ALL SELECT 5
) AS weekdays
ON CONFLICT DO NOTHING;

-- Add Saturday schedule for some techs (emergency rotation)
WITH tech_ids AS (
  SELECT id
  FROM employees
  WHERE position IN ('hvac_tech')
  AND active = true
  LIMIT 2
)
INSERT INTO employee_schedules (employee_id, day_of_week, start_time, end_time, is_available)
SELECT
  id,
  6, -- Saturday
  '09:00:00'::TIME,
  '15:00:00'::TIME,
  true
FROM tech_ids
ON CONFLICT DO NOTHING;

-- Add service certifications for technicians
-- Get HVAC techs (full certifications)
WITH hvac_techs AS (
  SELECT id
  FROM employees
  WHERE position = 'hvac_tech'
  AND active = true
  LIMIT 5
)
INSERT INTO employee_service_certifications (employee_id, service_category, certified_date, is_active)
SELECT
  id,
  service_category,
  CURRENT_DATE - INTERVAL '2 years',
  true
FROM hvac_techs
CROSS JOIN (
  SELECT 'heating' AS service_category
  UNION ALL SELECT 'cooling'
  UNION ALL SELECT 'mini_split'
  UNION ALL SELECT 'maintenance'
  UNION ALL SELECT 'installation'
  UNION ALL SELECT 'emergency'
) AS services
ON CONFLICT (employee_id, service_category) DO NOTHING;

-- Add limited certifications for apprentices
WITH apprentices AS (
  SELECT id
  FROM employees
  WHERE position = 'apprentice'
  AND active = true
  LIMIT 2
)
INSERT INTO employee_service_certifications (employee_id, service_category, certified_date, is_active)
SELECT
  id,
  service_category,
  CURRENT_DATE - INTERVAL '6 months',
  true
FROM apprentices
CROSS JOIN (
  -- Apprentices can do basic services
  SELECT 'humidifier' AS service_category
  UNION ALL SELECT 'maintenance'
) AS services
ON CONFLICT (employee_id, service_category) DO NOTHING;

-- Add some sample time off requests
WITH tech_ids AS (
  SELECT id
  FROM employees
  WHERE position IN ('hvac_tech', 'apprentice')
  AND active = true
  LIMIT 3
)
INSERT INTO employee_time_off (employee_id, start_date, end_date, time_off_type, status, reason)
SELECT
  id,
  CURRENT_DATE + INTERVAL '14 days',
  CURRENT_DATE + INTERVAL '18 days',
  'vacation',
  'approved',
  'Family vacation'
FROM tech_ids
WHERE id = (SELECT id FROM tech_ids LIMIT 1)
ON CONFLICT DO NOTHING;

-- Add a pending time off request
INSERT INTO employee_time_off (employee_id, start_date, end_date, time_off_type, status, reason)
SELECT
  id,
  CURRENT_DATE + INTERVAL '7 days',
  CURRENT_DATE + INTERVAL '7 days',
  'personal',
  'pending',
  'Personal appointment'
FROM employees
WHERE position = 'hvac_tech'
AND active = true
LIMIT 1
ON CONFLICT DO NOTHING;

-- Summary comment
COMMENT ON TABLE employee_schedules IS 'Sample data added: M-F 8am-5pm with lunch breaks, Saturday emergency rotation';
COMMENT ON TABLE employee_service_certifications IS 'Sample data added: HVAC techs fully certified, apprentices have basic certifications';
COMMENT ON TABLE employee_time_off IS 'Sample data added: vacation and personal time off requests';

-- Display summary
DO $$
DECLARE
  schedule_count INT;
  cert_count INT;
  timeoff_count INT;
BEGIN
  SELECT COUNT(*) INTO schedule_count FROM employee_schedules;
  SELECT COUNT(*) INTO cert_count FROM employee_service_certifications;
  SELECT COUNT(*) INTO timeoff_count FROM employee_time_off;

  RAISE NOTICE '✅ Sample data seeded:';
  RAISE NOTICE '   - % employee schedules', schedule_count;
  RAISE NOTICE '   - % service certifications', cert_count;
  RAISE NOTICE '   - % time off requests', timeoff_count;
END $$;
