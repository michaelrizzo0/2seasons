-- =====================================================
-- Security Hardening Migration
-- Enable RLS on all public tables and fix security warnings
-- =====================================================

-- =====================================================
-- ENABLE RLS ON ANALYTICS TABLES
-- =====================================================

ALTER TABLE analytics_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_demand_patterns ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_cohorts ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_kpis ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_service_area_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_technician_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_campaign_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_equipment_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_customer_ltv ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_forecasts ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_forecast_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_daily_metrics ENABLE ROW LEVEL SECURITY;

-- Service role bypass policies for analytics
DROP POLICY IF EXISTS service_role_all ON analytics_cache;
CREATE POLICY service_role_all ON analytics_cache FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON analytics_demand_patterns;
CREATE POLICY service_role_all ON analytics_demand_patterns FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON analytics_cohorts;
CREATE POLICY service_role_all ON analytics_cohorts FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON analytics_kpis;
CREATE POLICY service_role_all ON analytics_kpis FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON analytics_service_area_metrics;
CREATE POLICY service_role_all ON analytics_service_area_metrics FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON analytics_technician_performance;
CREATE POLICY service_role_all ON analytics_technician_performance FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON analytics_campaign_performance;
CREATE POLICY service_role_all ON analytics_campaign_performance FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON analytics_equipment_predictions;
CREATE POLICY service_role_all ON analytics_equipment_predictions FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON analytics_customer_ltv;
CREATE POLICY service_role_all ON analytics_customer_ltv FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON analytics_forecasts;
CREATE POLICY service_role_all ON analytics_forecasts FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON analytics_forecast_models;
CREATE POLICY service_role_all ON analytics_forecast_models FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON analytics_daily_metrics;
CREATE POLICY service_role_all ON analytics_daily_metrics FOR ALL TO service_role USING (
    true
);

-- =====================================================
-- ENABLE RLS ON MARKETING TABLES
-- =====================================================

ALTER TABLE marketing_calendar ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_ab_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_review_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_lead_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_offer_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_customer_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_segment_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_segments ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_workflow_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_workflow_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_campaign_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_sms_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_email_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_campaigns ENABLE ROW LEVEL SECURITY;

-- Service role bypass policies for marketing
DROP POLICY IF EXISTS service_role_all ON marketing_calendar;
CREATE POLICY service_role_all ON marketing_calendar FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON marketing_ab_tests;
CREATE POLICY service_role_all ON marketing_ab_tests FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON marketing_review_requests;
CREATE POLICY service_role_all ON marketing_review_requests FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON marketing_referrals;
CREATE POLICY service_role_all ON marketing_referrals FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON marketing_lead_activities;
CREATE POLICY service_role_all ON marketing_lead_activities FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON marketing_leads;
CREATE POLICY service_role_all ON marketing_leads FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON marketing_offer_redemptions;
CREATE POLICY service_role_all ON marketing_offer_redemptions FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON marketing_offers;
CREATE POLICY service_role_all ON marketing_offers FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON marketing_customer_tags;
CREATE POLICY service_role_all ON marketing_customer_tags FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON marketing_segment_members;
CREATE POLICY service_role_all ON marketing_segment_members FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON marketing_segments;
CREATE POLICY service_role_all ON marketing_segments FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON marketing_workflow_enrollments;
CREATE POLICY service_role_all ON marketing_workflow_enrollments FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON marketing_workflow_steps;
CREATE POLICY service_role_all ON marketing_workflow_steps FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON marketing_workflows;
CREATE POLICY service_role_all ON marketing_workflows FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON marketing_campaign_messages;
CREATE POLICY service_role_all ON marketing_campaign_messages FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON marketing_sms_templates;
CREATE POLICY service_role_all ON marketing_sms_templates FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON marketing_email_templates;
CREATE POLICY service_role_all ON marketing_email_templates FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON marketing_campaigns;
CREATE POLICY service_role_all ON marketing_campaigns FOR ALL TO service_role USING (
    true
);

-- =====================================================
-- ENABLE RLS ON INVENTORY TABLES
-- =====================================================

ALTER TABLE inventory_transfer_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_cycle_count_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_cycle_counts ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_serial_numbers ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_stock ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;

-- Service role bypass policies for inventory
DROP POLICY IF EXISTS service_role_all ON inventory_transfer_items;
CREATE POLICY service_role_all ON inventory_transfer_items FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON inventory_transfers;
CREATE POLICY service_role_all ON inventory_transfers FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON inventory_cycle_count_lines;
CREATE POLICY service_role_all ON inventory_cycle_count_lines FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON inventory_cycle_counts;
CREATE POLICY service_role_all ON inventory_cycle_counts FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON inventory_alerts;
CREATE POLICY service_role_all ON inventory_alerts FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON inventory_transactions;
CREATE POLICY service_role_all ON inventory_transactions FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON purchase_order_items;
CREATE POLICY service_role_all ON purchase_order_items FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON purchase_orders;
CREATE POLICY service_role_all ON purchase_orders FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON inventory_serial_numbers;
CREATE POLICY service_role_all ON inventory_serial_numbers FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON inventory_locations;
CREATE POLICY service_role_all ON inventory_locations FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON inventory_stock;
CREATE POLICY service_role_all ON inventory_stock FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON inventory_items;
CREATE POLICY service_role_all ON inventory_items FOR ALL TO service_role USING (
    true
);

-- =====================================================
-- ENABLE RLS ON CUSTOMER PORTAL TABLES
-- =====================================================

ALTER TABLE customer_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_maintenance_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_portal_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_service_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_service_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_portal_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_portal_users ENABLE ROW LEVEL SECURITY;

-- Service role bypass policies for customer portal
DROP POLICY IF EXISTS service_role_all ON customer_reviews;
CREATE POLICY service_role_all ON customer_reviews FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON customer_maintenance_schedules;
CREATE POLICY service_role_all ON customer_maintenance_schedules FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON customer_portal_preferences;
CREATE POLICY service_role_all ON customer_portal_preferences FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON customer_payment_methods;
CREATE POLICY service_role_all ON customer_payment_methods FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON customer_notifications;
CREATE POLICY service_role_all ON customer_notifications FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON customer_documents;
CREATE POLICY service_role_all ON customer_documents FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON customer_service_messages;
CREATE POLICY service_role_all ON customer_service_messages FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON customer_service_requests;
CREATE POLICY service_role_all ON customer_service_requests FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON customer_portal_sessions;
CREATE POLICY service_role_all ON customer_portal_sessions FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON customer_portal_users;
CREATE POLICY service_role_all ON customer_portal_users FOR ALL TO service_role USING (
    true
);

-- =====================================================
-- ENABLE RLS ON OTHER MISSING TABLES
-- =====================================================

ALTER TABLE IF EXISTS verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS service_zips ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS technicians ENABLE ROW LEVEL SECURITY;

-- Service role bypass policies
DROP POLICY IF EXISTS service_role_all ON verifications;
CREATE POLICY service_role_all ON verifications FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON service_zips;
CREATE POLICY service_role_all ON service_zips FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON technicians;
CREATE POLICY service_role_all ON technicians FOR ALL TO service_role USING (
    true
);

-- =====================================================
-- FIX FUNCTION SEARCH_PATH SECURITY WARNINGS
-- =====================================================

-- Set search_path for all functions to prevent security issues
-- Using DO block to handle functions that may not exist
DO $$
BEGIN
  -- Core functions
  EXECUTE 'ALTER FUNCTION update_updated_at_column() SET search_path = public';
  EXECUTE 'ALTER FUNCTION generate_job_number() SET search_path = public';
  EXECUTE 'ALTER FUNCTION set_job_number() SET search_path = public';
  EXECUTE 'ALTER FUNCTION update_pto_balance() SET search_path = public';
  EXECUTE 'ALTER FUNCTION update_sidebar_preferences_updated_at() SET search_path = public';
  EXECUTE 'ALTER FUNCTION update_customer_portal_updated_at() SET search_path = public';
  EXECUTE 'ALTER FUNCTION create_customer_portal_preferences() SET search_path = public';
  EXECUTE 'ALTER FUNCTION process_workflow_enrollments() SET search_path = public';

  -- Functions with parameters
  EXECUTE 'ALTER FUNCTION calculate_hours_worked(UUID, DATE, DATE) SET search_path = public';
  EXECUTE 'ALTER FUNCTION get_upcoming_maintenance(UUID, INTEGER) SET search_path = public';
  EXECUTE 'ALTER FUNCTION get_customer_dashboard_stats(UUID) SET search_path = public';
  EXECUTE 'ALTER FUNCTION generate_referral_code(UUID) SET search_path = public';
  EXECUTE 'ALTER FUNCTION calculate_customer_ltv(UUID) SET search_path = public';
  EXECUTE 'ALTER FUNCTION get_revenue_by_period(DATE, DATE) SET search_path = public';
  EXECUTE 'ALTER FUNCTION generate_payroll_csv(DATE, DATE) SET search_path = public';
  EXECUTE 'ALTER FUNCTION calculate_daily_metrics(DATE) SET search_path = public';
EXCEPTION
  WHEN OTHERS THEN
    -- Ignore errors for functions that don't exist
    RAISE NOTICE 'Some functions could not be altered: %', SQLERRM;
END $$;

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON POLICY service_role_all ON analytics_cache IS 'Allow service role full access to analytics cache';
COMMENT ON POLICY service_role_all ON marketing_campaigns IS 'Allow service role full access to marketing campaigns';
COMMENT ON POLICY service_role_all ON inventory_items IS 'Allow service role full access to inventory items';
COMMENT ON POLICY service_role_all ON customer_portal_users IS 'Allow service role full access to customer portal users';

-- Analyze updated tables
ANALYZE analytics_cache;
ANALYZE marketing_campaigns;
ANALYZE inventory_items;
ANALYZE customer_portal_users;
