-- Add Tempstar as a supplier
-- Migration to insert Tempstar HVAC supplier data

INSERT INTO suppliers (
  company_name,
  brand,
  website,
  main_phone,
  main_email,
  address_line1,
  city,
  state,
  zip,
  payment_terms,
  notes,
  created_at,
  updated_at
)
VALUES (
  'Tempstar',
  'Tempstar',
  'https://www.tempstar.com',
  '+1 (800) 448-5872',
  'info@tempstar.com',
  '7310 W Morris St',
  'Indianapolis',
  'IN',
  '46231',
  'Net 30',
  'Tempstar manufactures residential and light commercial HVAC equipment. Part of the United Technologies family. Known for reliable and affordable heating and cooling solutions.',
  NOW(),
  NOW()
)
ON CONFLICT (company_name) DO UPDATE SET
  brand = EXCLUDED.brand,
  website = EXCLUDED.website,
  main_phone = EXCLUDED.main_phone,
  main_email = EXCLUDED.main_email,
  address_line1 = EXCLUDED.address_line1,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  zip = EXCLUDED.zip,
  payment_terms = EXCLUDED.payment_terms,
  notes = EXCLUDED.notes,
  updated_at = NOW();
