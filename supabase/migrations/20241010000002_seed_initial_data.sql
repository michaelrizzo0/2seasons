-- =====================================================
-- Migration: Seed Initial Data
-- Description: Creates admin user, test customer, technician, and approved ZIPs
-- =====================================================

-- Create default admin user (password: Seasons!2025)
-- Password hash generated with bcrypt rounds=12
INSERT INTO employees (
    first_name,
    last_name,
    email,
    phone,
    position,
    password_hash,
    active
) VALUES (
    'Admin',
    'User',
    'admin@2seasons.com',
    '+15551234567',
    'admin',
    '$2b$12$8EV9nSMS1gV2Loh0zJTu2.J7lzT8u0GtrcXomMPOYdAvl2bRfrZYG',
    TRUE
)
ON CONFLICT (email) DO UPDATE SET
    password_hash = excluded.password_hash,
    active = TRUE;

-- Create test customer
INSERT INTO customers (
    first_name,
    last_name,
    email,
    phone,
    opted_in_email,
    opted_in_sms
) VALUES (
    'John',
    'Smith',
    'john.smith@example.com',
    '+15551234568',
    TRUE,
    TRUE
)
ON CONFLICT ON CONSTRAINT unique_customer_email DO UPDATE SET
    first_name = excluded.first_name;

-- Get customer ID and create address
DO $$
DECLARE
  v_customer_id UUID;
BEGIN
  SELECT id INTO v_customer_id
  FROM customers
  WHERE email = 'john.smith@example.com';

  -- Create test address
  IF v_customer_id IS NOT NULL THEN
    INSERT INTO addresses (
      customer_id,
      line1,
      city,
      state,
      zip,
      is_primary,
      lat,
      lng
    ) VALUES (
      v_customer_id,
      '123 Main Street',
      'Lake Geneva',
      'WI',
      '53147',
      TRUE,
      42.5917,
      -88.4334
    )
    ON CONFLICT DO NOTHING;
  END IF;
END $$;

-- Create test technician
INSERT INTO technicians (
    first_name,
    last_name,
    email,
    phone,
    role,
    active,
    skills
) VALUES (
    'Mike',
    'Johnson',
    'mike.johnson@2seasons.com',
    '+15559876543',
    'lead_technician',
    TRUE,
    ARRAY['heating', 'cooling', 'installation']::TEXT []
)
ON CONFLICT (email) DO NOTHING;

-- Create approved ZIP codes for Lake Geneva area
INSERT INTO approved_zips (zip, city, state, active)
VALUES
('53147', 'Lake Geneva', 'WI', TRUE),
('53115', 'Delavan', 'WI', TRUE),
('53125', 'Fontana', 'WI', TRUE),
('53120', 'East Troy', 'WI', TRUE),
('53182', 'Walworth', 'WI', TRUE),
('53168', 'Twin Lakes', 'WI', TRUE),
('53184', 'Williams Bay', 'WI', TRUE),
('53121', 'Elkhorn', 'WI', TRUE),
('53128', 'Genoa City', 'WI', TRUE),
('53126', 'Fontana-on-Geneva Lake', 'WI', TRUE)
ON CONFLICT (zip, state) DO NOTHING;

-- Create a service area for Lake Geneva region
INSERT INTO service_areas (
    name,
    center_point,
    radius_miles,
    cities,
    counties,
    active,
    priority,
    travel_time_minutes,
    description
) VALUES (
    'Lake Geneva Region',
    ST_SETSRID(ST_MAKEPOINT(-88.4334, 42.5917), 4326)::GEOGRAPHY,
    25.0,
    ARRAY[
        'Lake Geneva',
        'Delavan',
        'Fontana',
        'Williams Bay',
        'East Troy',
        'Elkhorn'
    ]::TEXT [],
    ARRAY['Walworth']::TEXT [],
    TRUE,
    1,
    30,
    'Primary service area covering Lake Geneva and surrounding communities'
)
ON CONFLICT DO NOTHING;
