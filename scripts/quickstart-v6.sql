-- =====================================================
-- 2 Seasons HVAC - Quickstart Database Seed
-- Version 6.0 - Includes All New Features
-- =====================================================
-- This file seeds sample data for:
-- 1. Customer Portal
-- 2. Inventory Management
-- 3. Advanced Analytics
-- 4. Marketing Automation
-- =====================================================

-- =====================================================
-- CUSTOMER PORTAL SEED DATA
-- =====================================================

-- Sample customer portal user (customer self-service account)
INSERT INTO customer_portal_users (id, customer_id, email, password_hash, is_email_verified, is_active)
SELECT
  '11111111-1111-1111-1111-111111111111'::UUID,
  c.id,
  'john.smith@example.com',
  '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5M7YwBT9SfIMS', -- password: customer123
  true,
  true
FROM customers c
WHERE c.email = 'john.smith@example.com'
LIMIT 1
ON CONFLICT (email) DO NOTHING;

-- Sample service request
INSERT INTO customer_service_requests (customer_id, portal_user_id, request_type, priority, status, title, description, preferred_date)
SELECT
  c.id,
  '11111111-1111-1111-1111-111111111111'::UUID,
  'maintenance',
  'normal',
  'pending',
  'Annual AC Tune-Up Request',
  'Would like to schedule annual maintenance before summer. System has been making some noise.',
  CURRENT_DATE + INTERVAL '7 days'
FROM customers c
WHERE c.email = 'john.smith@example.com'
LIMIT 1
ON CONFLICT DO NOTHING;

-- Sample customer notification
INSERT INTO customer_notifications (customer_id, notification_type, title, message, is_read)
SELECT
  c.id,
  'maintenance_due',
  'Annual Maintenance Due',
  'Your HVAC system is due for its annual maintenance. Schedule now to ensure optimal performance.',
  false
FROM customers c
WHERE c.email = 'john.smith@example.com'
LIMIT 1;

-- Sample maintenance schedule
INSERT INTO customer_maintenance_schedules (customer_id, equipment_id, maintenance_type, frequency_months, last_service_date, next_service_date, is_active)
SELECT
  ce.customer_id,
  ce.id,
  'seasonal_tune_up',
  6,
  CURRENT_DATE - INTERVAL '6 months',
  CURRENT_DATE + INTERVAL '14 days',
  true
FROM customer_equipment ce
LIMIT 1;

-- =====================================================
-- INVENTORY MANAGEMENT SEED DATA
-- =====================================================

-- Warehouse location
INSERT INTO inventory_locations (id, name, location_type, address, city, state, zip_code, is_active)
VALUES
  ('22222222-2222-2222-2222-222222222222'::UUID, 'Main Warehouse', 'warehouse', '123 Industrial Way', 'Chicago', 'IL', '60601', true),
  ('22222222-2222-2222-2222-222222222223'::UUID, 'Truck #1 - Mike Johnson', 'truck', NULL, NULL, NULL, NULL, true),
  ('22222222-2222-2222-2222-222222222224'::UUID, 'Office Storage', 'office', '456 Main St', 'Chicago', 'IL', '60602', true)
ON CONFLICT (id) DO NOTHING;

-- Sample inventory items
INSERT INTO inventory_items (id, sku, name, description, category, unit_of_measure, reorder_point, reorder_quantity, unit_cost, selling_price, is_active)
VALUES
  ('33333333-3333-3333-3333-333333333331'::UUID, 'FILTER-20X20-1', '20x20x1 Air Filter', 'Standard MERV 8 air filter', 'filter', 'each', 20, 50, 3.50, 12.99, true),
  ('33333333-3333-3333-3333-333333333332'::UUID, 'FILTER-16X25-1', '16x25x1 Air Filter', 'Standard MERV 8 air filter', 'filter', 'each', 15, 40, 3.25, 11.99, true),
  ('33333333-3333-3333-3333-333333333333'::UUID, 'REFRIG-R410A-25', 'R-410A Refrigerant', '25lb cylinder', 'refrigerant', 'pound', 50, 100, 8.50, 25.00, true),
  ('33333333-3333-3333-3333-333333333334'::UUID, 'THERM-PROG-1', 'Programmable Thermostat', '7-day programmable thermostat', 'thermostat', 'each', 5, 10, 45.00, 129.99, true),
  ('33333333-3333-3333-3333-333333333335'::UUID, 'CONTR-24V-1', '24V Contactor', 'Single pole 30A contactor', 'part', 'each', 10, 20, 12.50, 39.99, true)
ON CONFLICT (id) DO NOTHING;

-- Stock levels
INSERT INTO inventory_stock (item_id, location_id, quantity_on_hand, quantity_allocated)
VALUES
  ('33333333-3333-3333-3333-333333333331'::UUID, '22222222-2222-2222-2222-222222222222'::UUID, 45, 5),  -- Filters in warehouse
  ('33333333-3333-3333-3333-333333333332'::UUID, '22222222-2222-2222-2222-222222222222'::UUID, 38, 3),  -- Filters in warehouse
  ('33333333-3333-3333-3333-333333333333'::UUID, '22222222-2222-2222-2222-222222222222'::UUID, 150, 25), -- Refrigerant
  ('33333333-3333-3333-3333-333333333334'::UUID, '22222222-2222-2222-2222-222222222222'::UUID, 8, 2),   -- Thermostats
  ('33333333-3333-3333-3333-333333333335'::UUID, '22222222-2222-2222-2222-222222222222'::UUID, 15, 3),  -- Contactors
  ('33333333-3333-3333-3333-333333333331'::UUID, '22222222-2222-2222-2222-222222222223'::UUID, 10, 0),  -- Filters on truck
  ('33333333-3333-3333-3333-333333333335'::UUID, '22222222-2222-2222-2222-222222222223'::UUID, 5, 0)    -- Contactors on truck
ON CONFLICT (item_id, location_id) DO UPDATE SET
  quantity_on_hand = EXCLUDED.quantity_on_hand,
  quantity_allocated = EXCLUDED.quantity_allocated;

-- Sample purchase order
INSERT INTO purchase_orders (id, po_number, supplier_id, order_date, status, subtotal, tax, total, notes)
SELECT
  '44444444-4444-4444-4444-444444444441'::UUID,
  'PO-20241011-0001',
  s.id,
  CURRENT_DATE,
  'sent',
  350.00,
  28.00,
  378.00,
  'Regular monthly stock replenishment'
FROM suppliers s
LIMIT 1
ON CONFLICT (id) DO NOTHING;

-- =====================================================
-- ADVANCED ANALYTICS SEED DATA
-- =====================================================

-- Sample daily metrics (last 7 days)
INSERT INTO analytics_daily_metrics (metric_date, total_revenue, total_invoices_issued, total_invoices_paid, new_customers, total_bookings, completed_bookings, average_rating)
VALUES
  (CURRENT_DATE - INTERVAL '6 days', 2500.00, 8, 6, 2, 10, 9, 4.8),
  (CURRENT_DATE - INTERVAL '5 days', 3200.00, 10, 8, 3, 12, 11, 4.9),
  (CURRENT_DATE - INTERVAL '4 days', 1800.00, 6, 5, 1, 8, 7, 4.7),
  (CURRENT_DATE - INTERVAL '3 days', 4100.00, 12, 10, 4, 15, 14, 4.9),
  (CURRENT_DATE - INTERVAL '2 days', 2900.00, 9, 7, 2, 11, 10, 4.8),
  (CURRENT_DATE - INTERVAL '1 day', 3500.00, 11, 9, 3, 13, 12, 4.9),
  (CURRENT_DATE, 2200.00, 7, 5, 1, 9, 7, 4.8)
ON CONFLICT (metric_date) DO UPDATE SET
  total_revenue = EXCLUDED.total_revenue,
  total_invoices_issued = EXCLUDED.total_invoices_issued,
  total_invoices_paid = EXCLUDED.total_invoices_paid,
  new_customers = EXCLUDED.new_customers,
  total_bookings = EXCLUDED.total_bookings,
  completed_bookings = EXCLUDED.completed_bookings,
  average_rating = EXCLUDED.average_rating;

-- Sample forecast model
INSERT INTO analytics_forecast_models (id, model_name, model_type, algorithm, version, accuracy_score, mae, is_active, trained_at)
VALUES
  ('55555555-5555-5555-5555-555555555551'::UUID, 'Revenue Forecast Q4 2024', 'revenue_forecast', 'arima', '1.0', 0.9200, 150.50, true, NOW()),
  ('55555555-5555-5555-5555-555555555552'::UUID, 'Demand Forecast - Seasonal', 'demand_forecast', 'prophet', '1.0', 0.8800, 2.3, true, NOW()),
  ('55555555-5555-5555-5555-555555555553'::UUID, 'Churn Prediction Model', 'churn_prediction', 'random_forest', '1.0', 0.8500, NULL, true, NOW())
ON CONFLICT (id) DO NOTHING;

-- Sample forecasts (next 30 days revenue)
INSERT INTO analytics_forecasts (model_id, forecast_type, forecast_date, predicted_value, confidence_lower, confidence_upper)
SELECT
  '55555555-5555-5555-5555-555555555551'::UUID,
  'revenue',
  CURRENT_DATE + (n || ' days')::INTERVAL,
  2500 + (n * 50) + (RANDOM() * 500),
  2000 + (n * 40),
  3000 + (n * 60)
FROM generate_series(1, 30) n
ON CONFLICT DO NOTHING;

-- Sample demand patterns
INSERT INTO analytics_demand_patterns (pattern_type, service_category, day_of_week, demand_multiplier, average_bookings, confidence_score)
VALUES
  ('weekly', 'repair', 1, 0.85, 8.5, 0.92),      -- Monday
  ('weekly', 'repair', 2, 1.15, 11.5, 0.94),     -- Tuesday
  ('weekly', 'repair', 3, 1.25, 12.5, 0.95),     -- Wednesday
  ('weekly', 'repair', 4, 1.20, 12.0, 0.93),     -- Thursday
  ('weekly', 'repair', 5, 1.10, 11.0, 0.91),     -- Friday
  ('weekly', 'installation', 1, 1.30, 6.5, 0.88), -- Monday installs
  ('seasonal', 'ac_maintenance', NULL, 2.50, 20.0, 0.96),  -- Summer surge
  ('seasonal', 'heating_maintenance', NULL, 2.30, 18.0, 0.94) -- Winter surge
ON CONFLICT DO NOTHING;

-- Sample KPIs
INSERT INTO analytics_kpis (kpi_name, kpi_category, metric_date, actual_value, target_value, performance_status, trend)
VALUES
  ('Monthly Revenue', 'financial', CURRENT_DATE, 85000, 100000, 'below', 'up'),
  ('Customer Satisfaction', 'customer', CURRENT_DATE, 4.85, 4.50, 'exceeds', 'stable'),
  ('First Time Fix Rate', 'operational', CURRENT_DATE, 92.5, 90.0, 'exceeds', 'up'),
  ('New Customer Acquisition', 'growth', CURRENT_DATE, 45, 50, 'below', 'stable'),
  ('Technician Utilization', 'efficiency', CURRENT_DATE, 87.5, 85.0, 'exceeds', 'up')
ON CONFLICT (kpi_name, metric_date) DO UPDATE SET
  actual_value = EXCLUDED.actual_value,
  target_value = EXCLUDED.target_value,
  performance_status = EXCLUDED.performance_status,
  trend = EXCLUDED.trend;

-- =====================================================
-- MARKETING AUTOMATION SEED DATA
-- =====================================================

-- Sample email templates
INSERT INTO marketing_email_templates (id, template_name, template_type, subject_line, preview_text, html_content, plain_text_content, is_active)
VALUES
  (
    '66666666-6666-6666-6666-666666666661'::UUID,
    'Seasonal Maintenance Reminder',
    'maintenance_reminder',
    'Time for Your {season} HVAC Tune-Up, {firstName}!',
    'Keep your system running efficiently with our seasonal maintenance service',
    '<html><body><h1>Hi {firstName},</h1><p>It''s time for your seasonal HVAC maintenance!</p><p>Schedule your {season} tune-up today and receive 10% off.</p><a href="{bookingLink}">Schedule Now</a></body></html>',
    'Hi {firstName}, It''s time for your seasonal HVAC maintenance! Schedule your {season} tune-up today.',
    true
  ),
  (
    '66666666-6666-6666-6666-666666666662'::UUID,
    'Thank You After Service',
    'thank_you',
    'Thank You for Choosing 2 Seasons HVAC',
    'We appreciate your business',
    '<html><body><h1>Thank You, {firstName}!</h1><p>We appreciate the opportunity to serve you.</p><p>How was your experience? Please leave us a review.</p><a href="{reviewLink}">Leave Review</a></body></html>',
    'Thank you for choosing 2 Seasons HVAC! Please leave us a review.',
    true
  ),
  (
    '66666666-6666-6666-6666-666666666663'::UUID,
    'Special Summer Promotion',
    'promotional',
    '🌞 Summer Special: $99 AC Tune-Up!',
    'Limited time offer on AC maintenance',
    '<html><body><h1>Summer Special</h1><p>Get your AC ready for summer! Professional tune-up for only $99.</p><p>Offer expires soon!</p><a href="{bookingLink}">Book Now</a></body></html>',
    'Summer Special: $99 AC Tune-Up! Book now before offer expires.',
    true
  )
ON CONFLICT (id) DO NOTHING;

-- Sample SMS templates
INSERT INTO marketing_sms_templates (id, template_name, template_type, message_content, character_count, is_active)
VALUES
  (
    '77777777-7777-7777-7777-777777777771'::UUID,
    'Appointment Reminder 24h',
    'appointment_reminder',
    'Hi {firstName}, this is 2 Seasons HVAC. Your service appointment is tomorrow at {appointmentTime}. Reply C to confirm or call us at {phone}.',
    140,
    true
  ),
  (
    '77777777-7777-7777-7777-777777777772'::UUID,
    'Technician On Way',
    'promotional',
    '{technicianName} from 2 Seasons is on the way! ETA: {eta}. Track at: {trackingLink}',
    95,
    true
  )
ON CONFLICT (id) DO NOTHING;

-- Sample marketing campaign
INSERT INTO marketing_campaigns (id, campaign_name, campaign_type, status, target_audience, start_date, end_date, budget, goal_type, goal_value)
VALUES
  (
    '88888888-8888-8888-8888-888888888881'::UUID,
    'Spring 2024 Maintenance Promo',
    'email',
    'completed',
    'active_customers',
    CURRENT_DATE - INTERVAL '60 days',
    CURRENT_DATE - INTERVAL '30 days',
    500.00,
    'bookings',
    100
  ),
  (
    '88888888-8888-8888-8888-888888888882'::UUID,
    'Summer AC Special',
    'email',
    'active',
    'all_customers',
    CURRENT_DATE,
    CURRENT_DATE + INTERVAL '30 days',
    1000.00,
    'revenue',
    25000.00
  )
ON CONFLICT (id) DO NOTHING;

-- Sample workflow
INSERT INTO marketing_workflows (id, workflow_name, workflow_type, trigger_event, is_active, delay_days)
VALUES
  (
    '99999999-9999-9999-9999-999999999991'::UUID,
    'New Customer Welcome Series',
    'welcome_series',
    'customer_created',
    true,
    0
  ),
  (
    '99999999-9999-9999-9999-999999999992'::UUID,
    'Post-Service Follow Up',
    'post_service_follow_up',
    'booking_completed',
    true,
    1
  ),
  (
    '99999999-9999-9999-9999-999999999993'::UUID,
    'Annual Maintenance Reminder',
    'maintenance_reminder',
    'days_since_last_service',
    true,
    350
  )
ON CONFLICT (id) DO NOTHING;

-- Sample workflow steps
INSERT INTO marketing_workflow_steps (workflow_id, step_order, step_type, email_template_id, wait_duration_days)
VALUES
  ('99999999-9999-9999-9999-999999999992'::UUID, 1, 'send_email', '66666666-6666-6666-6666-666666666662'::UUID, 0),
  ('99999999-9999-9999-9999-999999999992'::UUID, 2, 'wait', NULL, 3),
  ('99999999-9999-9999-9999-999999999992'::UUID, 3, 'send_email', NULL, 0)
ON CONFLICT DO NOTHING;

-- Sample customer segments
INSERT INTO marketing_segments (id, segment_name, segment_type, description, filter_criteria, is_active)
VALUES
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::UUID,
    'High Value Customers',
    'behavioral',
    'Customers with lifetime value > $5000',
    '{"total_spent": {"operator": "greater_than", "value": 5000}}'::jsonb,
    true
  ),
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaab'::UUID,
    'At Risk Customers',
    'behavioral',
    'No service in 18+ months',
    '{"last_service_days": {"operator": "greater_than", "value": 540}}'::jsonb,
    true
  ),
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaac'::UUID,
    'New Customers (90 days)',
    'demographic',
    'Customers added in last 90 days',
    '{"created_days_ago": {"operator": "less_than", "value": 90}}'::jsonb,
    true
  )
ON CONFLICT (id) DO NOTHING;

-- Sample promotional offer
INSERT INTO marketing_offers (id, offer_code, offer_name, offer_type, discount_percentage, start_date, end_date, max_redemptions, is_active)
VALUES
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::UUID,
    'SUMMER2024',
    'Summer AC Tune-Up Special',
    'percentage_discount',
    15.00,
    CURRENT_DATE,
    CURRENT_DATE + INTERVAL '60 days',
    500,
    true
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2'::UUID,
    'WELCOME50',
    'New Customer Welcome Offer',
    'fixed_amount',
    NULL,
    CURRENT_DATE,
    CURRENT_DATE + INTERVAL '90 days',
    100,
    true
  )
ON CONFLICT (id) DO NOTHING;

-- Set discount amount for fixed offers
UPDATE marketing_offers
SET discount_amount = 50.00
WHERE offer_code = 'WELCOME50';

-- Sample lead
INSERT INTO marketing_leads (id, lead_source, lead_status, first_name, last_name, email, phone, service_interest, priority)
VALUES
  (
    'cccccccc-cccc-cccc-cccc-cccccccccccc'::UUID,
    'google_ads',
    'new',
    'Sarah',
    'Johnson',
    'sarah.j@example.com',
    '555-0123',
    'AC Installation',
    'high'
  ),
  (
    'cccccccc-cccc-cccc-cccc-ccccccccccc2'::UUID,
    'referral',
    'qualified',
    'Mike',
    'Davis',
    'mike.d@example.com',
    '555-0124',
    'Furnace Repair',
    'medium'
  )
ON CONFLICT (id) DO NOTHING;

-- =====================================================
-- SUMMARY STATS
-- =====================================================

-- Print summary
DO $$
BEGIN
  RAISE NOTICE '==============================================';
  RAISE NOTICE '2 Seasons HVAC - Quickstart v6.0 Completed';
  RAISE NOTICE '==============================================';
  RAISE NOTICE 'Customer Portal:';
  RAISE NOTICE '  - Portal users: %', (SELECT COUNT(*) FROM customer_portal_users);
  RAISE NOTICE '  - Service requests: %', (SELECT COUNT(*) FROM customer_service_requests);
  RAISE NOTICE '  - Notifications: %', (SELECT COUNT(*) FROM customer_notifications);
  RAISE NOTICE '';
  RAISE NOTICE 'Inventory Management:';
  RAISE NOTICE '  - Locations: %', (SELECT COUNT(*) FROM inventory_locations);
  RAISE NOTICE '  - Inventory items: %', (SELECT COUNT(*) FROM inventory_items);
  RAISE NOTICE '  - Stock records: %', (SELECT COUNT(*) FROM inventory_stock);
  RAISE NOTICE '  - Purchase orders: %', (SELECT COUNT(*) FROM purchase_orders);
  RAISE NOTICE '';
  RAISE NOTICE 'Advanced Analytics:';
  RAISE NOTICE '  - Daily metrics: %', (SELECT COUNT(*) FROM analytics_daily_metrics);
  RAISE NOTICE '  - Forecast models: %', (SELECT COUNT(*) FROM analytics_forecast_models);
  RAISE NOTICE '  - Forecasts: %', (SELECT COUNT(*) FROM analytics_forecasts);
  RAISE NOTICE '  - KPIs: %', (SELECT COUNT(*) FROM analytics_kpis);
  RAISE NOTICE '';
  RAISE NOTICE 'Marketing Automation:';
  RAISE NOTICE '  - Email templates: %', (SELECT COUNT(*) FROM marketing_email_templates);
  RAISE NOTICE '  - SMS templates: %', (SELECT COUNT(*) FROM marketing_sms_templates);
  RAISE NOTICE '  - Campaigns: %', (SELECT COUNT(*) FROM marketing_campaigns);
  RAISE NOTICE '  - Workflows: %', (SELECT COUNT(*) FROM marketing_workflows);
  RAISE NOTICE '  - Segments: %', (SELECT COUNT(*) FROM marketing_segments);
  RAISE NOTICE '  - Offers: %', (SELECT COUNT(*) FROM marketing_offers);
  RAISE NOTICE '  - Leads: %', (SELECT COUNT(*) FROM marketing_leads);
  RAISE NOTICE '==============================================';
  RAISE NOTICE 'All v6.0 features seeded successfully!';
  RAISE NOTICE '==============================================';
END $$;
