-- =====================================================
-- Migration: Initial Schema for 2 Seasons HVAC
-- Description: Core tables with security, indexing, and data validation
-- =====================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS postgis;

-- =====================================================
-- ENUM TYPES
-- =====================================================

CREATE TYPE booking_status AS ENUM (
    'pending',
    'confirmed',
    'in_progress',
    'completed',
    'cancelled',
    'no_show'
);

CREATE TYPE service_category AS ENUM (
    'heating',
    'cooling',
    'mini_split',
    'humidifier',
    'maintenance',
    'installation',
    'emergency',
    'other'
);

CREATE TYPE technician_role AS ENUM (
    'lead_technician',
    'technician',
    'apprentice',
    'manager'
);

CREATE TYPE otp_channel AS ENUM ('sms', 'email');

CREATE TYPE day_of_week AS ENUM (
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
    'sunday'
);

-- =====================================================
-- TABLE: customers
-- Stores customer information with PII protection
-- =====================================================

CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Personal Information (PII - protected by RLS)
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(20),

    -- Verification Status
    verified_email BOOLEAN DEFAULT FALSE,
    verified_phone BOOLEAN DEFAULT FALSE,
    email_verified_at TIMESTAMPTZ,
    phone_verified_at TIMESTAMPTZ,

    -- Consent & Preferences
    opted_in_sms BOOLEAN DEFAULT FALSE,
    opted_in_email BOOLEAN DEFAULT FALSE,
    opted_in_marketing BOOLEAN DEFAULT FALSE,
    communication_preferences JSONB DEFAULT jsonb_build_object(
        'preferred_channel',
        'email',
        'quiet_hours',
        jsonb_build_object('start', '21:00', 'end', '08:00')
    ),

    -- Metadata
    customer_since TIMESTAMPTZ DEFAULT now(),
    last_contact_at TIMESTAMPTZ,
    notes TEXT,
    tags TEXT [] DEFAULT '{}',

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    deleted_at TIMESTAMPTZ,

    -- Constraints
    CONSTRAINT email_or_phone_required CHECK (
        email IS NOT NULL OR phone IS NOT NULL
    ),
    CONSTRAINT valid_email CHECK (
        email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'
        OR email IS NULL
    ),
    CONSTRAINT valid_phone CHECK (phone ~ '^\+?[1-9]\d{1,14}$' OR phone IS NULL)
);

-- Partial unique constraints for soft deletes
CREATE UNIQUE INDEX unique_customer_email ON customers (
    email
) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX unique_customer_phone ON customers (
    phone
) WHERE deleted_at IS NULL;

-- =====================================================
-- TABLE: addresses
-- Normalized address storage with geocoding support
-- =====================================================

CREATE TABLE addresses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    customer_id UUID REFERENCES customers (id) ON DELETE CASCADE,

    -- Address Components
    line1 VARCHAR(255) NOT NULL,
    line2 VARCHAR(255),
    city VARCHAR(100) NOT NULL,
    state VARCHAR(2) NOT NULL,
    zip VARCHAR(10) NOT NULL,
    country VARCHAR(2) DEFAULT 'US',

    -- Geocoding
    lat DECIMAL(10, 8),
    lng DECIMAL(11, 8),
    location GEOGRAPHY (POINT, 4326),

    -- Validation
    validated BOOLEAN DEFAULT FALSE,
    validated_at TIMESTAMPTZ,
    validation_source VARCHAR(50), -- 'mapbox', 'google', 'manual'

    -- Metadata
    label VARCHAR(50), -- 'home', 'business', 'vacation'
    is_primary BOOLEAN DEFAULT FALSE,
    delivery_notes TEXT,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT valid_state CHECK (state ~ '^[A-Z]{2}$'),
    CONSTRAINT valid_zip CHECK (zip ~ '^\d{5}(-\d{4})?$'),
    CONSTRAINT valid_coordinates CHECK (
        (lat IS NULL AND lng IS NULL)
        OR (lat BETWEEN -90 AND 90 AND lng BETWEEN -180 AND 180)
    )
);

-- Create spatial index for location queries
CREATE INDEX idx_addresses_location ON addresses USING gist (location);

-- Trigger to auto-update location field from lat/lng
CREATE OR REPLACE FUNCTION update_address_location()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.lat IS NOT NULL AND NEW.lng IS NOT NULL THEN
    NEW.location = ST_SetSRID(ST_MakePoint(NEW.lng, NEW.lat), 4326)::geography;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_address_location
BEFORE INSERT OR UPDATE ON addresses
FOR EACH ROW
EXECUTE FUNCTION update_address_location();

-- =====================================================
-- TABLE: technicians
-- Staff management with scheduling capabilities
-- =====================================================

CREATE TABLE technicians (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Personal Information
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL,

    -- Role & Credentials
    role TECHNICIAN_ROLE NOT NULL DEFAULT 'technician',
    license_number VARCHAR(50),
    license_expiry DATE,
    certifications TEXT [] DEFAULT '{}',

    -- Skills & Specializations
    -- ['heating', 'cooling', 'mini_split', 'electrical']
    skills TEXT [] DEFAULT '{}',
    specializations TEXT [] DEFAULT '{}',

    -- Availability
    work_days DAY_OF_WEEK [] DEFAULT ARRAY[
        'monday', 'tuesday', 'wednesday', 'thursday', 'friday'
    ]::DAY_OF_WEEK [],
    work_start_time TIME DEFAULT '08:00:00',
    work_end_time TIME DEFAULT '17:00:00',
    max_daily_bookings INTEGER DEFAULT 6,

    -- Profile
    avatar_url TEXT,
    bio TEXT,
    years_experience INTEGER DEFAULT 0,

    -- Status
    active BOOLEAN DEFAULT TRUE,
    available_for_emergency BOOLEAN DEFAULT TRUE,

    -- System fields
    hired_date DATE DEFAULT current_date,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    deleted_at TIMESTAMPTZ,

    CONSTRAINT valid_work_hours CHECK (work_start_time < work_end_time),
    CONSTRAINT valid_daily_bookings CHECK (
        max_daily_bookings > 0 AND max_daily_bookings <= 20
    )
);

-- =====================================================
-- TABLE: service_areas
-- Geographic service coverage with polygon support
-- =====================================================

CREATE TABLE service_areas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Geographic Definition
    name VARCHAR(100) NOT NULL, -- 'Lake Geneva Region', 'Kenosha County'
    center_point GEOGRAPHY (POINT, 4326) NOT NULL,
    radius_miles DECIMAL(6, 2) NOT NULL,
    geojson_polygon JSONB, -- Store detailed boundary
    geometry GEOGRAPHY (POLYGON, 4326), -- PostGIS polygon for spatial queries

    -- Coverage Details
    cities TEXT [] DEFAULT '{}',
    counties TEXT [] DEFAULT '{}',

    -- Operational
    active BOOLEAN DEFAULT TRUE,
    priority INTEGER DEFAULT 0, -- Higher priority areas
    service_fee_override DECIMAL(10, 2), -- Optional flat fee for this area
    travel_time_minutes INTEGER DEFAULT 30,

    -- Metadata
    description TEXT,
    notes TEXT,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT positive_radius CHECK (radius_miles > 0 AND radius_miles <= 100)
);

CREATE INDEX idx_service_areas_geometry ON service_areas USING gist (geometry);
CREATE INDEX idx_service_areas_active ON service_areas (active) WHERE active
= TRUE;

-- =====================================================
-- TABLE: approved_zips
-- ZIP code whitelist for service coverage
-- =====================================================

CREATE TABLE approved_zips (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    zip VARCHAR(10) NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(2) NOT NULL,

    -- Coverage Details
    service_area_id UUID REFERENCES service_areas (id) ON DELETE SET NULL,
    active BOOLEAN DEFAULT TRUE,

    -- Operational Notes
    requires_travel_fee BOOLEAN DEFAULT FALSE,
    travel_fee_amount DECIMAL(10, 2),
    estimated_travel_time INTEGER, -- minutes from main office
    notes TEXT,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT unique_zip_state UNIQUE (zip, state),
    CONSTRAINT valid_zip_format CHECK (zip ~ '^\d{5}(-\d{4})?$'),
    CONSTRAINT valid_state_code CHECK (state ~ '^[A-Z]{2}$')
);

CREATE INDEX idx_approved_zips_lookup ON approved_zips (zip, state) WHERE active
= TRUE;

-- =====================================================
-- TABLE: bookings
-- Core appointment/job scheduling
-- =====================================================

CREATE TABLE bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Relationships
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE RESTRICT,
    address_id UUID REFERENCES addresses (id) ON DELETE RESTRICT,

    -- Service Details
    service_category SERVICE_CATEGORY NOT NULL,
    subservices TEXT [] DEFAULT '{}', -- ['tune_up', 'filter_replacement']
    description TEXT,

    -- Scheduling
    scheduled_start TIMESTAMPTZ NOT NULL,
    scheduled_end TIMESTAMPTZ NOT NULL,
    actual_start TIMESTAMPTZ,
    actual_end TIMESTAMPTZ,
    duration_minutes INTEGER GENERATED ALWAYS AS (
        extract(EPOCH FROM (scheduled_end - scheduled_start)) / 60
    ) STORED,

    -- Assignment
    tech_ids UUID [] DEFAULT '{}',
    primary_tech_id UUID REFERENCES technicians (id),

    -- Status & Priority
    status BOOKING_STATUS DEFAULT 'pending',
    is_emergency BOOLEAN DEFAULT FALSE,
    priority INTEGER DEFAULT 5, -- 1 (highest) to 10 (lowest)

    -- Financials
    estimated_cost DECIMAL(10, 2),
    actual_cost DECIMAL(10, 2),
    travel_fee DECIMAL(10, 2),

    -- Communication
    confirmation_sent_at TIMESTAMPTZ,
    reminder_sent_at TIMESTAMPTZ,
    follow_up_sent_at TIMESTAMPTZ,

    -- Internal Notes
    internal_notes TEXT,
    customer_notes TEXT,
    completion_notes TEXT,

    -- Cancellation
    cancelled_at TIMESTAMPTZ,
    cancelled_by UUID, -- references user who cancelled
    cancellation_reason TEXT,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT valid_scheduling CHECK (scheduled_start < scheduled_end),
    CONSTRAINT valid_priority CHECK (priority >= 1 AND priority <= 10)
);

CREATE INDEX idx_bookings_customer ON bookings (customer_id);
CREATE INDEX idx_bookings_scheduled_start ON bookings (scheduled_start);
CREATE INDEX idx_bookings_status ON bookings (status);
CREATE INDEX idx_bookings_tech_array ON bookings USING gin (tech_ids);
CREATE INDEX idx_bookings_emergency ON bookings (
    is_emergency
) WHERE is_emergency
= TRUE;

-- =====================================================
-- TABLE: otp_codes
-- One-time password codes for phone/email verification
-- =====================================================

CREATE TABLE otp_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Lookup identifier (email or phone)
    customer_lookup VARCHAR(255) NOT NULL, -- email or phone number

    -- OTP Details
    channel OTP_CHANNEL NOT NULL,
    code_hash TEXT NOT NULL, -- bcrypt hash of the code
    attempts INTEGER DEFAULT 0,
    max_attempts INTEGER DEFAULT 3,

    -- Timing
    expires_at TIMESTAMPTZ NOT NULL,
    consumed_at TIMESTAMPTZ,

    -- Metadata
    ip_address INET,
    user_agent TEXT,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT valid_expiry CHECK (expires_at > created_at)
);

CREATE INDEX idx_otp_lookup ON otp_codes (
    customer_lookup, channel
) WHERE consumed_at IS NULL;
CREATE INDEX idx_otp_expiry ON otp_codes (expires_at) WHERE consumed_at IS NULL;

-- Auto-cleanup expired OTPs (runs daily)
CREATE OR REPLACE FUNCTION cleanup_expired_otps()
RETURNS VOID AS $$
BEGIN
  DELETE FROM otp_codes
  WHERE expires_at < NOW() - INTERVAL '24 hours';
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- UPDATED_AT TRIGGERS
-- Automatically update the updated_at timestamp
-- =====================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_customers_updated_at
BEFORE UPDATE ON customers
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_addresses_updated_at
BEFORE UPDATE ON addresses
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_technicians_updated_at
BEFORE UPDATE ON technicians
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_service_areas_updated_at
BEFORE UPDATE ON service_areas
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_approved_zips_updated_at
BEFORE UPDATE ON approved_zips
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_bookings_updated_at
BEFORE UPDATE ON bookings
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- HELPER FUNCTIONS
-- =====================================================

-- Check if an address is within service area
CREATE OR REPLACE FUNCTION is_address_in_service_area(
    p_lat DECIMAL,
    p_lng DECIMAL
)
RETURNS BOOLEAN AS $$
DECLARE
  v_point GEOGRAPHY;
  v_in_area BOOLEAN;
BEGIN
  v_point := ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography;

  SELECT EXISTS(
    SELECT 1 FROM service_areas sa
    WHERE sa.active = TRUE
    AND (
      -- Check if within radius
      ST_DWithin(sa.center_point, v_point, sa.radius_miles * 1609.34) -- miles to meters
      OR
      -- Check if within polygon (if defined)
      (sa.geometry IS NOT NULL AND ST_Contains(sa.geometry, v_point))
    )
  ) INTO v_in_area;

  RETURN v_in_area;
END;
$$ LANGUAGE plpgsql STABLE;

-- Check if ZIP code is approved
CREATE OR REPLACE FUNCTION is_zip_approved(p_zip VARCHAR)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS(
    SELECT 1 FROM approved_zips
    WHERE zip = p_zip AND active = TRUE
  );
END;
$$ LANGUAGE plpgsql STABLE;

-- Get available technicians for a time slot
CREATE OR REPLACE FUNCTION get_available_technicians(
    p_start TIMESTAMPTZ,
    p_end TIMESTAMPTZ,
    p_required_skills TEXT [] DEFAULT '{}'
)
RETURNS TABLE (
    tech_id UUID,
    tech_name TEXT,
    current_bookings INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    t.id,
    t.first_name || ' ' || t.last_name,
    COUNT(b.id)::INTEGER
  FROM technicians t
  LEFT JOIN bookings b ON
    t.id = ANY(b.tech_ids)
    AND b.status NOT IN ('cancelled', 'completed')
    AND (b.scheduled_start, b.scheduled_end) OVERLAPS (p_start, p_end)
  WHERE
    t.active = TRUE
    AND t.deleted_at IS NULL
    AND (
      p_required_skills = '{}'
      OR t.skills && p_required_skills -- array overlap
    )
  GROUP BY t.id, t.first_name, t.last_name
  HAVING COUNT(b.id) < (
    SELECT max_daily_bookings
    FROM technicians
    WHERE id = t.id
  )
  ORDER BY COUNT(b.id), t.first_name;
END;
$$ LANGUAGE plpgsql STABLE;

-- =====================================================
-- COMMENTS FOR DOCUMENTATION
-- =====================================================

COMMENT ON TABLE customers IS
'Customer information with PII protection via RLS';
COMMENT ON TABLE addresses IS
'Normalized address storage with geocoding support';
COMMENT ON TABLE technicians IS
'Staff management with scheduling and skills tracking';
COMMENT ON TABLE service_areas IS
'Geographic service coverage with polygon support';
COMMENT ON TABLE approved_zips IS
'ZIP code whitelist for service coverage validation';
COMMENT ON TABLE bookings IS
'Core appointment and job scheduling system';
COMMENT ON TABLE otp_codes IS
'One-time passwords for phone/email verification';

COMMENT ON COLUMN customers.communication_preferences IS
'JSONB storing preferred channels, quiet hours, etc.';
COMMENT ON COLUMN addresses.location IS
'PostGIS geography point for spatial queries';
COMMENT ON COLUMN technicians.work_days IS
'Array of days technician is available';
COMMENT ON COLUMN service_areas.geometry IS
'PostGIS polygon for precise boundary checks';
COMMENT ON COLUMN bookings.tech_ids IS
'Array of assigned technician UUIDs for multi-tech jobs';
COMMENT ON COLUMN otp_codes.code_hash IS
'Bcrypt hash - never store plaintext codes';
