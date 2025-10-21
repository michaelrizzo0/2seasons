-- =====================================================
-- Migration: Restore Seed Data (Connor Company, Zipcodes, Equipment)
-- Description: Restore data deleted during database reset
-- Date: 2025-10-15
-- =====================================================

-- =====================================================
-- 1. RESTORE CONNOR COMPANY SUPPLIER
-- =====================================================

INSERT INTO suppliers (
    company_name,
    brand,
    salesperson_name,
    salesperson_phone,
    main_phone,
    website,
    address_line1,
    address_line2,
    city,
    state,
    zip,
    payment_terms,
    notes,
    active,
    preferred
) VALUES (
    'Connor Company',
    'Tempstar',
    NULL,
    NULL,
    '+1 (815) 385-4404',
    'https://www.connorco.com',
    '3918 N Richmond Rd',
    'Ste B',
    'Johnsburg',
    'IL',
    '60051',
    'Net 30',
    'Primary HVAC parts and equipment supplier in McHenry County. Tempstar distributor.',
    TRUE,
    TRUE
)
ON CONFLICT (company_name) DO UPDATE SET
    main_phone = excluded.main_phone,
    address_line1 = excluded.address_line1,
    address_line2 = excluded.address_line2,
    city = excluded.city,
    state = excluded.state,
    zip = excluded.zip,
    website = excluded.website,
    payment_terms = excluded.payment_terms,
    notes = excluded.notes,
    active = excluded.active,
    preferred = excluded.preferred,
    updated_at = NOW();

-- =====================================================
-- 2. RESTORE TEMPSTAR SUPPLIER
-- =====================================================

INSERT INTO suppliers (
    company_name,
    brand,
    website,
    notes,
    active
) VALUES (
    'Tempstar',
    'Tempstar',
    'https://www.tempstar.com',
    'Tempstar manufactures residential and light commercial HVAC equipment. Part of the Carrier family. Known for reliable and affordable heating and cooling solutions.',
    TRUE
)
ON CONFLICT (company_name) DO UPDATE SET
    website = excluded.website,
    notes = excluded.notes,
    updated_at = NOW();

-- =====================================================
-- 3. RESTORE EXTENDED EQUIPMENT CATALOG (2015-2025)
-- =====================================================

-- Tempstar Furnaces
INSERT INTO equipment (
    brand,
    model_number,
    category,
    description,
    specifications,
    cost,
    retail_price,
    notes
)
VALUES
(
    'Tempstar',
    'N9MSB1202122A',
    'furnace',
    'Performance 96 Two-Stage Gas Furnace',
    '{"afue": "96%", "btuh": "120,000", "type": "Gas", "stages": "2-Stage", "blower": "Variable Speed ECM", "warranty": "10 years parts, Lifetime heat exchanger"}'::jsonb,
    2100, 3900, 'Tempstar by Carrier - Reliable performance, excellent warranty'
),
(
    'Tempstar',
    'N9MSE1001622A',
    'furnace',
    'Performance 95 Single-Stage Gas Furnace',
    '{"afue": "95%", "btuh": "100,000", "type": "Gas", "stages": "Single-Stage", "blower": "PSC", "warranty": "10 years parts"}'::jsonb,
    1600, 2900, 'Value-oriented furnace with solid efficiency ratings'
),
(
    'Tempstar',
    'N80ESU0751714',
    'furnace',
    'Deluxe 80 Single-Stage Gas Furnace',
    '{"afue": "80%", "btuh": "75,000", "type": "Gas", "stages": "Single-Stage", "blower": "PSC", "warranty": "10 years parts"}'::jsonb,
    1200, 2200, 'Budget-friendly option for replacement installations'
)
ON CONFLICT (brand, model_number) DO UPDATE SET
    description = excluded.description,
    specifications = excluded.specifications,
    cost = excluded.cost,
    retail_price = excluded.retail_price,
    notes = excluded.notes,
    updated_at = NOW();

-- Tempstar Air Conditioners
INSERT INTO equipment (
    brand,
    model_number,
    category,
    description,
    specifications,
    cost,
    retail_price,
    notes
)
VALUES
(
    'Tempstar', 'NXA624GKA', 'ac', 'Performance 16 Central Air Conditioner',
    '{"seer": "16", "seer2": "15.2", "tonnage": "2-5 tons", "stages": "Single-Stage", "compressor": "Scroll", "warranty": "10 years parts"}'::jsonb,
    1900, 3400, 'Efficient cooling with quiet operation. Energy Star certified.'
),
(
    'Tempstar', 'NXA418GKA', 'ac', 'Performance 14 Central Air Conditioner',
    '{"seer": "14.5", "seer2": "14", "tonnage": "1.5-5 tons", "stages": "Single-Stage", "compressor": "Scroll", "warranty": "10 years parts"}'::jsonb,
    1500, 2700, 'Meets minimum efficiency standards, cost-effective replacement'
)
ON CONFLICT (brand, model_number) DO UPDATE SET
    description = excluded.description,
    specifications = excluded.specifications,
    cost = excluded.cost,
    retail_price = excluded.retail_price,
    notes = excluded.notes,
    updated_at = NOW();

-- Tempstar Heat Pumps
INSERT INTO equipment (
    brand,
    model_number,
    category,
    description,
    specifications,
    cost,
    retail_price,
    notes
)
VALUES
(
    'Tempstar', 'NXH518GKA', 'heat_pump', 'Performance 17 Heat Pump',
    '{"seer": "17", "seer2": "16.5", "hspf": "9.5", "hspf2": "8.8", "tonnage": "2-5 tons", "stages": "Single-Stage", "compressor": "Scroll", "warranty": "10 years parts"}'::jsonb,
    2200, 3900, 'Year-round comfort with heating and cooling capability'
)
ON CONFLICT (brand, model_number) DO UPDATE SET
    description = excluded.description,
    specifications = excluded.specifications,
    cost = excluded.cost,
    retail_price = excluded.retail_price,
    notes = excluded.notes,
    updated_at = NOW();

-- Water Heaters (Tankless)
INSERT INTO equipment (
    brand,
    model_number,
    category,
    description,
    specifications,
    cost,
    retail_price,
    notes
)
VALUES
(
    'Rinnai',
    'RU199iN',
    'water_heater',
    'Ultra Series Tankless Water Heater - Natural Gas',
    '{"type": "Tankless", "fuel": "Natural Gas", "flow_rate": "11 GPM", "uef": "0.96", "max_btuh": "199,000", "warranty": "12 years heat exchanger, 5 years parts"}'::jsonb,
    1800, 2900, 'Endless hot water, Wi-Fi enabled, 96% efficiency'
),
(
    'Rinnai',
    'RU160iN',
    'water_heater',
    'Sensei Series Tankless Water Heater - Natural Gas',
    '{"type": "Tankless", "fuel": "Natural Gas", "flow_rate": "9 GPM", "uef": "0.95", "max_btuh": "160,000", "warranty": "12 years heat exchanger, 5 years parts"}'::jsonb,
    1500, 2400, 'Smart recirculation, voice control compatible'
),
(
    'Navien',
    'NPE-240A2',
    'water_heater',
    'Premium Condensing Tankless - Natural Gas',
    '{"type": "Tankless Condensing", "fuel": "Natural Gas", "flow_rate": "10.1 GPM", "uef": "0.97", "max_btuh": "199,900", "warranty": "15 years heat exchanger, 5 years parts"}'::jsonb,
    1700, 2700, 'Industry-leading warranty, NaviLink WiFi included'
),
(
    'Rheem',
    'RTGH-95DVLN',
    'water_heater',
    'Mid-Efficiency Indoor Tankless - Natural Gas',
    '{"type": "Tankless", "fuel": "Natural Gas", "flow_rate": "9.5 GPM", "uef": "0.82", "max_btuh": "199,000", "warranty": "12 years heat exchanger, 5 years parts"}'::jsonb,
    1300, 2100, 'Low NOx emissions, EcoNet smart monitoring'
)
ON CONFLICT (brand, model_number) DO UPDATE SET
    description = excluded.description,
    specifications = excluded.specifications,
    cost = excluded.cost,
    retail_price = excluded.retail_price,
    notes = excluded.notes,
    updated_at = NOW();

-- Water Heaters (Tank)
INSERT INTO equipment (
    brand,
    model_number,
    category,
    description,
    specifications,
    cost,
    retail_price,
    notes
)
VALUES
(
    'A.O. Smith',
    'GPVX-50L',
    'water_heater',
    'ProMax High Efficiency Power Vent Gas 50 Gallon',
    '{"type": "Tank", "fuel": "Natural Gas", "capacity": "50 gallons", "fhr": "90 gallons", "uef": "0.67", "recovery": "50 GPH", "warranty": "6 years"}'::jsonb,
    850, 1400, 'Power direct vent, commercial-grade anode rod'
),
(
    'Rheem',
    'XE50T10H45U0',
    'water_heater',
    'Performance Platinum Hybrid Electric 50 Gallon',
    '{"type": "Hybrid Heat Pump", "fuel": "Electric", "capacity": "50 gallons", "fhr": "73 gallons", "uef": "3.75", "warranty": "10 years tank, 10 years parts"}'::jsonb,
    1400, 2200, 'Up to $550/year energy savings, Wi-Fi module included'
),
(
    'Bradford White',
    'RG250T6N',
    'water_heater',
    'Atmospheric Vent Gas Water Heater 50 Gallon',
    '{"type": "Tank", "fuel": "Natural Gas", "capacity": "50 gallons", "fhr": "79 gallons", "uef": "0.60", "recovery": "41 GPH", "warranty": "6 years"}'::jsonb,
    650, 1100, 'Vitraglas tank lining, Hydrojet Total Performance System'
)
ON CONFLICT (brand, model_number) DO UPDATE SET
    description = excluded.description,
    specifications = excluded.specifications,
    cost = excluded.cost,
    retail_price = excluded.retail_price,
    notes = excluded.notes,
    updated_at = NOW();

-- Thermostats
INSERT INTO equipment (
    brand,
    model_number,
    category,
    description,
    specifications,
    cost,
    retail_price,
    notes
)
VALUES
(
    'Ecobee',
    'EB-STATE6L-01',
    'thermostat',
    'SmartThermostat Premium with Voice Control',
    '{"connectivity": "Wi-Fi, Bluetooth", "display": "3.5 inch Color Touchscreen", "compatibility": "Most HVAC systems", "sensors": "SmartSensor included", "voice": "Alexa Built-in", "warranty": "3 years"}'::jsonb,
    200, 350, 'Built-in air quality monitor, occupancy sensing'
),
(
    'Ecobee', 'EB-STATE5E-01', 'thermostat', 'Ecobee3 Lite SmartThermostat',
    '{"connectivity": "Wi-Fi", "display": "3.5 inch Touchscreen", "compatibility": "Most HVAC systems", "sensors": "Optional SmartSensor", "warranty": "3 years"}'::jsonb,
    120, 200, 'Budget-friendly smart option, works with Alexa/Google/HomeKit'
)
ON CONFLICT (brand, model_number) DO UPDATE SET
    description = excluded.description,
    specifications = excluded.specifications,
    cost = excluded.cost,
    retail_price = excluded.retail_price,
    notes = excluded.notes,
    updated_at = NOW();

-- Humidifiers
INSERT INTO equipment (
    brand,
    model_number,
    category,
    description,
    specifications,
    cost,
    retail_price,
    notes
)
VALUES
(
    'Aprilaire', '600', 'humidifier', 'Whole House Humidifier - Bypass',
    '{"coverage": "5,000 sq ft", "output": "17 GPD", "type": "Bypass Evaporative", "installation": "Bypass", "warranty": "5 years"}'::jsonb,
    280, 480, 'Automatic digital control, outdoor sensor capable'
),
(
    'Aprilaire', '700', 'humidifier', 'Whole House Humidifier - Fan Powered',
    '{"coverage": "4,200 sq ft", "output": "18 GPD", "type": "Fan Powered Evaporative", "installation": "Power", "warranty": "5 years"}'::jsonb,
    380, 650, 'Built-in fan for better distribution, digital control'
)
ON CONFLICT (brand, model_number) DO UPDATE SET
    description = excluded.description,
    specifications = excluded.specifications,
    cost = excluded.cost,
    retail_price = excluded.retail_price,
    notes = excluded.notes,
    updated_at = NOW();

-- Historical Equipment (2015-2020)
INSERT INTO equipment (
    brand,
    model_number,
    category,
    description,
    specifications,
    cost,
    retail_price,
    notes
)
VALUES
(
    'Carrier',
    '59MN7A080E21-20',
    'furnace',
    'Performance 96 Two-Stage Gas Furnace (2018 Model)',
    '{"afue": "96%", "btuh": "80,000", "type": "Gas", "stages": "2-Stage", "blower": "Variable Speed", "warranty": "10 years parts", "year": "2018"}'::jsonb,
    1900, 3500, 'Discontinued - Parts still available. Common replacement unit.'
),
(
    'Trane', 'XR14', 'ac', 'XR Series Air Conditioner (2017 Legacy)',
    '{"seer": "14.5", "tonnage": "2-5 tons", "stages": "Single-Stage", "compressor": "Scroll", "warranty": "10 years parts", "year": "2017"}'::jsonb,
    1600, 2900, 'Legacy model - Replacement parts available through 2027'
),
(
    'Lennox', 'ML296V', 'furnace', 'Merit Series 96% AFUE Gas Furnace (2016)',
    '{"afue": "96%", "btuh": "60,000-120,000", "type": "Gas", "stages": "2-Stage", "blower": "Variable Speed", "warranty": "10 years parts", "year": "2016"}'::jsonb,
    2000, 3700, 'Widely installed 2016-2019, common service calls'
),
(
    'Rheem',
    'RTEX-13',
    'water_heater',
    'Tankless Electric Water Heater 13kW (2015 Legacy)',
    '{"type": "Tankless", "fuel": "Electric", "flow_rate": "2 GPM", "power": "13 kW", "warranty": "5 years parts", "year": "2015"}'::jsonb,
    300, 500, 'Point-of-use application, still serviced'
)
ON CONFLICT (brand, model_number) DO UPDATE SET
    description = excluded.description,
    specifications = excluded.specifications,
    cost = excluded.cost,
    retail_price = excluded.retail_price,
    notes = excluded.notes,
    updated_at = NOW();

-- Parts and Filters
INSERT INTO equipment (
    brand,
    model_number,
    part_number,
    category,
    description,
    specifications,
    cost,
    retail_price,
    notes
)
VALUES
(
    'Filtrete',
    'MPR2200',
    'FLT-2200-20X25X1',
    'parts',
    'Filtrete Healthy Living Elite Allergen 20x25x1',
    '{"size": "20x25x1", "merv": "13", "mpr": "2200", "type": "Pleated", "lifespan": "3 months"}'::jsonb,
    18, 35, 'Captures bacteria, viruses, and allergens. 3M technology.'
),
(
    'Honeywell',
    'FC100A1037',
    'FC100A1037',
    'parts',
    'Honeywell Media Air Filter 20x25x4 MERV 11',
    '{"size": "20x25x4", "merv": "11", "type": "Media Filter", "lifespan": "12 months"}'::jsonb,
    35, 65, 'One-year filter life, high-efficiency pleated media'
),
(
    'Aprilaire',
    '213',
    'APR-213',
    'parts',
    'Aprilaire 213 Air Filter 20x25x4 MERV 13',
    '{"size": "20x25x4", "merv": "13", "type": "Media Filter", "lifespan": "12 months"}'::jsonb,
    42, 75, 'Traps pollen, mold spores, dust. Fits Aprilaire Model 2210'
),
(
    'White-Rodgers',
    '50A55-843',
    '50A55-843',
    'parts',
    'Universal Silicon Carbide Igniter',
    '{"type": "Hot Surface Igniter", "voltage": "120V", "compatibility": "Most gas furnaces", "warranty": "1 year"}'::jsonb,
    25, 65, 'Replacement igniter for Carrier, Bryant, Payne, Tempstar'
),
(
    'Copeland',
    'CR22K6-PFV-875',
    'CR22K6-PFV-875',
    'parts',
    'Scroll Compressor 2 Ton R-410A',
    '{"tonnage": "2 ton", "refrigerant": "R-410A", "voltage": "208-230V/1/60", "type": "Scroll", "warranty": "5 years"}'::jsonb,
    420, 750, 'OEM replacement compressor, industry standard'
)
ON CONFLICT (brand, model_number) DO UPDATE SET
    part_number = excluded.part_number,
    description = excluded.description,
    specifications = excluded.specifications,
    cost = excluded.cost,
    retail_price = excluded.retail_price,
    notes = excluded.notes,
    updated_at = NOW();

-- =====================================================
-- 4. RESTORE APPROVED ZIPCODES
-- =====================================================

INSERT INTO approved_zips (zip, city, state, county, active, notes)
VALUES
-- Additional Walworth County zips (beyond the original 10)
('53128', 'Genoa City', 'WI', 'Walworth', TRUE, 'Walworth County'),
('53149', 'Lyons', 'WI', 'Walworth', TRUE, 'Walworth County'),
('53170', 'Pell Lake', 'WI', 'Walworth', TRUE, 'Walworth County'),
('53181', 'Sharon', 'WI', 'Walworth', TRUE, 'Walworth County'),
('53190', 'Whitewater', 'WI', 'Walworth', TRUE, 'Walworth County'),
('53192', 'Zenda', 'WI', 'Walworth', TRUE, 'Walworth County'),

-- Kenosha County, WI
('53104', 'Bristol', 'WI', 'Kenosha', TRUE, 'Kenosha County service area'),
('53140', 'Kenosha', 'WI', 'Kenosha', TRUE, 'Kenosha'),
('53141', 'Kenosha', 'WI', 'Kenosha', TRUE, 'Kenosha'),
('53142', 'Kenosha', 'WI', 'Kenosha', TRUE, 'Kenosha'),
('53143', 'Kenosha', 'WI', 'Kenosha', TRUE, 'Kenosha'),
('53144', 'Kenosha', 'WI', 'Kenosha', TRUE, 'Kenosha'),
('53158', 'Pleasant Prairie', 'WI', 'Kenosha', TRUE, 'Kenosha County'),
('53179', 'Salem', 'WI', 'Kenosha', TRUE, 'Kenosha County'),
('53185', 'Somers', 'WI', 'Kenosha', TRUE, 'Kenosha County'),
('53194', 'Trevor', 'WI', 'Kenosha', TRUE, 'Kenosha County'),
('53195', 'Twin Lakes', 'WI', 'Kenosha', TRUE, 'Kenosha County'),

-- McHenry County, IL (Connor Company location)
('60012', 'Crystal Lake', 'IL', 'McHenry', TRUE, 'McHenry County - Primary'),
('60013', 'Cary', 'IL', 'McHenry', TRUE, 'McHenry County'),
('60033', 'Harvard', 'IL', 'McHenry', TRUE, 'McHenry County'),
('60050', 'McHenry', 'IL', 'McHenry', TRUE, 'McHenry - Primary service area'),
(
    '60051',
    'Johnsburg',
    'IL',
    'McHenry',
    TRUE,
    'McHenry County - Connor Company location'
),
('60071', 'Richmond', 'IL', 'McHenry', TRUE, 'McHenry County'),
('60081', 'Spring Grove', 'IL', 'McHenry', TRUE, 'McHenry County'),
('60098', 'Woodstock', 'IL', 'McHenry', TRUE, 'McHenry County seat'),
('60142', 'Huntley', 'IL', 'McHenry', TRUE, 'McHenry County'),
('60152', 'Marengo', 'IL', 'McHenry', TRUE, 'McHenry County')
ON CONFLICT (zip, state) DO UPDATE SET
    city = excluded.city,
    county = excluded.county,
    active = excluded.active,
    notes = excluded.notes;

-- =====================================================
-- 5. VERIFY RESTORATION
-- =====================================================

DO $$
DECLARE
  v_supplier_count INTEGER;
  v_equipment_count INTEGER;
  v_zipcode_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_supplier_count FROM suppliers WHERE company_name IN ('Connor Company', 'Tempstar');
  SELECT COUNT(*) INTO v_equipment_count FROM equipment WHERE brand IN ('Tempstar', 'Rinnai', 'Navien', 'Ecobee');
  SELECT COUNT(*) INTO v_zipcode_count FROM approved_zips;

  RAISE NOTICE '========================================';
  RAISE NOTICE 'Seed Data Restoration Complete';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Suppliers Restored:';
  RAISE NOTICE '  ✓ Connor Company (Johnsburg, IL)';
  RAISE NOTICE '  ✓ Tempstar';
  RAISE NOTICE '  Total suppliers: %', v_supplier_count;
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Equipment Catalog (2015-2025):';
  RAISE NOTICE '  ✓ Tempstar Furnaces, ACs, Heat Pumps';
  RAISE NOTICE '  ✓ Water Heaters (Rinnai, Navien, Rheem, etc.)';
  RAISE NOTICE '  ✓ Thermostats (Ecobee)';
  RAISE NOTICE '  ✓ Humidifiers (Aprilaire)';
  RAISE NOTICE '  ✓ Historical Equipment (2015-2020)';
  RAISE NOTICE '  ✓ Air Filters & Parts';
  RAISE NOTICE '  Total equipment items: %', v_equipment_count;
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Service Area Zipcodes:';
  RAISE NOTICE '  ✓ Walworth County, WI';
  RAISE NOTICE '  ✓ Kenosha County, WI';
  RAISE NOTICE '  ✓ McHenry County, IL (Connor Co location)';
  RAISE NOTICE '  Total zipcodes: %', v_zipcode_count;
  RAISE NOTICE '========================================';
END $$;
