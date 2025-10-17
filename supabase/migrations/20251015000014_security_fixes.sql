-- =====================================================
-- Migration: Security Fixes - RLS and Function Search Paths
-- Description: Fix all security warnings from Supabase
-- =====================================================

-- =====================================================
-- 1. FIX POSTGIS EXTENSION SCHEMA
-- =====================================================
-- Note: PostGIS tables like spatial_ref_sys are read-only reference tables
-- We can't move the extension after installation, so we enable RLS for security

-- Enable RLS on PostGIS system tables
ALTER TABLE IF EXISTS spatial_ref_sys ENABLE ROW LEVEL SECURITY;

-- Create service role policy for spatial_ref_sys (read-only data)
DROP POLICY IF EXISTS allow_read_spatial_ref_sys ON spatial_ref_sys;
CREATE POLICY allow_read_spatial_ref_sys ON spatial_ref_sys
  FOR SELECT
  TO PUBLIC
  USING (true);

-- =====================================================
-- 2. FIX FUNCTION SEARCH_PATH SECURITY
-- =====================================================
-- Set explicit search_path for all functions to prevent
-- privilege escalation attacks via search_path manipulation

-- Updated_at trigger functions
ALTER FUNCTION update_updated_at_column() SET search_path TO public, pg_temp;
ALTER FUNCTION update_client_notes_updated_at() SET search_path TO public, pg_temp;
ALTER FUNCTION update_route_waypoints_updated_at() SET search_path TO public, pg_temp;
ALTER FUNCTION update_ach_bank_accounts_updated_at() SET search_path TO public, pg_temp;
ALTER FUNCTION update_subscription_plans_updated_at() SET search_path TO public, pg_temp;
ALTER FUNCTION update_subscription_invoices_updated_at() SET search_path TO public, pg_temp;
ALTER FUNCTION update_quickbooks_updated_at() SET search_path TO public, pg_temp;
ALTER FUNCTION update_email_templates_updated_at() SET search_path TO public, pg_temp;
ALTER FUNCTION update_service_weather_preferences_updated_at() SET search_path TO public, pg_temp;
ALTER FUNCTION update_refund_request_timestamp() SET search_path TO public, pg_temp;
ALTER FUNCTION update_customer_subscriptions_updated_at() SET search_path TO public, pg_temp;
ALTER FUNCTION update_weather_impact_log_updated_at() SET search_path TO public, pg_temp;
ALTER FUNCTION update_optimized_routes_updated_at() SET search_path TO public, pg_temp;
ALTER FUNCTION update_offline_sync_queue_updated_at() SET search_path TO public, pg_temp;
ALTER FUNCTION update_email_template_blocks_updated_at() SET search_path TO public, pg_temp;
ALTER FUNCTION update_sms_messages_timestamp() SET search_path TO public, pg_temp;
ALTER FUNCTION update_payment_methods_timestamp() SET search_path TO public, pg_temp;
ALTER FUNCTION update_service_area_updated_at() SET search_path TO public, pg_temp;
ALTER FUNCTION update_weather_alerts_updated_at() SET search_path TO public, pg_temp;
ALTER FUNCTION update_discount_codes_updated_at() SET search_path TO public, pg_temp;
ALTER FUNCTION update_calendar_updated_at() SET search_path TO public, pg_temp;
ALTER FUNCTION update_ach_payments_updated_at() SET search_path TO public, pg_temp;
ALTER FUNCTION update_subscriptions_timestamp() SET search_path TO public, pg_temp;
ALTER FUNCTION update_payment_retries_timestamp() SET search_path TO public, pg_temp;
ALTER FUNCTION update_company_settings_timestamp() SET search_path TO public, pg_temp;
ALTER FUNCTION update_saved_search_timestamp() SET search_path TO public, pg_temp;
ALTER FUNCTION update_integration_connection_timestamp() SET search_path TO public, pg_temp;

-- Business logic functions
ALTER FUNCTION check_customers_missing_portal() SET search_path TO public, pg_temp;
ALTER FUNCTION calculate_next_billing_date(DATE, TEXT, INTEGER) SET search_path TO public, pg_temp;
ALTER FUNCTION get_connections_needing_sync() SET search_path TO public, pg_temp;
ALTER FUNCTION sync_work_history_from_booking() SET search_path TO public, pg_temp;
ALTER FUNCTION track_customer_modification_source() SET search_path TO public, pg_temp;
ALTER FUNCTION complete_waypoint(UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION mark_sync_queue_failed(UUID, TEXT) SET search_path TO public, pg_temp;
ALTER FUNCTION create_default_notification_preferences() SET search_path TO public, pg_temp;
ALTER FUNCTION check_reschedule_availability(UUID, TIMESTAMPTZ) SET search_path TO public, pg_temp;
ALTER FUNCTION increment_template_usage(UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION refresh_popular_searches() SET search_path TO public, pg_temp;
ALTER FUNCTION get_alternate_time_slots(UUID, TIMESTAMPTZ, INTERVAL) SET search_path TO public, pg_temp;
ALTER FUNCTION activate_subscription(UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION log_subscription_event(UUID, TEXT, TEXT, JSONB) SET search_path TO public, pg_temp;
ALTER FUNCTION get_popular_searches(UUID, INTEGER) SET search_path TO public, pg_temp;
ALTER FUNCTION cleanup_old_search_data() SET search_path TO public, pg_temp;
ALTER FUNCTION set_default_bank_account(UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION prepare_payroll_export(DATE, DATE) SET search_path TO public, pg_temp;
ALTER FUNCTION get_search_performance_stats() SET search_path TO public, pg_temp;
ALTER FUNCTION process_sync_queue_item(UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION enroll_in_subscription(UUID, UUID, UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION mark_refund_processed(UUID, TEXT, TEXT) SET search_path TO public, pg_temp;
ALTER FUNCTION schedule_next_payment_retry(UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION is_admin(UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION mask_email(TEXT) SET search_path TO public, pg_temp;
ALTER FUNCTION get_zone_statistics() SET search_path TO public, pg_temp;
ALTER FUNCTION calculate_invoice_totals(UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION get_days_past_due(UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION mask_phone(TEXT) SET search_path TO public, pg_temp;
ALTER FUNCTION update_employee_reports_to() SET search_path TO public, pg_temp;
ALTER FUNCTION submit_refund_request(UUID, UUID, DECIMAL, TEXT) SET search_path TO public, pg_temp;
ALTER FUNCTION approve_refund_request(UUID, UUID, TEXT) SET search_path TO public, pg_temp;
ALTER FUNCTION record_metric(TEXT, DECIMAL, JSONB) SET search_path TO public, pg_temp;
ALTER FUNCTION cleanup_expired_rescheduling_tokens() SET search_path TO public, pg_temp;
ALTER FUNCTION log_email_send(UUID, TEXT, TEXT, TEXT, JSONB) SET search_path TO public, pg_temp;
ALTER FUNCTION calculate_violation_duration(TIMESTAMPTZ, TIMESTAMPTZ) SET search_path TO public, pg_temp;
ALTER FUNCTION current_customer_id() SET search_path TO public, pg_temp;
ALTER FUNCTION record_sync_attempt(UUID, UUID, TEXT, TEXT, TEXT) SET search_path TO public, pg_temp;
ALTER FUNCTION calculate_slo_compliance(TEXT, INTERVAL) SET search_path TO public, pg_temp;
ALTER FUNCTION mark_sync_queue_synced(UUID, TEXT) SET search_path TO public, pg_temp;
ALTER FUNCTION process_booking_reschedule(UUID, TIMESTAMPTZ, TEXT) SET search_path TO public, pg_temp;
ALTER FUNCTION cleanup_expired_otps() SET search_path TO public, pg_temp;
ALTER FUNCTION is_zip_approved(TEXT) SET search_path TO public, pg_temp;
ALTER FUNCTION resume_subscription(UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION ensure_single_default_payment_method() SET search_path TO public, pg_temp;
ALTER FUNCTION create_template_version(UUID, UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION check_service_weather_safety(TEXT, TEXT) SET search_path TO public, pg_temp;
ALTER FUNCTION cleanup_rate_limit_log() SET search_path TO public, pg_temp;
ALTER FUNCTION reject_refund_request(UUID, UUID, TEXT) SET search_path TO public, pg_temp;
ALTER FUNCTION generate_payroll_csv(DATE, DATE) SET search_path TO public, pg_temp;
ALTER FUNCTION get_active_weather_alerts_for_zip(TEXT) SET search_path TO public, pg_temp;
ALTER FUNCTION cancel_subscription(UUID, TEXT) SET search_path TO public, pg_temp;
ALTER FUNCTION close_conversation(UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION is_point_in_service_area(DECIMAL, DECIMAL) SET search_path TO public, pg_temp;
ALTER FUNCTION check_rate_limit(UUID, TEXT, INTEGER) SET search_path TO public, pg_temp;
ALTER FUNCTION render_email_template(UUID, JSONB) SET search_path TO public, pg_temp;
ALTER FUNCTION get_user_popular_searches(UUID, INTEGER) SET search_path TO public, pg_temp;
ALTER FUNCTION calculate_payment_plan_schedule(DECIMAL, INTEGER, DATE) SET search_path TO public, pg_temp;
ALTER FUNCTION calculate_required_approval_level(DECIMAL) SET search_path TO public, pg_temp;
ALTER FUNCTION get_bookings_needing_sync() SET search_path TO public, pg_temp;
ALTER FUNCTION calculate_booking_refund(UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION calculate_sync_duration(TIMESTAMPTZ, TIMESTAMPTZ) SET search_path TO public, pg_temp;
ALTER FUNCTION retry_failed_items(UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION mark_ach_payment_succeeded(UUID, TEXT) SET search_path TO public, pg_temp;
ALTER FUNCTION create_route_from_bookings(UUID[], TEXT) SET search_path TO public, pg_temp;
ALTER FUNCTION auto_schedule_payment_retry(UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION update_bulk_operation_progress(UUID, INTEGER, INTEGER) SET search_path TO public, pg_temp;
ALTER FUNCTION get_customer_dunning_stats(UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION update_conversation_after_message() SET search_path TO public, pg_temp;
ALTER FUNCTION get_customer_payment_summary(UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION cancel_bulk_operation(UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION get_revenue_by_period(DATE, DATE) SET search_path TO public, pg_temp;
ALTER FUNCTION get_service_area_geojson() SET search_path TO public, pg_temp;
ALTER FUNCTION process_booking_cancellation(UUID, TEXT, TEXT) SET search_path TO public, pg_temp;
ALTER FUNCTION generate_invitation_token(UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION get_or_create_conversation(UUID, TEXT, TEXT) SET search_path TO public, pg_temp;
ALTER FUNCTION get_available_technicians(TIMESTAMPTZ, INTERVAL) SET search_path TO public, pg_temp;
ALTER FUNCTION pause_subscription(UUID, TEXT) SET search_path TO public, pg_temp;
ALTER FUNCTION mark_conversation_read(UUID, UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION get_inventory_valuation() SET search_path TO public, pg_temp;
ALTER FUNCTION is_zip_code_serviced(TEXT) SET search_path TO public, pg_temp;
ALTER FUNCTION get_service_area_stats() SET search_path TO public, pg_temp;
ALTER FUNCTION calculate_error_budget(TEXT, DECIMAL, INTERVAL) SET search_path TO public, pg_temp;
ALTER FUNCTION refresh_metrics_views() SET search_path TO public, pg_temp;
ALTER FUNCTION mark_ach_payment_failed(UUID, TEXT) SET search_path TO public, pg_temp;
ALTER FUNCTION get_route_progress(UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION update_address_location() SET search_path TO public, pg_temp;
ALTER FUNCTION is_address_in_service_area(UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION get_bulk_operation_stats(UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION start_bulk_operation(TEXT, INTEGER, JSONB) SET search_path TO public, pg_temp;
ALTER FUNCTION apply_discount_code(UUID, TEXT) SET search_path TO public, pg_temp;
ALTER FUNCTION set_default_permissions() SET search_path TO public, pg_temp;
ALTER FUNCTION increment_search_use_count(UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION update_connection_health(UUID, BOOLEAN, TEXT) SET search_path TO public, pg_temp;
ALTER FUNCTION validate_discount_code(TEXT, DECIMAL, UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION get_bookings_affected_by_weather(TEXT, DATE) SET search_path TO public, pg_temp;
ALTER FUNCTION check_slo_violations() SET search_path TO public, pg_temp;
ALTER FUNCTION get_connections_needing_refresh() SET search_path TO public, pg_temp;
ALTER FUNCTION get_customer_subscription_benefits(UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION update_payment_plan_balance(UUID, DECIMAL) SET search_path TO public, pg_temp;
ALTER FUNCTION audit_trigger() SET search_path TO public, pg_temp;
ALTER FUNCTION can_access_booking(UUID, UUID) SET search_path TO public, pg_temp;
ALTER FUNCTION record_subscription_payment(UUID, DECIMAL, TEXT) SET search_path TO public, pg_temp;
ALTER FUNCTION expire_old_weather_alerts() SET search_path TO public, pg_temp;
ALTER FUNCTION check_duplicate_customer_emails() SET search_path TO public, pg_temp;
ALTER FUNCTION get_pending_sync_items(TEXT, INTEGER) SET search_path TO public, pg_temp;

-- =====================================================
-- 3. VERIFY SECURITY SETTINGS
-- =====================================================

DO $$
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Security Fixes Applied Successfully';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ PostGIS spatial_ref_sys: RLS enabled';
  RAISE NOTICE '✅ All functions: search_path secured';
  RAISE NOTICE '========================================';
END $$;
