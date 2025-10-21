-- Add Tempstar as a supplier
-- Migration to insert Tempstar HVAC supplier data

INSERT INTO suppliers (
    company_name,
    brand,
    main_phone,
    main_email,
    address_line1,
    city,
    state,
    zip,
    website,
    notes,
    created_at,
    updated_at
)
SELECT
    'Tempstar',
    'Tempstar',
    '+1 (800) 448-5872',
    'info@tempstar.com',
    '7310 W Morris St',
    'Indianapolis',
    'IN',
    '46231',
    'https://www.tempstar.com',
    'Tempstar manufactures residential and light commercial HVAC equipment. Part of the United Technologies family. Known for reliable and affordable heating and cooling solutions. Payment Terms: Net 30',
    NOW(),
    NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM suppliers WHERE company_name = 'Tempstar'
);
