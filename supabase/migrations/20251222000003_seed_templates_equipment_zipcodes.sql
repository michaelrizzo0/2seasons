/**
 * Seed Templates, Equipment, and Service Area Zip Codes
 * - Communication templates (email and SMS)
 * - Equipment database with year column (2015-2025)
 * - Service area zip codes for Wisconsin and Illinois
 */

-- =====================================================
-- SEED COMMUNICATION TEMPLATES
-- =====================================================

INSERT INTO communication_templates (
    name,
    description,
    category,
    channel,
    subject,
    body,
    body_html,
    available_merge_fields,
    is_active
) VALUES
-- Appointment Reminders
(
    'Appointment Reminder - 24 Hours',
    'Reminder sent 24 hours before appointment',
    'appointment_reminder',
    'both',
    'Reminder: Service Appointment Tomorrow',
    'Hi {{customer_name}}, this is a reminder that your {{service_type}} appointment is scheduled for tomorrow, {{appointment_date}} at {{appointment_time}}. Our technician {{technician_name}} will arrive at your location. Reply CONFIRM to confirm or call us at (262) 248-2000.',
    '<p>Hi {{customer_name}},</p><p>This is a reminder that your <strong>{{service_type}}</strong> appointment is scheduled for tomorrow:</p><p><strong>Date:</strong> {{appointment_date}}<br/><strong>Time:</strong> {{appointment_time}}<br/><strong>Technician:</strong> {{technician_name}}</p><p>Reply CONFIRM to confirm or call us at (262) 248-2000.</p>',
    ARRAY['customer_name', 'service_type', 'appointment_date', 'appointment_time', 'technician_name'],
    true
),
(
    'Appointment Reminder - 2 Hours',
    'Reminder sent 2 hours before appointment',
    'appointment_reminder',
    'sms',
    NULL,
    'Hi {{customer_name}}, {{technician_name}} will arrive in approximately 2 hours for your {{service_type}} appointment. Thank you! - 2 Seasons',
    NULL,
    ARRAY['customer_name', 'technician_name', 'service_type'],
    true
),

-- Confirmations
(
    'Booking Confirmation',
    'Sent when customer books an appointment',
    'confirmation',
    'both',
    'Appointment Confirmed - {{appointment_date}}',
    'Hi {{customer_name}}, your {{service_type}} appointment is confirmed for {{appointment_date}} at {{appointment_time}}. We''ll send you a reminder before your appointment. - 2 Seasons Heating & Cooling',
    '<div style="font-family: Arial, sans-serif;"><p>Hi {{customer_name}},</p><p>Your appointment has been confirmed!</p><p><strong>Service:</strong> {{service_type}}<br/><strong>Date:</strong> {{appointment_date}}<br/><strong>Time:</strong> {{appointment_time}}</p><p>We''ll send you a reminder before your appointment.</p><p>Thank you,<br/>2 Seasons Heating & Cooling</p></div>',
    ARRAY['customer_name', 'service_type', 'appointment_date', 'appointment_time'],
    true
),
(
    'Service Completion Confirmation',
    'Sent after service is completed',
    'confirmation',
    'both',
    'Service Completed - Thank You!',
    'Hi {{customer_name}}, thank you for choosing 2 Seasons! Your {{service_type}} service has been completed. Invoice #{{invoice_number}} for ${{invoice_total}} will be sent shortly. Questions? Call (262) 248-2000.',
    '<p>Hi {{customer_name}},</p><p>Thank you for choosing 2 Seasons Heating & Cooling!</p><p>Your <strong>{{service_type}}</strong> service has been completed.</p><p><strong>Invoice:</strong> #{{invoice_number}}<br/><strong>Total:</strong> ${{invoice_total}}</p><p>Questions? Call us at (262) 248-2000.</p>',
    ARRAY['customer_name', 'service_type', 'invoice_number', 'invoice_total'],
    true
),

-- Follow-ups
(
    'Post-Service Follow-up',
    'Follow-up after service completion',
    'follow_up',
    'both',
    'How Was Your Service Experience?',
    'Hi {{customer_name}}, we hope you''re enjoying your newly serviced {{equipment_type}}! How was your experience with {{technician_name}}? We''d love to hear your feedback. Reply or call (262) 248-2000. - 2 Seasons',
    '<p>Hi {{customer_name}},</p><p>We hope you''re enjoying your newly serviced <strong>{{equipment_type}}</strong>!</p><p>How was your experience with {{technician_name}}? We''d love to hear your feedback.</p><p>Reply to this email or call us at (262) 248-2000.</p><p>Thank you,<br/>2 Seasons Team</p>',
    ARRAY['customer_name', 'equipment_type', 'technician_name'],
    true
),
(
    'Seasonal Maintenance Reminder',
    'Reminder for seasonal HVAC maintenance',
    'follow_up',
    'both',
    'Time for Your {{season}} HVAC Maintenance',
    'Hi {{customer_name}}, it''s time for your {{season}} HVAC maintenance! Regular maintenance keeps your system running efficiently. Schedule now: {{booking_link}} or call (262) 248-2000. - 2 Seasons',
    '<p>Hi {{customer_name}},</p><p>It''s time for your <strong>{{season}}</strong> HVAC maintenance!</p><p>Regular maintenance:</p><ul><li>Improves efficiency</li><li>Prevents breakdowns</li><li>Extends equipment life</li></ul><p><a href="{{booking_link}}" style="background: #1E40AF; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">Schedule Now</a></p><p>Or call us at (262) 248-2000.</p>',
    ARRAY['customer_name', 'season', 'booking_link'],
    true
),

-- Review Requests
(
    'Google Review Request',
    'Request for Google review after positive service',
    'review_request',
    'both',
    'Share Your Experience with Others',
    'Hi {{customer_name}}, we''re glad we could help with your {{service_type}}! Would you mind sharing your experience on Google? It helps other homeowners find quality service. {{review_link}} Thank you! - 2 Seasons',
    '<div style="font-family: Arial, sans-serif;"><p>Hi {{customer_name}},</p><p>We''re glad we could help with your <strong>{{service_type}}</strong>!</p><p>Would you mind sharing your experience on Google? It helps other homeowners in our community find quality HVAC service.</p><p style="text-align: center; margin: 24px 0;"><a href="{{review_link}}" style="background: #4285F4; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; display: inline-block; font-weight: bold;">Leave a Google Review</a></p><p>Thank you for your time!<br/>2 Seasons Team</p></div>',
    ARRAY['customer_name', 'service_type', 'review_link'],
    true
),

-- Promotions
(
    'Spring Tune-Up Special',
    'Seasonal promotion for spring maintenance',
    'promotion',
    'both',
    'Spring Tune-Up Special - Save {{discount_amount}}!',
    'Hi {{customer_name}}, get your AC ready for summer! Spring Tune-Up Special: Save {{discount_amount}} on AC maintenance. Book now: {{booking_link}} or call (262) 248-2000. Expires {{expiration_date}}. - 2 Seasons',
    '<div style="font-family: Arial, sans-serif;"><h2 style="color: #1E40AF;">Spring Tune-Up Special</h2><p>Hi {{customer_name}},</p><p>Get your air conditioning ready for summer!</p><div style="background: #FEF3C7; border-left: 4px solid #F59E0B; padding: 16px; margin: 16px 0;"><p style="margin: 0; font-size: 18px;"><strong>Save {{discount_amount}}</strong> on AC maintenance</p></div><p><strong>What''s included:</strong></p><ul><li>Complete system inspection</li><li>Coil cleaning</li><li>Refrigerant check</li><li>Performance testing</li></ul><p style="text-align: center;"><a href="{{booking_link}}" style="background: #1E40AF; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; display: inline-block;">Book Now</a></p><p style="color: #DC2626;">Offer expires {{expiration_date}}</p></div>',
    ARRAY['customer_name', 'discount_amount', 'booking_link', 'expiration_date'],
    true
),
(
    'Fall Furnace Check Special',
    'Seasonal promotion for fall heating maintenance',
    'promotion',
    'both',
    'Fall Furnace Check - Special Pricing!',
    'Hi {{customer_name}}, winter is coming! Get your furnace checked now and save {{discount_amount}}. Prevent breakdowns when you need heat most. Book: {{booking_link}} or call (262) 248-2000. - 2 Seasons',
    '<div style="font-family: Arial, sans-serif;"><h2 style="color: #DC2626;">Fall Furnace Check</h2><p>Hi {{customer_name}},</p><p>Winter is coming! Don''t wait for a breakdown when you need heat most.</p><div style="background: #DBEAFE; border-left: 4px solid #1E40AF; padding: 16px; margin: 16px 0;"><p style="margin: 0; font-size: 18px;"><strong>Save {{discount_amount}}</strong> on furnace maintenance</p></div><p><strong>Includes:</strong></p><ul><li>Safety inspection</li><li>Filter replacement</li><li>Thermostat calibration</li><li>Efficiency testing</li></ul><p style="text-align: center;"><a href="{{booking_link}}" style="background: #DC2626; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; display: inline-block;">Schedule Service</a></p></div>',
    ARRAY['customer_name', 'discount_amount', 'booking_link'],
    true
),

-- Notifications
(
    'Technician On The Way',
    'Notification when technician is en route',
    'notification',
    'sms',
    NULL,
    '{{technician_name}} is on the way to your location for your {{service_type}} appointment. ETA: {{eta_minutes}} minutes. - 2 Seasons',
    NULL,
    ARRAY['technician_name', 'service_type', 'eta_minutes'],
    true
),
(
    'Invoice Ready',
    'Notification when invoice is available',
    'notification',
    'both',
    'Invoice #{{invoice_number}} Ready',
    'Hi {{customer_name}}, your invoice #{{invoice_number}} for ${{invoice_total}} is ready. View and pay online: {{invoice_link}} or call (262) 248-2000 with questions. Thank you! - 2 Seasons',
    '<p>Hi {{customer_name}},</p><p>Your invoice is ready:</p><p><strong>Invoice:</strong> #{{invoice_number}}<br/><strong>Amount:</strong> ${{invoice_total}}<br/><strong>Due Date:</strong> {{due_date}}</p><p><a href="{{invoice_link}}" style="background: #1E40AF; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">View & Pay Invoice</a></p>',
    ARRAY['customer_name', 'invoice_number', 'invoice_total', 'due_date', 'invoice_link'],
    true
),
(
    'Payment Received',
    'Confirmation when payment is received',
    'notification',
    'both',
    'Payment Received - Thank You!',
    'Hi {{customer_name}}, we received your payment of ${{payment_amount}} for invoice #{{invoice_number}}. Thank you for your business! - 2 Seasons Heating & Cooling',
    '<p>Hi {{customer_name}},</p><p>We received your payment:</p><p><strong>Amount:</strong> ${{payment_amount}}<br/><strong>Invoice:</strong> #{{invoice_number}}<br/><strong>Payment Method:</strong> {{payment_method}}</p><p>Thank you for your business!</p><p>2 Seasons Heating & Cooling</p>',
    ARRAY['customer_name', 'payment_amount', 'invoice_number', 'payment_method'],
    true
);

-- =====================================================
-- ADD YEAR COLUMN TO EQUIPMENT TABLE
-- =====================================================

ALTER TABLE equipment ADD COLUMN IF NOT EXISTS year INTEGER;
CREATE INDEX IF NOT EXISTS idx_equipment_year ON equipment (year);

COMMENT ON COLUMN equipment.year IS 'Manufacturing year of equipment (2015-2025+)';

-- =====================================================
-- SEED EQUIPMENT DATABASE (2015-2025)
-- =====================================================

-- Furnaces (Gas)
-- Use ON CONFLICT DO NOTHING to skip existing equipment
INSERT INTO equipment (brand, model_number, part_number, category, description, year, specifications, cost, retail_price) VALUES
('Carrier', 'Infinity 98', '59TP6', 'Furnace', 'Carrier Infinity 98 Gas Furnace - 98% AFUE, Variable Speed, Modulating', 2024, '{"afue": "98%", "btu_input": "40000-120000", "stages": "Modulating", "blower": "Variable Speed", "warranty": "10 Years Parts, Lifetime Heat Exchanger"}'::jsonb, 2800.00, 5500.00),
('Lennox', 'SLP98V', 'SLP98V-060V', 'Furnace', 'Lennox SLP98V Gas Furnace - 98.7% AFUE, Variable Speed', 2024, '{"afue": "98.7%", "btu_input": "40000-115000", "stages": "2-Stage", "blower": "Variable Speed"}'::jsonb, 2600.00, 5200.00),
('Trane', 'S9V2', 'S9V2B080U4PSBB', 'Furnace', 'Trane S9V2 Gas Furnace - 96% AFUE, Variable Speed, 2-Stage', 2023, '{"afue": "96%", "btu_input": "40000-120000", "stages": "2-Stage", "blower": "Variable Speed"}'::jsonb, 2400.00, 4800.00),
('Rheem', 'R98V', 'R98VDTNR085JB', 'Furnace', 'Rheem R98V Prestige Series Gas Furnace - 98% AFUE', 2023, '{"afue": "98%", "btu_input": "42000-102000", "stages": "Modulating", "blower": "ECM Variable Speed"}'::jsonb, 2500.00, 5000.00),
('Bryant', 'Evolution 987M', '987MB060120E21', 'Furnace', 'Bryant Evolution 987M Gas Furnace - 98% AFUE, Modulating', 2022, '{"afue": "98%", "btu_input": "40000-120000", "stages": "Modulating"}'::jsonb, 2700.00, 5400.00),
('Goodman', 'GMVC96', 'GMVC960804CN', 'Furnace', 'Goodman GMVC96 Gas Furnace - 96% AFUE, 2-Stage', 2022, '{"afue": "96%", "btu_input": "40000-120000", "stages": "2-Stage"}'::jsonb, 1400.00, 2800.00),
('York', 'TM9V', 'TM9V080C16MP11', 'Furnace', 'York TM9V Gas Furnace - 96% AFUE, Variable Speed', 2021, '{"afue": "96%", "btu_input": "40000-120000", "stages": "2-Stage", "blower": "Variable Speed"}'::jsonb, 2200.00, 4400.00),
('Amana', 'AMVC96', 'AMVC960804CN', 'Furnace', 'Amana AMVC96 Gas Furnace - 96% AFUE', 2020, '{"afue": "96%", "btu_input": "40000-120000"}'::jsonb, 1500.00, 3000.00),
('American Standard', 'S9V2', 'S9V2B080U4PSBB', 'Furnace', 'American Standard S9V2 Gas Furnace - 96% AFUE', 2020, '{"afue": "96%", "btu_input": "40000-120000", "stages": "2-Stage"}'::jsonb, 2300.00, 4600.00),
('Heil', 'QuietComfort 96', 'NUC4X100A16', 'Furnace', 'Heil QuietComfort 96 Gas Furnace - 96% AFUE', 2019, '{"afue": "96%", "btu_input": "100000"}'::jsonb, 1800.00, 3600.00),

-- Air Conditioners (Central AC)
('Carrier', 'Infinity 26', '24VNA6', 'Air Conditioner', 'Carrier Infinity 26 Central AC - 26 SEER, Variable Speed', 2024, '{"seer": "26", "tons": "2-5", "refrigerant": "R-410A", "compressor": "Variable Speed Inverter"}'::jsonb, 3500.00, 7000.00),
('Lennox', 'XC25', 'XC25-036-230', 'Air Conditioner', 'Lennox XC25 Air Conditioner - 26 SEER, Variable Capacity', 2024, '{"seer": "26", "tons": "2-5", "refrigerant": "R-410A", "stages": "Variable"}'::jsonb, 3400.00, 6800.00),
('Trane', 'XV20i', 'XV20i TruComfort', 'Air Conditioner', 'Trane XV20i Variable Speed Air Conditioner - 22 SEER', 2023, '{"seer": "22", "tons": "2-5", "refrigerant": "R-410A", "compressor": "TruComfort Variable Speed"}'::jsonb, 3200.00, 6400.00),
('Bryant', 'Evolution Extreme', '189BNV', 'Air Conditioner', 'Bryant Evolution Extreme Air Conditioner - 20+ SEER', 2023, '{"seer": "20-21", "tons": "2-5", "refrigerant": "R-410A"}'::jsonb, 3000.00, 6000.00),
('Rheem', 'RA20', 'RA20-036AJN', 'Air Conditioner', 'Rheem Prestige RA20 Air Conditioner - 20 SEER', 2022, '{"seer": "20", "tons": "2-5", "refrigerant": "R-410A", "compressor": "2-Stage Scroll"}'::jsonb, 2800.00, 5600.00),
('Goodman', 'GSXC18', 'GSXC180361', 'Air Conditioner', 'Goodman GSXC18 Air Conditioner - 18 SEER, 2-Stage', 2022, '{"seer": "18", "tons": "2-5", "refrigerant": "R-410A", "stages": "2-Stage"}'::jsonb, 1800.00, 3600.00),
('York', 'YXT', 'YXT18', 'Air Conditioner', 'York Affinity YXT Air Conditioner - 18 SEER', 2021, '{"seer": "18", "tons": "2-5", "refrigerant": "R-410A"}'::jsonb, 2200.00, 4400.00),
('American Standard', 'Platinum 20', 'Platinum 20', 'Air Conditioner', 'American Standard Platinum 20 Air Conditioner - 20 SEER', 2020, '{"seer": "20", "tons": "2-5", "refrigerant": "R-410A"}'::jsonb, 2900.00, 5800.00),
('Ruud', 'RA17', 'RA1736AJ1NA', 'Air Conditioner', 'Ruud Ultra Series RA17 Air Conditioner - 17 SEER', 2019, '{"seer": "17", "tons": "3", "refrigerant": "R-410A"}'::jsonb, 1900.00, 3800.00),
('Amana', 'ASXC18', 'ASXC180601', 'Air Conditioner', 'Amana ASXC18 Air Conditioner - 18 SEER', 2018, '{"seer": "18", "tons": "2-5", "refrigerant": "R-410A"}'::jsonb, 1700.00, 3400.00),

-- Heat Pumps
('Carrier', 'Infinity 25VNA8', '25VNA8', 'Heat Pump', 'Carrier Infinity 25 Heat Pump - 20+ SEER, Variable Speed', 2024, '{"seer": "20+", "hspf": "13", "tons": "2-5", "refrigerant": "R-410A", "compressor": "Greenspeed Intelligence"}'::jsonb, 4000.00, 8000.00),
('Lennox', 'XP25', 'XP25-036-230', 'Heat Pump', 'Lennox XP25 Heat Pump - 23.5 SEER, Variable Capacity', 2024, '{"seer": "23.5", "hspf": "10.6", "tons": "2-5", "refrigerant": "R-410A"}'::jsonb, 3800.00, 7600.00),
('Trane', 'XV19', 'XV19 TruComfort', 'Heat Pump', 'Trane XV19 Variable Speed Heat Pump - 19 SEER', 2023, '{"seer": "19", "hspf": "10", "tons": "2-5", "refrigerant": "R-410A"}'::jsonb, 3600.00, 7200.00),
('Bryant', 'Evolution Extreme 280A', '280ANV', 'Heat Pump', 'Bryant Evolution Extreme Heat Pump - 20 SEER', 2022, '{"seer": "20", "hspf": "10", "tons": "2-5"}'::jsonb, 3500.00, 7000.00),
('Rheem', 'RP20', 'RP20-036AJN', 'Heat Pump', 'Rheem Prestige RP20 Heat Pump - 20 SEER, 2-Stage', 2022, '{"seer": "20", "hspf": "10", "tons": "2-5", "stages": "2-Stage"}'::jsonb, 3200.00, 6400.00),
('York', 'YZT', 'YZT18', 'Heat Pump', 'York Affinity YZT Heat Pump - 18 SEER', 2021, '{"seer": "18", "hspf": "9.5", "tons": "2-5"}'::jsonb, 2800.00, 5600.00),
('Goodman', 'GSZC18', 'GSZC180361', 'Heat Pump', 'Goodman GSZC18 Heat Pump - 18 SEER, 2-Stage', 2020, '{"seer": "18", "hspf": "9.5", "tons": "2-5", "stages": "2-Stage"}'::jsonb, 2400.00, 4800.00),
('American Standard', 'Platinum 20', 'Platinum 20 HP', 'Heat Pump', 'American Standard Platinum 20 Heat Pump - 20 SEER', 2020, '{"seer": "20", "hspf": "10", "tons": "2-5"}'::jsonb, 3400.00, 6800.00),
('Ruud', 'RP17', 'RP1736AJ1NA', 'Heat Pump', 'Ruud Ultra Series RP17 Heat Pump - 17 SEER', 2019, '{"seer": "17", "hspf": "9.5", "tons": "3"}'::jsonb, 2600.00, 5200.00),
('Bosch', 'IDS 2.0', 'IDS Inverter', 'Heat Pump', 'Bosch IDS 2.0 Inverter Ducted Heat Pump - 19 SEER', 2018, '{"seer": "19", "hspf": "10", "tons": "2-5", "type": "Inverter Ducted"}'::jsonb, 3000.00, 6000.00),

-- Ductless Mini-Splits
('Mitsubishi', 'MSZ-FS', 'MSZ-FS09NA', 'Ductless Mini-Split', 'Mitsubishi MSZ-FS Wall-Mounted Mini-Split - 24.6 SEER', 2024, '{"seer": "24.6", "hspf": "12.5", "btu": "9000-18000", "type": "Wall-Mounted", "inverter": true}'::jsonb, 1800.00, 3600.00),
('Daikin', 'Aurora Series', '19 SEER', 'Ductless Mini-Split', 'Daikin Aurora Series Ductless Mini-Split - 19 SEER', 2024, '{"seer": "19", "hspf": "10", "btu": "9000-36000"}'::jsonb, 1600.00, 3200.00),
('Fujitsu', 'Halcyon', 'AOU12RLS3H', 'Ductless Mini-Split', 'Fujitsu Halcyon Ductless Mini-Split - 28 SEER', 2023, '{"seer": "28", "hspf": "12.5", "btu": "12000", "inverter": true}'::jsonb, 1900.00, 3800.00),
('LG', 'Art Cool Gallery', 'LA090HYV1', 'Ductless Mini-Split', 'LG Art Cool Gallery Ductless Mini-Split - 22 SEER', 2023, '{"seer": "22", "hspf": "10", "btu": "9000"}'::jsonb, 1500.00, 3000.00),
('Samsung', 'WindFree', 'AR09TXEAAWKN', 'Ductless Mini-Split', 'Samsung WindFree Ductless Mini-Split - 21 SEER', 2022, '{"seer": "21", "btu": "9000-12000", "features": ["WindFree cooling", "Wi-Fi"]}'::jsonb, 1400.00, 2800.00),

-- Thermostats
('Ecobee', 'SmartThermostat Premium', 'EB-STATE6P-01', 'Thermostat', 'Ecobee SmartThermostat Premium with Voice Control', 2024, '{"type": "Smart WiFi", "voice_control": true, "remote_sensors": true, "display": "Full Color Touchscreen"}'::jsonb, 180.00, 280.00),
('Nest', 'Learning Thermostat', '3rd Gen', 'Thermostat', 'Google Nest Learning Thermostat - 3rd Generation', 2023, '{"type": "Smart WiFi", "learning": true, "remote_control": true}'::jsonb, 160.00, 250.00),
('Honeywell', 'T10 Pro', 'THX321WFS2001W', 'Thermostat', 'Honeywell Home T10 Pro Smart Thermostat', 2023, '{"type": "Smart WiFi", "remote_sensors": true, "geofencing": true}'::jsonb, 140.00, 220.00),
('Carrier', 'Cor', 'TP-WEM01-A', 'Thermostat', 'Carrier Cor WiFi Thermostat - 7-Day Programmable', 2022, '{"type": "Smart WiFi", "programmable": "7-Day", "touch_screen": true}'::jsonb, 150.00, 240.00),
('Emerson', 'Sensi Touch 2', 'ST76', 'Thermostat', 'Emerson Sensi Touch 2 Smart Thermostat', 2021, '{"type": "Smart WiFi", "touch_screen": true, "privacy_mode": true}'::jsonb, 120.00, 200.00),

-- Air Handlers
('Carrier', 'Infinity FV4C', 'FV4CNF004', 'Air Handler', 'Carrier Infinity Variable Speed Air Handler', 2024, '{"cfm": "800-2000", "blower": "Variable Speed ECM", "heating": "Electric Heat Strip Compatible"}'::jsonb, 1200.00, 2400.00),
('Lennox', 'CBX32MV', 'CBX32MV-036', 'Air Handler', 'Lennox CBX32MV Variable Speed Air Handler', 2023, '{"cfm": "1200", "blower": "Variable Speed", "tons": "3"}'::jsonb, 1100.00, 2200.00),
('Trane', 'TAM9', 'TAM9A0C48V41', 'Air Handler', 'Trane TAM9 Hyperion Air Handler - Variable Speed', 2023, '{"cfm": "1600", "blower": "Variable Speed ECM", "tons": "4"}'::jsonb, 1300.00, 2600.00),
('Goodman', 'AVPTC', 'AVPTC48D14', 'Air Handler', 'Goodman AVPTC Variable Speed Air Handler', 2022, '{"cfm": "1600", "blower": "Variable Speed", "tons": "4"}'::jsonb, 700.00, 1400.00)
ON CONFLICT (brand, model_number) DO NOTHING;

-- =====================================================
-- SEED SERVICE AREA ZIP CODES
-- =====================================================

-- Wisconsin Service Areas
INSERT INTO service_areas (
    name,
    center_point,
    radius_miles,
    cities,
    counties,
    active,
    priority,
    travel_time_minutes,
    description,
    notes
) VALUES
-- Walworth County (including Lake Geneva, Delavan)
(
    'Walworth County',
    ST_SetSRID(ST_MakePoint(-88.5434, 42.6769), 4326),
    20.00,
    ARRAY['Lake Geneva', 'Delavan', 'Elkhorn', 'Whitewater', 'Williams Bay', 'Fontana-on-Geneva Lake', 'East Troy', 'Genoa City', 'Sharon', 'Darien', 'Walworth'],
    ARRAY['Walworth'],
    true,
    1,
    20,
    'Primary service area - Walworth County including Lake Geneva and Delavan',
    'Zip codes: 53115, 53121, 53125, 53147, 53184, 53185, 53191, 53120, 53128, 53168, 53190'
),

-- Kenosha County
(
    'Kenosha County',
    ST_SetSRID(ST_MakePoint(-87.8212, 42.5847), 4326),
    20.00,
    ARRAY['Kenosha', 'Pleasant Prairie', 'Bristol', 'Salem Lakes', 'Paddock Lake', 'Twin Lakes', 'Silver Lake'],
    ARRAY['Kenosha'],
    true,
    2,
    35,
    'Kenosha County service area',
    'Zip codes: 53104, 53105, 53114, 53140, 53142, 53143, 53144, 53158, 53170, 53177, 53179, 53181, 53182'
),

-- Rock County (Janesville / Beloit)
(
    'Rock County - Janesville & Beloit',
    ST_SetSRID(ST_MakePoint(-89.0187, 42.6828), 4326),
    20.00,
    ARRAY['Janesville', 'Beloit', 'Milton', 'Edgerton', 'Evansville', 'Clinton', 'Footville'],
    ARRAY['Rock'],
    true,
    2,
    40,
    'Rock County including Janesville and Beloit',
    'Zip codes: 53545, 53546, 53511, 53534, 53536, 53548, 53555, 53563'
),

-- McHenry County, Illinois
(
    'McHenry County, IL',
    ST_SetSRID(ST_MakePoint(-88.4256, 42.3331), 4326),
    25.00,
    ARRAY['Crystal Lake', 'McHenry', 'Cary', 'Algonquin', 'Lake in the Hills', 'Huntley', 'Woodstock', 'Harvard', 'Marengo', 'Richmond'],
    ARRAY['McHenry'],
    true,
    2,
    45,
    'McHenry County, Illinois service area',
    'Zip codes: 60012, 60013, 60014, 60033, 60034, 60050, 60051, 60071, 60097, 60098, 60102, 60142, 60152, 60156'
),

-- Lake County, Illinois
(
    'Lake County, IL',
    ST_SetSRID(ST_MakePoint(-87.8406, 42.3664), 4326),
    25.00,
    ARRAY['Waukegan', 'Gurnee', 'Mundelein', 'Vernon Hills', 'Libertyville', 'Lake Forest', 'Highland Park', 'Buffalo Grove', 'Lincolnshire', 'Round Lake', 'Antioch'],
    ARRAY['Lake'],
    true,
    3,
    50,
    'Lake County, Illinois service area',
    'Zip codes: 60002, 60015, 60020, 60030, 60031, 60044, 60045, 60046, 60047, 60048, 60060, 60061, 60064, 60069, 60073, 60083, 60085, 60087, 60088, 60096'
);

COMMENT ON TABLE communication_templates IS 'Email and SMS templates for customer communication';
COMMENT ON COLUMN equipment.year IS 'Manufacturing year of equipment model';
