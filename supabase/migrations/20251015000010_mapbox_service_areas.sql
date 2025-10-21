-- Migration: Mapbox Visual Service Areas
-- Date: 2025-10-15
-- Purpose: Add polygon-based service areas with zones and pricing tiers

-- Enable PostGIS extension if not already enabled
CREATE EXTENSION IF NOT EXISTS postgis;

-- ============================================================================
-- SERVICE AREA POLYGONS
-- ============================================================================
-- Stores GeoJSON polygon data for service boundaries
CREATE TABLE IF NOT EXISTS service_area_polygons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Polygon data
    name VARCHAR(100) NOT NULL,
    description TEXT,
    geojson JSONB NOT NULL, -- Full GeoJSON Feature with geometry and properties
    -- PostGIS geometry for spatial queries
    geometry GEOGRAPHY (POLYGON, 4326) NOT NULL,

    -- Zone association
    zone_id UUID, -- References service_area_zones

    -- Visual styling
    fill_color VARCHAR(7) DEFAULT '#3b82f6', -- Hex color
    fill_opacity DECIMAL(3, 2) DEFAULT 0.2,
    stroke_color VARCHAR(7) DEFAULT '#3b82f6',
    stroke_width INTEGER DEFAULT 2,
    stroke_opacity DECIMAL(3, 2) DEFAULT 0.8,

    -- Metadata
    created_by UUID REFERENCES employees (id) ON DELETE SET NULL,
    updated_by UUID REFERENCES employees (id) ON DELETE SET NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT current_timestamp,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT current_timestamp
);

-- ============================================================================
-- SERVICE AREA ZONES
-- ============================================================================
-- Named zones with pricing tiers
CREATE TABLE IF NOT EXISTS service_area_zones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Zone details
    -- 'Standard', 'Premium', 'Extended', etc.
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    -- standard, premium, extended, custom
    zone_type VARCHAR(50) NOT NULL DEFAULT 'standard',

    -- Pricing configuration
    base_fee DECIMAL(10, 2) DEFAULT 0.00, -- Base service fee for this zone
    per_mile_fee DECIMAL(10, 2) DEFAULT 0.00, -- Additional per-mile fee
    minimum_fee DECIMAL(10, 2) DEFAULT 0.00, -- Minimum charge

    -- Distance-based pricing (from zone center/edge)
    distance_tier_1_miles DECIMAL(6, 2) DEFAULT 0, -- 0-5 miles
    distance_tier_1_fee DECIMAL(10, 2) DEFAULT 0.00,
    distance_tier_2_miles DECIMAL(6, 2) DEFAULT 0, -- 5-10 miles
    distance_tier_2_fee DECIMAL(10, 2) DEFAULT 0.00,
    distance_tier_3_miles DECIMAL(6, 2) DEFAULT 0, -- 10+ miles
    distance_tier_3_fee DECIMAL(10, 2) DEFAULT 0.00,

    -- Center point for distance calculations
    center_point GEOGRAPHY (POINT, 4326), -- Optional zone center

    -- Operational settings
    priority INTEGER DEFAULT 1, -- Higher priority zones checked first
    requires_approval BOOLEAN DEFAULT FALSE, -- Jobs in this zone need approval
    max_daily_jobs INTEGER, -- Optional limit on daily jobs in this zone
    is_active BOOLEAN DEFAULT TRUE,

    -- Metadata
    created_by UUID REFERENCES employees (id) ON DELETE SET NULL,
    updated_by UUID REFERENCES employees (id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT current_timestamp,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT current_timestamp
);

-- ============================================================================
-- SERVICE AREA COVERAGE
-- ============================================================================
-- ZIP code to zone mapping for quick lookups
CREATE TABLE IF NOT EXISTS service_area_coverage (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Location data
    zip_code VARCHAR(10) NOT NULL,
    city VARCHAR(100),
    state VARCHAR(2),
    county VARCHAR(100),

    -- Zone assignment
    zone_id UUID REFERENCES service_area_zones (id) ON DELETE CASCADE,
    polygon_id UUID REFERENCES service_area_polygons (id) ON DELETE CASCADE,

    -- Geographic data
    center_point GEOGRAPHY (POINT, 4326), -- ZIP code center point

    -- Operational
    is_active BOOLEAN DEFAULT TRUE,
    notes TEXT,

    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT current_timestamp,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT current_timestamp,

    UNIQUE (zip_code, zone_id)
);

-- ============================================================================
-- INDEXES
-- ============================================================================
-- Polygon indexes
CREATE INDEX IF NOT EXISTS idx_service_area_polygons_zone
ON service_area_polygons (zone_id) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_service_area_polygons_geometry
ON service_area_polygons USING gist (geometry);
CREATE INDEX IF NOT EXISTS idx_service_area_polygons_active
ON service_area_polygons (is_active);

-- Zone indexes
CREATE INDEX IF NOT EXISTS idx_service_area_zones_type
ON service_area_zones (zone_type) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_service_area_zones_priority
ON service_area_zones (priority DESC) WHERE is_active = TRUE;

-- Coverage indexes
CREATE INDEX IF NOT EXISTS idx_service_area_coverage_zip
ON service_area_coverage (zip_code) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_service_area_coverage_zone
ON service_area_coverage (zone_id) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_service_area_coverage_point
ON service_area_coverage USING gist (center_point) WHERE is_active = TRUE;

-- ============================================================================
-- TRIGGERS
-- ============================================================================
-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_service_area_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_service_area_polygons_updated_at
BEFORE UPDATE ON service_area_polygons
FOR EACH ROW
EXECUTE FUNCTION update_service_area_updated_at();

CREATE TRIGGER update_service_area_zones_updated_at
BEFORE UPDATE ON service_area_zones
FOR EACH ROW
EXECUTE FUNCTION update_service_area_updated_at();

CREATE TRIGGER update_service_area_coverage_updated_at
BEFORE UPDATE ON service_area_coverage
FOR EACH ROW
EXECUTE FUNCTION update_service_area_updated_at();

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function: Check if a point is within any active service area polygon
CREATE OR REPLACE FUNCTION is_point_in_service_area(
    p_longitude DECIMAL,
    p_latitude DECIMAL
)
RETURNS TABLE (
    in_service_area BOOLEAN,
    zone_id UUID,
    zone_name VARCHAR(100),
    polygon_id UUID,
    polygon_name VARCHAR(100),
    base_fee DECIMAL(10, 2)
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    true as in_service_area,
    z.id as zone_id,
    z.name as zone_name,
    p.id as polygon_id,
    p.name as polygon_name,
    z.base_fee
  FROM service_area_polygons p
  JOIN service_area_zones z ON p.zone_id = z.id
  WHERE p.is_active = true
    AND z.is_active = true
    AND ST_Contains(
      p.geometry::geometry,
      ST_SetSRID(ST_MakePoint(p_longitude, p_latitude), 4326)
    )
  ORDER BY z.priority DESC
  LIMIT 1;
END;
$$ LANGUAGE plpgsql;

-- Function: Get all service area polygons as GeoJSON FeatureCollection
CREATE OR REPLACE FUNCTION get_service_area_geojson()
RETURNS JSONB AS $$
DECLARE
  result JSONB;
BEGIN
  SELECT jsonb_build_object(
    'type', 'FeatureCollection',
    'features', COALESCE(jsonb_agg(
      jsonb_build_object(
        'type', 'Feature',
        'id', p.id,
        'geometry', (p.geojson->'geometry'),
        'properties', jsonb_build_object(
          'id', p.id,
          'name', p.name,
          'description', p.description,
          'zone_id', p.zone_id,
          'zone_name', z.name,
          'zone_type', z.zone_type,
          'fill_color', p.fill_color,
          'fill_opacity', p.fill_opacity,
          'stroke_color', p.stroke_color,
          'stroke_width', p.stroke_width,
          'stroke_opacity', p.stroke_opacity,
          'base_fee', z.base_fee,
          'is_active', p.is_active
        )
      )
    ), '[]'::jsonb)
  )
  INTO result
  FROM service_area_polygons p
  LEFT JOIN service_area_zones z ON p.zone_id = z.id
  WHERE p.is_active = true;

  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function: Calculate service fee based on location and zone
CREATE OR REPLACE FUNCTION calculate_service_fee(
    p_longitude DECIMAL,
    p_latitude DECIMAL,
    p_distance_miles DECIMAL DEFAULT 0
)
RETURNS TABLE (
    zone_name VARCHAR(100),
    base_fee DECIMAL(10, 2),
    distance_fee DECIMAL(10, 2),
    total_fee DECIMAL(10, 2),
    tier_applied VARCHAR(20)
) AS $$
DECLARE
  v_zone service_area_zones%ROWTYPE;
  v_polygon service_area_polygons%ROWTYPE;
  v_distance_fee DECIMAL(10,2) := 0;
  v_tier VARCHAR(20) := 'base';
BEGIN
  -- Find the zone and polygon containing this point
  SELECT z.*, p.*
  INTO v_zone, v_polygon
  FROM service_area_polygons p
  JOIN service_area_zones z ON p.zone_id = z.id
  WHERE p.is_active = true
    AND z.is_active = true
    AND ST_Contains(
      p.geometry::geometry,
      ST_SetSRID(ST_MakePoint(p_longitude, p_latitude), 4326)
    )
  ORDER BY z.priority DESC
  LIMIT 1;

  -- If not found, return empty
  IF NOT FOUND THEN
    RETURN;
  END IF;

  -- Calculate distance-based fee
  IF p_distance_miles > 0 THEN
    IF p_distance_miles <= v_zone.distance_tier_1_miles THEN
      v_distance_fee := v_zone.distance_tier_1_fee;
      v_tier := 'tier_1';
    ELSIF p_distance_miles <= v_zone.distance_tier_2_miles THEN
      v_distance_fee := v_zone.distance_tier_2_fee;
      v_tier := 'tier_2';
    ELSIF v_zone.distance_tier_3_miles > 0 AND p_distance_miles <= v_zone.distance_tier_3_miles THEN
      v_distance_fee := v_zone.distance_tier_3_fee;
      v_tier := 'tier_3';
    ELSE
      -- Use per-mile fee for distances beyond tiers
      v_distance_fee := p_distance_miles * v_zone.per_mile_fee;
      v_tier := 'per_mile';
    END IF;
  END IF;

  -- Return the fee calculation
  RETURN QUERY SELECT
    v_zone.name,
    v_zone.base_fee,
    v_distance_fee,
    GREATEST(v_zone.base_fee + v_distance_fee, v_zone.minimum_fee) as total_fee,
    v_tier;
END;
$$ LANGUAGE plpgsql;

-- Function: Get zone statistics
CREATE OR REPLACE FUNCTION get_zone_statistics(p_zone_id UUID)
RETURNS TABLE (
    zone_name VARCHAR(100),
    total_polygons BIGINT,
    total_zip_codes BIGINT,
    coverage_area_sq_miles DECIMAL(12, 2)
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    z.name,
    COUNT(DISTINCT p.id) as total_polygons,
    COUNT(DISTINCT c.zip_code) as total_zip_codes,
    ROUND(SUM(ST_Area(p.geometry::geography) / 2589988.11)::NUMERIC, 2) as coverage_area_sq_miles
  FROM service_area_zones z
  LEFT JOIN service_area_polygons p ON z.id = p.zone_id AND p.is_active = true
  LEFT JOIN service_area_coverage c ON z.id = c.zone_id AND c.is_active = true
  WHERE z.id = p_zone_id
  GROUP BY z.name;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- SEED DEFAULT ZONES
-- ============================================================================
INSERT INTO service_area_zones (
    name,
    description,
    zone_type,
    base_fee,
    per_mile_fee,
    minimum_fee,
    distance_tier_1_miles,
    distance_tier_1_fee,
    distance_tier_2_miles,
    distance_tier_2_fee,
    distance_tier_3_miles,
    distance_tier_3_fee,
    priority,
    is_active
) VALUES
(
    'Standard Service Area',
    'Primary service area with standard rates',
    'standard',
    0.00,
    0.00,
    0.00,
    5.0,
    0.00,
    10.0,
    25.00,
    20.0,
    50.00,
    1,
    TRUE
),
(
    'Premium Service Area',
    'High-priority area with no additional fees',
    'premium',
    0.00,
    0.00,
    0.00,
    0.0,
    0.00,
    0.0,
    0.00,
    0.0,
    0.00,
    2,
    TRUE
),
(
    'Extended Service Area',
    'Extended coverage with travel fees',
    'extended',
    50.00,
    2.50,
    50.00,
    10.0,
    50.00,
    20.0,
    75.00,
    30.0,
    100.00,
    0,
    TRUE
)
ON CONFLICT (name) DO NOTHING;

-- ============================================================================
-- RLS POLICIES
-- ============================================================================
-- Enable RLS
ALTER TABLE service_area_polygons ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_area_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_area_coverage ENABLE ROW LEVEL SECURITY;

-- Policies for service_area_polygons
CREATE POLICY "Employees can view active service area polygons"
ON service_area_polygons FOR SELECT
TO authenticated
USING (is_active = TRUE);

CREATE POLICY "Authorized employees can insert service area polygons"
ON service_area_polygons FOR INSERT
TO authenticated
WITH CHECK (
    EXISTS (
        SELECT 1 FROM employees
        WHERE
            employees.user_id = auth.uid()
            AND (
                employees.permissions
                ->> 'service_areas_access' IN ('write', 'admin')
            )
    )
);

CREATE POLICY "Authorized employees can update service area polygons"
ON service_area_polygons FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE
            employees.user_id = auth.uid()
            AND (
                employees.permissions
                ->> 'service_areas_access' IN ('write', 'admin')
            )
    )
);

CREATE POLICY "Admins can delete service area polygons"
ON service_area_polygons FOR DELETE
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE
            employees.user_id = auth.uid()
            AND employees.permissions ->> 'service_areas_access' = 'admin'
    )
);

-- Policies for service_area_zones
CREATE POLICY "Employees can view active service area zones"
ON service_area_zones FOR SELECT
TO authenticated
USING (is_active = TRUE);

CREATE POLICY "Admins can manage service area zones"
ON service_area_zones FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE
            employees.user_id = auth.uid()
            AND employees.permissions ->> 'service_areas_access' = 'admin'
    )
);

-- Policies for service_area_coverage
CREATE POLICY "Employees can view service area coverage"
ON service_area_coverage FOR SELECT
TO authenticated
USING (is_active = TRUE);

CREATE POLICY "Authorized employees can manage service area coverage"
ON service_area_coverage FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE
            employees.user_id = auth.uid()
            AND (
                employees.permissions
                ->> 'service_areas_access' IN ('write', 'admin')
            )
    )
);

-- ============================================================================
-- COMMENTS
-- ============================================================================
COMMENT ON TABLE service_area_polygons IS 'Stores GeoJSON polygon data for service area boundaries';
COMMENT ON TABLE service_area_zones IS 'Named zones with pricing tiers and operational settings';
COMMENT ON TABLE service_area_coverage IS 'ZIP code to zone mapping for quick lookups';

COMMENT ON FUNCTION is_point_in_service_area IS 'Checks if a point (lng/lat) is within any active service area polygon';
COMMENT ON FUNCTION get_service_area_geojson IS 'Returns all service area polygons as a GeoJSON FeatureCollection';
COMMENT ON FUNCTION calculate_service_fee IS 'Calculates service fee based on location and distance';
COMMENT ON FUNCTION get_zone_statistics IS 'Returns statistics for a specific zone';

-- ============================================================================
-- COMPLETION LOG
-- ============================================================================
DO $$
DECLARE
  v_polygon_count BIGINT;
  v_zone_count BIGINT;
  v_coverage_count BIGINT;
BEGIN
  SELECT COUNT(*) INTO v_polygon_count FROM service_area_polygons;
  SELECT COUNT(*) INTO v_zone_count FROM service_area_zones;
  SELECT COUNT(*) INTO v_coverage_count FROM service_area_coverage;

  RAISE NOTICE '========================================';
  RAISE NOTICE 'Mapbox Visual Service Areas Complete';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Tables Created:';
  RAISE NOTICE '  - service_area_polygons (% records)', v_polygon_count;
  RAISE NOTICE '  - service_area_zones (% records)', v_zone_count;
  RAISE NOTICE '  - service_area_coverage (% records)', v_coverage_count;
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Features:';
  RAISE NOTICE '  ✓ PostGIS polygon-based service areas';
  RAISE NOTICE '  ✓ Zone-based pricing tiers';
  RAISE NOTICE '  ✓ Distance-based fee calculation';
  RAISE NOTICE '  ✓ Point-in-polygon spatial queries';
  RAISE NOTICE '  ✓ GeoJSON FeatureCollection export';
  RAISE NOTICE '  ✓ ZIP code to zone mapping';
  RAISE NOTICE '  ✓ Row Level Security enabled';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Default Zones Created:';
  RAISE NOTICE '  - Standard Service Area (Priority 1)';
  RAISE NOTICE '  - Premium Service Area (Priority 2)';
  RAISE NOTICE '  - Extended Service Area (Priority 0)';
  RAISE NOTICE '========================================';
END $$;
