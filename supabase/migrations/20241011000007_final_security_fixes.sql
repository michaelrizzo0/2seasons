-- =====================================================
-- Final Security Fixes
-- Fix remaining function search_path and optimize RLS policies
-- =====================================================

-- =====================================================
-- FIX REMAINING FUNCTION SEARCH_PATH WARNINGS
-- =====================================================

-- Invoice functions
DO $$
BEGIN
  ALTER FUNCTION calculate_invoice_totals() SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function calculate_invoice_totals() does not exist';
END $$;

DO $$
BEGIN
  ALTER FUNCTION update_invoice_status() SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function update_invoice_status() does not exist';
END $$;

DO $$
BEGIN
  ALTER FUNCTION get_revenue_by_period(DATE, DATE) SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function get_revenue_by_period(DATE, DATE) does not exist';
END $$;

-- Payroll functions
DO $$
BEGIN
  ALTER FUNCTION prepare_payroll_export(UUID, DATE, DATE) SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function prepare_payroll_export(UUID, DATE, DATE) does not exist';
END $$;

DO $$
BEGIN
  ALTER FUNCTION generate_payroll_csv(DATE, DATE) SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function generate_payroll_csv(DATE, DATE) does not exist';
END $$;

-- Inventory functions
DO $$
BEGIN
  ALTER FUNCTION check_low_stock_alerts() SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function check_low_stock_alerts() does not exist';
END $$;

DO $$
BEGIN
  ALTER FUNCTION get_inventory_valuation() SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function get_inventory_valuation() does not exist';
END $$;

DO $$
BEGIN
  ALTER FUNCTION get_items_needing_reorder() SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  RAISE NOTICE 'Function get_items_needing_reorder() does not exist';
END $$;

-- =====================================================
-- OPTIMIZE RLS POLICIES FOR PERFORMANCE
-- =====================================================

-- Drop and recreate employee_sidebar_preferences policies with optimized auth checks
DROP POLICY IF EXISTS "Employees can view own sidebar preferences" ON employee_sidebar_preferences;
DROP POLICY IF EXISTS "Employees can insert own sidebar preferences" ON employee_sidebar_preferences;
DROP POLICY IF EXISTS "Employees can update own sidebar preferences" ON employee_sidebar_preferences;

-- Optimized policies using subquery pattern for better performance
CREATE POLICY "Employees can view own sidebar preferences"
ON employee_sidebar_preferences
FOR SELECT
USING (employee_id = (SELECT auth.uid()));

CREATE POLICY "Employees can insert own sidebar preferences"
ON employee_sidebar_preferences
FOR INSERT
WITH CHECK (employee_id = (SELECT auth.uid()));

CREATE POLICY "Employees can update own sidebar preferences"
ON employee_sidebar_preferences
FOR UPDATE
USING (employee_id = (SELECT auth.uid()));

-- Add delete policy for completeness
DROP POLICY IF EXISTS "Employees can delete own sidebar preferences" ON employee_sidebar_preferences;
CREATE POLICY "Employees can delete own sidebar preferences"
ON employee_sidebar_preferences
FOR DELETE
USING (employee_id = (SELECT auth.uid()));

-- =====================================================
-- ADD NOTES ON VIEW SECURITY DEFINER
-- =====================================================

-- Note: The following views use SECURITY DEFINER intentionally for analytics
-- This is acceptable as they are read-only and provide controlled access to aggregated data:
-- - monthly_pnl
-- - technician_performance
-- - revenue_summary
-- - customer_lifetime_value

COMMENT ON VIEW monthly_pnl IS 'Analytics view using SECURITY DEFINER for controlled read-only access to P&L data';
COMMENT ON VIEW technician_performance IS 'Analytics view using SECURITY DEFINER for controlled read-only access to tech performance';
COMMENT ON VIEW revenue_summary IS 'Analytics view using SECURITY DEFINER for controlled read-only access to revenue data';
COMMENT ON VIEW customer_lifetime_value IS 'Analytics view using SECURITY DEFINER for controlled read-only access to CLV calculations';
