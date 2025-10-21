-- Migration: Service Areas and Suppliers
-- Date: 2024-10-14
-- Purpose: Add approved service area zip codes and Connor Company supplier

-- ============================================================================
-- SERVICE AREA ZIP CODES
-- ============================================================================

-- Walworth County, WI
INSERT INTO service_areas (
    zip_code, city, state, county, is_active, notes
) VALUES
('53101', 'Bassett', 'WI', 'Kenosha', true, 'Near Lake Geneva area'),
('53104', 'Bristol', 'WI', 'Kenosha', true, 'Kenosha County service area'),
('53105', 'Burlington', 'WI', 'Racine', true, 'Near Walworth County'),
('53115', 'Delavan', 'WI', 'Walworth', true, 'Delavan - Primary service area'),
('53118', 'Dousman', 'WI', 'Waukesha', true, 'Extended service area'),
('53120', 'East Troy', 'WI', 'Walworth', true, 'Walworth County'),
('53121', 'Elkhorn', 'WI', 'Walworth', true, 'Walworth County seat'),
('53125', 'Fontana', 'WI', 'Walworth', true, 'Lake Geneva area'),
('53128', 'Genoa City', 'WI', 'Walworth', true, 'Walworth County'),
(
    '53147',
    'Lake Geneva',
    'WI',
    'Walworth',
    true,
    'Lake Geneva - Primary service area'
),
('53149', 'Lyons', 'WI', 'Walworth', true, 'Walworth County'),
('53167', 'Mukwonago', 'WI', 'Waukesha', true, 'Near Walworth County'),
('53168', 'North Prairie', 'WI', 'Waukesha', true, 'Extended service area'),
('53170', 'Pell Lake', 'WI', 'Walworth', true, 'Walworth County'),
('53181', 'Sharon', 'WI', 'Walworth', true, 'Walworth County'),
('53182', 'Silver Lake', 'WI', 'Kenosha', true, 'Near Walworth County'),
('53184', 'Springfield', 'WI', 'Walworth', true, 'Walworth County'),
('53190', 'Whitewater', 'WI', 'Walworth', true, 'Walworth County'),
('53191', 'Williams Bay', 'WI', 'Walworth', true, 'Lake Geneva area'),
('53192', 'Zenda', 'WI', 'Walworth', true, 'Walworth County'),

-- Kenosha County, WI
('53040', 'Kenosha', 'WI', 'Kenosha', true, 'Kenosha - Primary service area'),
('53041', 'Kenosha', 'WI', 'Kenosha', true, 'Kenosha'),
('53042', 'Kenosha', 'WI', 'Kenosha', true, 'Kenosha'),
('53043', 'Kenosha', 'WI', 'Kenosha', true, 'Kenosha'),
('53044', 'Kenosha', 'WI', 'Kenosha', true, 'Kenosha'),
('53140', 'Kenosha', 'WI', 'Kenosha', true, 'Kenosha'),
('53141', 'Kenosha', 'WI', 'Kenosha', true, 'Kenosha'),
('53142', 'Kenosha', 'WI', 'Kenosha', true, 'Kenosha'),
('53143', 'Kenosha', 'WI', 'Kenosha', true, 'Kenosha'),
('53144', 'Kenosha', 'WI', 'Kenosha', true, 'Kenosha'),
('53158', 'Pleasant Prairie', 'WI', 'Kenosha', true, 'Kenosha County'),
('53179', 'Salem', 'WI', 'Kenosha', true, 'Kenosha County'),
('53185', 'Somers', 'WI', 'Kenosha', true, 'Kenosha County'),
('53194', 'Trevor', 'WI', 'Kenosha', true, 'Kenosha County'),
('53195', 'Twin Lakes', 'WI', 'Kenosha', true, 'Kenosha County'),

-- Rock County, WI (Janesville/Beloit area)
('53511', 'Afton', 'WI', 'Rock', true, 'Rock County'),
('53520', 'Beloit', 'WI', 'Rock', true, 'Beloit - Primary service area'),
('53521', 'Beloit', 'WI', 'Rock', true, 'Beloit'),
('53522', 'Beloit', 'WI', 'Rock', true, 'Beloit'),
('53523', 'Brodhead', 'WI', 'Green', true, 'Near Rock County'),
('53530', 'Clinton', 'WI', 'Rock', true, 'Rock County'),
('53534', 'Edgerton', 'WI', 'Rock', true, 'Rock County'),
('53538', 'Evansville', 'WI', 'Rock', true, 'Rock County'),
(
    '53545',
    'Janesville',
    'WI',
    'Rock',
    true,
    'Janesville - Primary service area'
),
('53546', 'Janesville', 'WI', 'Rock', true, 'Janesville'),
('53547', 'Janesville', 'WI', 'Rock', true, 'Janesville'),
('53548', 'Janesville', 'WI', 'Rock', true, 'Janesville'),
('53549', 'Jefferson', 'WI', 'Jefferson', true, 'Near Rock County'),
('53550', 'Footville', 'WI', 'Rock', true, 'Rock County'),
('53555', 'Milton', 'WI', 'Rock', true, 'Rock County'),
('53563', 'Orfordville', 'WI', 'Rock', true, 'Rock County'),

-- McHenry County, IL
('60001', 'Alden', 'IL', 'McHenry', true, 'McHenry County'),
('60012', 'Crystal Lake', 'IL', 'McHenry', true, 'McHenry County - Primary'),
('60013', 'Cary', 'IL', 'McHenry', true, 'McHenry County'),
('60014', 'Crystal Lake', 'IL', 'McHenry', true, 'Crystal Lake'),
('60033', 'Harvard', 'IL', 'McHenry', true, 'McHenry County'),
('60034', 'Hebron', 'IL', 'McHenry', true, 'McHenry County'),
('60050', 'McHenry', 'IL', 'McHenry', true, 'McHenry - Primary service area'),
(
    '60051',
    'Johnsburg',
    'IL',
    'McHenry',
    true,
    'McHenry County - Connor Company location'
),
('60071', 'Richmond', 'IL', 'McHenry', true, 'McHenry County'),
('60081', 'Spring Grove', 'IL', 'McHenry', true, 'McHenry County'),
('60097', 'Wonder Lake', 'IL', 'McHenry', true, 'McHenry County'),
('60098', 'Woodstock', 'IL', 'McHenry', true, 'McHenry County seat'),
('60102', 'Algonquin', 'IL', 'McHenry', true, 'McHenry County border'),
('60142', 'Huntley', 'IL', 'McHenry', true, 'McHenry County'),
('60152', 'Marengo', 'IL', 'McHenry', true, 'McHenry County'),
('60156', 'Lake in the Hills', 'IL', 'McHenry', true, 'McHenry County'),

-- Lake County, IL
('60002', 'Antioch', 'IL', 'Lake', true, 'Lake County'),
('60010', 'Barrington', 'IL', 'Lake', true, 'Lake County border'),
('60015', 'Deerfield', 'IL', 'Lake', true, 'Lake County'),
('60020', 'Fox Lake', 'IL', 'Lake', true, 'Lake County'),
('60030', 'Grayslake', 'IL', 'Lake', true, 'Lake County'),
('60031', 'Gurnee', 'IL', 'Lake', true, 'Lake County'),
('60035', 'Highland Park', 'IL', 'Lake', true, 'Lake County'),
('60040', 'Highwood', 'IL', 'Lake', true, 'Lake County'),
('60044', 'Lake Bluff', 'IL', 'Lake', true, 'Lake County'),
('60045', 'Lake Forest', 'IL', 'Lake', true, 'Lake County'),
('60046', 'Lake Villa', 'IL', 'Lake', true, 'Lake County'),
('60047', 'Lake Zurich', 'IL', 'Lake', true, 'Lake County'),
('60048', 'Libertyville', 'IL', 'Lake', true, 'Lake County'),
('60060', 'Mundelein', 'IL', 'Lake', true, 'Lake County'),
('60061', 'Vernon Hills', 'IL', 'Lake', true, 'Lake County'),
('60064', 'North Chicago', 'IL', 'Lake', true, 'Lake County'),
('60073', 'Round Lake', 'IL', 'Lake', true, 'Lake County'),
('60083', 'Wadsworth', 'IL', 'Lake', true, 'Lake County'),
('60084', 'Wauconda', 'IL', 'Lake', true, 'Lake County'),
('60085', 'Waukegan', 'IL', 'Lake', true, 'Lake County seat'),
('60087', 'Waukegan', 'IL', 'Lake', true, 'Lake County'),
('60088', 'Great Lakes', 'IL', 'Lake', true, 'Lake County'),
('60089', 'Buffalo Grove', 'IL', 'Lake', true, 'Lake County'),
('60096', 'Winthrop Harbor', 'IL', 'Lake', true, 'Lake County'),
('60099', 'Zion', 'IL', 'Lake', true, 'Lake County')

ON CONFLICT (zip_code) DO UPDATE SET
    is_active = excluded.is_active,
    notes = excluded.notes,
    updated_at = NOW();

-- ============================================================================
-- CONNOR COMPANY SUPPLIER
-- ============================================================================

-- Insert Connor Company as supplier
INSERT INTO suppliers (
    name,
    contact_name,
    email,
    phone,
    address_line1,
    address_line2,
    city,
    state,
    zip_code,
    country,
    website,
    business_hours,
    supplier_type,
    is_active,
    payment_terms,
    notes,
    created_at,
    updated_at
) VALUES (
    'Connor Company',
    null,
    null,
    '+1 (815) 385-4404',
    '3918 N Richmond Rd',
    'Ste B',
    'Johnsburg',
    'IL',
    '60051',
    'United States',
    'https://www.connorco.com',
    'M-F 7:00 AM - 4:30 PM, Saturday and Sunday closed',
    'HVAC',
    true,
    'Net 30',
    'Primary HVAC parts and equipment supplier in McHenry County',
    NOW(),
    NOW()
)
ON CONFLICT (name) DO UPDATE SET
    phone = excluded.phone,
    address_line1 = excluded.address_line1,
    address_line2 = excluded.address_line2,
    city = excluded.city,
    state = excluded.state,
    zip_code = excluded.zip_code,
    website = excluded.website,
    business_hours = excluded.business_hours,
    is_active = excluded.is_active,
    updated_at = NOW();

-- ============================================================================
-- SERVICE AREA STATISTICS UPDATE
-- ============================================================================

-- Create function to get service area coverage statistics
CREATE OR REPLACE FUNCTION GET_SERVICE_AREA_STATS()
RETURNS TABLE (
    total_zip_codes BIGINT,
    active_zip_codes BIGINT,
    states_covered BIGINT,
    counties_covered BIGINT,
    cities_covered BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*)::BIGINT as total_zip_codes,
    COUNT(*) FILTER (WHERE is_active = true)::BIGINT as active_zip_codes,
    COUNT(DISTINCT state)::BIGINT as states_covered,
    COUNT(DISTINCT county)::BIGINT as counties_covered,
    COUNT(DISTINCT city)::BIGINT as cities_covered
  FROM service_areas;
END;
$$ LANGUAGE plpgsql;

-- Create function to check if zip code is in service area
CREATE OR REPLACE FUNCTION IS_ZIP_CODE_SERVICED(p_zip_code VARCHAR(10))
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM service_areas
    WHERE zip_code = p_zip_code
    AND is_active = true
  );
END;
$$ LANGUAGE plpgsql;

-- Create index for faster zip code lookups
CREATE INDEX IF NOT EXISTS idx_service_areas_active
ON service_areas (zip_code) WHERE is_active = true;

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON FUNCTION GET_SERVICE_AREA_STATS IS 'Returns statistics about service area coverage';
COMMENT ON FUNCTION IS_ZIP_CODE_SERVICED IS 'Checks if a zip code is in active service area';

-- ============================================================================
-- COMPLETION LOG
-- ============================================================================

DO $$
DECLARE
  v_stats RECORD;
BEGIN
  SELECT * INTO v_stats FROM get_service_area_stats();

  RAISE NOTICE '========================================';
  RAISE NOTICE 'Service Areas and Suppliers Complete';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Service Area Coverage:';
  RAISE NOTICE '  Total Zip Codes: %', v_stats.total_zip_codes;
  RAISE NOTICE '  Active Zip Codes: %', v_stats.active_zip_codes;
  RAISE NOTICE '  States Covered: % (WI, IL)', v_stats.states_covered;
  RAISE NOTICE '  Counties Covered: %', v_stats.counties_covered;
  RAISE NOTICE '  Cities Covered: %', v_stats.cities_covered;
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Primary Service Areas:';
  RAISE NOTICE '  ✓ Walworth County, WI';
  RAISE NOTICE '  ✓ Lake Geneva, WI';
  RAISE NOTICE '  ✓ Delavan, WI';
  RAISE NOTICE '  ✓ Kenosha County, WI';
  RAISE NOTICE '  ✓ McHenry County, IL';
  RAISE NOTICE '  ✓ Lake County, IL';
  RAISE NOTICE '  ✓ Janesville/Beloit, WI';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Suppliers Added:';
  RAISE NOTICE '  ✓ Connor Company (Johnsburg, IL)';
  RAISE NOTICE '    - Phone: +1 (815) 385-4404';
  RAISE NOTICE '    - Hours: M-F 7:00 AM - 4:30 PM';
  RAISE NOTICE '    - Website: https://www.connorco.com';
  RAISE NOTICE '========================================';
END $$;
