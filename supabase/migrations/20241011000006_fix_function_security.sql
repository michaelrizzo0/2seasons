-- =====================================================
-- Fix Function Search Path Security Warnings
-- Sets explicit search_path for all database functions
-- =====================================================

-- Set search_path for functions to prevent security issues
-- Using individual ALTER statements with error handling

-- Core trigger functions
DO $$
BEGIN
  ALTER FUNCTION update_updated_at_column() SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function update_updated_at_column() does not exist';
END $$;

DO $$
BEGIN
  ALTER FUNCTION generate_job_number() SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function generate_job_number() does not exist';
END $$;

DO $$
BEGIN
  ALTER FUNCTION set_job_number() SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function set_job_number() does not exist';
END $$;

DO $$
BEGIN
  ALTER FUNCTION update_pto_balance() SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function update_pto_balance() does not exist';
END $$;

DO $$
BEGIN
  ALTER FUNCTION update_sidebar_preferences_updated_at() SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function update_sidebar_preferences_updated_at() does not exist';
END $$;

DO $$
BEGIN
  ALTER FUNCTION update_customer_portal_updated_at() SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function update_customer_portal_updated_at() does not exist';
END $$;

DO $$
BEGIN
  ALTER FUNCTION create_customer_portal_preferences() SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function create_customer_portal_preferences() does not exist';
END $$;

DO $$
BEGIN
  ALTER FUNCTION process_workflow_enrollments() SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function process_workflow_enrollments() does not exist';
END $$;

-- Functions with parameters
DO $$
BEGIN
  ALTER FUNCTION calculate_hours_worked(UUID, DATE, DATE) SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function calculate_hours_worked(UUID, DATE, DATE) does not exist';
END $$;

DO $$
BEGIN
  ALTER FUNCTION get_upcoming_maintenance(UUID, INTEGER) SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function get_upcoming_maintenance(UUID, INTEGER) does not exist';
END $$;

DO $$
BEGIN
  ALTER FUNCTION get_customer_dashboard_stats(UUID) SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function get_customer_dashboard_stats(UUID) does not exist';
END $$;

DO $$
BEGIN
  ALTER FUNCTION generate_referral_code(UUID) SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function generate_referral_code(UUID) does not exist';
END $$;

DO $$
BEGIN
  ALTER FUNCTION calculate_customer_ltv(UUID) SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function calculate_customer_ltv(UUID) does not exist';
END $$;

DO $$
BEGIN
  ALTER FUNCTION get_revenue_by_period(DATE, DATE) SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function get_revenue_by_period(DATE, DATE) does not exist';
END $$;

DO $$
BEGIN
  ALTER FUNCTION generate_payroll_csv(DATE, DATE) SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function generate_payroll_csv(DATE, DATE) does not exist';
END $$;

DO $$
BEGIN
  ALTER FUNCTION calculate_daily_metrics(DATE) SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function calculate_daily_metrics(DATE) does not exist';
END $$;

DO $$
BEGIN
  ALTER FUNCTION generate_invoice_number() SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function generate_invoice_number() does not exist';
END $$;

DO $$
BEGIN
  ALTER FUNCTION set_invoice_number() SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function set_invoice_number() does not exist';
END $$;

DO $$
BEGIN
  ALTER FUNCTION generate_po_number() SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function generate_po_number() does not exist';
END $$;

DO $$
BEGIN
  ALTER FUNCTION generate_transfer_number() SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function generate_transfer_number() does not exist';
END $$;

COMMENT ON SCHEMA public IS 'All functions now have explicit search_path set for security';
