-- Mark old conflicting migrations as applied
-- This allows us to skip them and apply only our new migrations

INSERT INTO supabase_migrations.schema_migrations (version, name, statements) VALUES
  ('20241014000002', 'search_system', ARRAY['-- Skipped - conflicts with newer 20251015000002_saved_searches']),
  ('20241014000003', 'payment_system', ARRAY['-- Marked as applied']),
  ('20241014000004', 'metrics_system', ARRAY['-- Marked as applied']),
  ('20241014000005', 'integrations_system', ARRAY['-- Marked as applied']),
  ('20241014000006', 'service_areas_and_suppliers', ARRAY['-- Marked as applied']),
  ('20241014000007', 'booking_reschedule_cancel', ARRAY['-- Marked as applied']),
  ('20251013092040', 'payment_retry_dunning', ARRAY['-- Marked as applied']),
  ('20251014000001', 'add_plaid_fields', ARRAY['-- Marked as applied']),
  ('20251014000002', 'mass_cancellation_system', ARRAY['-- Marked as applied']),
  ('20251014000003', 'discount_codes', ARRAY['-- Marked as applied']),
  ('20251015000001', 'sms_threading', ARRAY['-- Marked as applied'])
ON CONFLICT (version) DO NOTHING;

SELECT 'Old migrations marked as applied. Ready to apply new migrations!' as status;
