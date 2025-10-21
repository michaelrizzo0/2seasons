/**
 * Weather Integration System
 * Track weather conditions, alerts, and impact on service operations
 */

-- =====================================================
-- WEATHER ALERTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS weather_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Alert Identification
    alert_id TEXT UNIQUE, -- External alert ID from weather API

    -- Alert Details
    -- Type of weather event (e.g., "Severe Thunderstorm Warning")
    event TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN (
        'extreme', 'severe', 'moderate', 'minor', 'unknown'
    )),
    urgency TEXT NOT NULL CHECK (urgency IN (
        'immediate', 'expected', 'future', 'past', 'unknown'
    )),
    certainty TEXT NOT NULL CHECK (certainty IN (
        'observed', 'likely', 'possible', 'unlikely', 'unknown'
    )),

    -- Description
    headline TEXT,
    description TEXT,
    instruction TEXT,

    -- Geographic Coverage
    affected_zip_codes TEXT [], -- Array of ZIP codes affected
    affected_areas JSONB DEFAULT '[]', -- Detailed area information

    -- Timing
    onset TIMESTAMPTZ,
    expires TIMESTAMPTZ,

    -- Status
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN (
        'active', 'expired', 'cancelled'
    )),

    -- Source
    source TEXT DEFAULT 'weather.gov',
    raw_data JSONB DEFAULT '{}', -- Original alert data

    -- Impact Assessment
    impact_level TEXT CHECK (impact_level IN (
        'critical', 'high', 'medium', 'low', 'none'
    )),
    affected_bookings_count INTEGER DEFAULT 0,
    auto_notifications_sent BOOLEAN DEFAULT false,

    -- Metadata
    metadata JSONB DEFAULT '{}',

    -- Audit
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX idx_weather_alerts_status ON weather_alerts (status);
CREATE INDEX idx_weather_alerts_severity ON weather_alerts (severity);
CREATE INDEX idx_weather_alerts_onset ON weather_alerts (onset);
CREATE INDEX idx_weather_alerts_expires ON weather_alerts (expires);
CREATE INDEX idx_weather_alerts_zip_codes ON weather_alerts USING gin (
    affected_zip_codes
);
CREATE INDEX idx_weather_alerts_created ON weather_alerts (created_at DESC);

-- =====================================================
-- WEATHER IMPACT LOG TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS weather_impact_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Related Records
    weather_alert_id UUID REFERENCES weather_alerts (id) ON DELETE SET NULL,
    booking_id UUID REFERENCES bookings (id) ON DELETE CASCADE,
    route_id UUID REFERENCES optimized_routes (id) ON DELETE SET NULL,

    -- Weather Conditions
    weather_event TEXT NOT NULL, -- e.g., "heavy_rain", "snow", "extreme_heat"
    temperature_f DECIMAL(5, 2),
    conditions TEXT, -- Current weather description
    precipitation_probability INTEGER, -- 0-100
    wind_speed_mph DECIMAL(5, 2),

    -- Impact Details
    impact_type TEXT NOT NULL CHECK (impact_type IN (
        'cancelled',
        'rescheduled',
        'delayed',
        'route_changed',
        'warning_issued',
        'no_impact'
    )),
    impact_severity TEXT CHECK (impact_severity IN (
        'critical', 'high', 'medium', 'low'
    )),

    -- Actions Taken
    action_taken TEXT,
    automated_action BOOLEAN DEFAULT false,
    notified_customer BOOLEAN DEFAULT false,
    notified_technician BOOLEAN DEFAULT false,

    -- Employee Action
    handled_by_employee_id UUID REFERENCES employees (id) ON DELETE SET NULL,

    -- Financial Impact
    revenue_impact DECIMAL(10, 2),
    cost_impact DECIMAL(10, 2),

    -- Details
    notes TEXT,
    customer_response TEXT,

    -- Metadata
    weather_data JSONB DEFAULT '{}', -- Full weather snapshot
    metadata JSONB DEFAULT '{}',

    -- Audit
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX idx_weather_impact_log_alert ON weather_impact_log (
    weather_alert_id
);
CREATE INDEX idx_weather_impact_log_booking ON weather_impact_log (booking_id);
CREATE INDEX idx_weather_impact_log_route ON weather_impact_log (route_id);
CREATE INDEX idx_weather_impact_log_event ON weather_impact_log (weather_event);
CREATE INDEX idx_weather_impact_log_impact_type ON weather_impact_log (
    impact_type
);
CREATE INDEX idx_weather_impact_log_created ON weather_impact_log (
    created_at DESC
);

-- =====================================================
-- SERVICE WEATHER PREFERENCES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS service_weather_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Service Type
    service_category TEXT NOT NULL, -- e.g., "heating", "cooling", "maintenance"
    service_name TEXT, -- Specific service name

    -- Weather Restrictions
    max_temperature_f INTEGER,
    min_temperature_f INTEGER,
    max_wind_speed_mph INTEGER,
    max_precipitation_probability INTEGER, -- 0-100

    -- Conditions to Avoid
    -- e.g., ['thunderstorm', 'ice_storm', 'extreme_heat']
    unsafe_conditions TEXT [] DEFAULT '{}',

    -- Warnings
    -- Events that should trigger warnings
    weather_events_trigger_warning TEXT [] DEFAULT '{}',
    -- Events that prevent service
    weather_events_prevent_service TEXT [] DEFAULT '{}',

    -- Outdoor/Indoor Requirements
    requires_outdoor_work BOOLEAN DEFAULT false,
    requires_roof_access BOOLEAN DEFAULT false,
    requires_attic_access BOOLEAN DEFAULT false,

    -- Safety Notes
    safety_notes TEXT,
    alternative_procedures TEXT, -- What to do in adverse weather

    -- Status
    is_active BOOLEAN DEFAULT true,

    -- Priority
    -- 1-10, determines which rule applies if multiple match
    priority INTEGER DEFAULT 5,

    -- Metadata
    metadata JSONB DEFAULT '{}',

    -- Audit
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,

    CONSTRAINT unique_service_weather_pref UNIQUE (
        service_category, service_name
    )
);

CREATE INDEX idx_service_weather_preferences_category ON service_weather_preferences (
    service_category
);
CREATE INDEX idx_service_weather_preferences_active ON service_weather_preferences (
    is_active
);
CREATE INDEX idx_service_weather_preferences_outdoor ON service_weather_preferences (
    requires_outdoor_work
);

-- =====================================================
-- AUTO-UPDATE TRIGGERS
-- =====================================================
CREATE OR REPLACE FUNCTION update_weather_alerts_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_weather_alerts_updated_at
BEFORE UPDATE ON weather_alerts
FOR EACH ROW
EXECUTE FUNCTION update_weather_alerts_updated_at();

CREATE OR REPLACE FUNCTION update_weather_impact_log_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_weather_impact_log_updated_at
BEFORE UPDATE ON weather_impact_log
FOR EACH ROW
EXECUTE FUNCTION update_weather_impact_log_updated_at();

CREATE OR REPLACE FUNCTION update_service_weather_preferences_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_service_weather_preferences_updated_at
BEFORE UPDATE ON service_weather_preferences
FOR EACH ROW
EXECUTE FUNCTION update_service_weather_preferences_updated_at();

-- =====================================================
-- DATABASE FUNCTIONS
-- =====================================================

-- Function: Get active weather alerts for ZIP code
CREATE OR REPLACE FUNCTION get_active_weather_alerts_for_zip(p_zip_code TEXT)
RETURNS TABLE (
    id UUID,
    event TEXT,
    severity TEXT,
    urgency TEXT,
    headline TEXT,
    description TEXT,
    onset TIMESTAMPTZ,
    expires TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    wa.id,
    wa.event,
    wa.severity,
    wa.urgency,
    wa.headline,
    wa.description,
    wa.onset,
    wa.expires
  FROM weather_alerts wa
  WHERE wa.status = 'active'
    AND NOW() < wa.expires
    AND p_zip_code = ANY(wa.affected_zip_codes)
  ORDER BY
    CASE wa.severity
      WHEN 'extreme' THEN 1
      WHEN 'severe' THEN 2
      WHEN 'moderate' THEN 3
      WHEN 'minor' THEN 4
      ELSE 5
    END,
    wa.onset;
END;
$$ LANGUAGE plpgsql;

-- Function: Get bookings affected by weather
CREATE OR REPLACE FUNCTION get_bookings_affected_by_weather(
    p_alert_id UUID DEFAULT null,
    p_date_start TIMESTAMPTZ DEFAULT now(),
    p_date_end TIMESTAMPTZ DEFAULT (now() + INTERVAL '7 days')
)
RETURNS TABLE (
    booking_id UUID,
    customer_name TEXT,
    service_category TEXT,
    scheduled_start TIMESTAMPTZ,
    address_zip TEXT,
    weather_alerts_count BIGINT,
    max_severity TEXT,
    requires_outdoor_work BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    b.id as booking_id,
    c.first_name || ' ' || c.last_name as customer_name,
    b.service_category,
    b.scheduled_start,
    a.zip as address_zip,
    COUNT(DISTINCT wa.id) as weather_alerts_count,
    (
      ARRAY_AGG(wa.severity ORDER BY
        CASE wa.severity
          WHEN 'extreme' THEN 1
          WHEN 'severe' THEN 2
          WHEN 'moderate' THEN 3
          WHEN 'minor' THEN 4
          ELSE 5
        END
      )
    )[1] as max_severity,
    COALESCE(swp.requires_outdoor_work, false) as requires_outdoor_work
  FROM bookings b
  JOIN customers c ON c.id = b.customer_id
  JOIN addresses a ON a.id = b.service_address_id
  LEFT JOIN weather_alerts wa ON
    wa.status = 'active' AND
    a.zip = ANY(wa.affected_zip_codes) AND
    (p_alert_id IS NULL OR wa.id = p_alert_id)
  LEFT JOIN service_weather_preferences swp ON
    swp.service_category = b.service_category AND
    swp.is_active = true
  WHERE
    b.scheduled_start >= p_date_start AND
    b.scheduled_start <= p_date_end AND
    b.status NOT IN ('cancelled', 'completed')
  GROUP BY b.id, c.first_name, c.last_name, b.service_category,
           b.scheduled_start, a.zip, swp.requires_outdoor_work
  HAVING COUNT(DISTINCT wa.id) > 0
  ORDER BY
    CASE (
      ARRAY_AGG(wa.severity ORDER BY
        CASE wa.severity
          WHEN 'extreme' THEN 1
          WHEN 'severe' THEN 2
          WHEN 'moderate' THEN 3
          WHEN 'minor' THEN 4
          ELSE 5
        END
      )
    )[1]
      WHEN 'extreme' THEN 1
      WHEN 'severe' THEN 2
      WHEN 'moderate' THEN 3
      WHEN 'minor' THEN 4
      ELSE 5
    END,
    b.scheduled_start;
END;
$$ LANGUAGE plpgsql;

-- Function: Check if service can be performed in weather conditions
CREATE OR REPLACE FUNCTION check_service_weather_safety(
    p_service_category TEXT,
    p_temperature_f INTEGER,
    p_wind_speed_mph INTEGER,
    p_precipitation_probability INTEGER,
    p_conditions TEXT DEFAULT null
)
RETURNS TABLE (
    is_safe BOOLEAN,
    warnings TEXT [],
    restrictions TEXT []
) AS $$
DECLARE
  v_pref RECORD;
  v_is_safe BOOLEAN := true;
  v_warnings TEXT[] := '{}';
  v_restrictions TEXT[] := '{}';
BEGIN
  -- Get weather preferences for this service
  SELECT * INTO v_pref
  FROM service_weather_preferences
  WHERE service_category = p_service_category
    AND is_active = true
  ORDER BY priority
  LIMIT 1;

  -- If no preferences found, assume safe with generic warning
  IF v_pref IS NULL THEN
    RETURN QUERY SELECT true, ARRAY['No weather preferences defined for this service']::TEXT[], ARRAY[]::TEXT[];
    RETURN;
  END IF;

  -- Check temperature restrictions
  IF v_pref.max_temperature_f IS NOT NULL AND p_temperature_f > v_pref.max_temperature_f THEN
    v_is_safe := false;
    v_restrictions := array_append(v_restrictions,
      format('Temperature %s°F exceeds maximum of %s°F', p_temperature_f, v_pref.max_temperature_f));
  END IF;

  IF v_pref.min_temperature_f IS NOT NULL AND p_temperature_f < v_pref.min_temperature_f THEN
    v_is_safe := false;
    v_restrictions := array_append(v_restrictions,
      format('Temperature %s°F below minimum of %s°F', p_temperature_f, v_pref.min_temperature_f));
  END IF;

  -- Check wind speed
  IF v_pref.max_wind_speed_mph IS NOT NULL AND p_wind_speed_mph > v_pref.max_wind_speed_mph THEN
    v_is_safe := false;
    v_restrictions := array_append(v_restrictions,
      format('Wind speed %s mph exceeds maximum of %s mph', p_wind_speed_mph, v_pref.max_wind_speed_mph));
  END IF;

  -- Check precipitation
  IF v_pref.max_precipitation_probability IS NOT NULL AND
     p_precipitation_probability > v_pref.max_precipitation_probability THEN
    v_warnings := array_append(v_warnings,
      format('High precipitation probability: %s%%', p_precipitation_probability));
  END IF;

  -- Check unsafe conditions
  IF p_conditions IS NOT NULL AND p_conditions = ANY(v_pref.unsafe_conditions) THEN
    v_is_safe := false;
    v_restrictions := array_append(v_restrictions,
      format('Unsafe weather condition: %s', p_conditions));
  END IF;

  RETURN QUERY SELECT v_is_safe, v_warnings, v_restrictions;
END;
$$ LANGUAGE plpgsql;

-- Function: Expire old weather alerts
CREATE OR REPLACE FUNCTION expire_old_weather_alerts()
RETURNS INTEGER AS $$
DECLARE
  v_expired_count INTEGER;
BEGIN
  UPDATE weather_alerts
  SET status = 'expired'
  WHERE status = 'active'
    AND expires < NOW();

  GET DIAGNOSTICS v_expired_count = ROW_COUNT;

  RETURN v_expired_count;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- ROW LEVEL SECURITY POLICIES
-- =====================================================
ALTER TABLE weather_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE weather_impact_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_weather_preferences ENABLE ROW LEVEL SECURITY;

-- Weather Alerts: Readable by all authenticated users
CREATE POLICY "Authenticated users can view weather alerts"
ON weather_alerts FOR SELECT
USING (auth.role() = 'authenticated');

CREATE POLICY "Service role can manage weather alerts"
ON weather_alerts FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role')
WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

-- Weather Impact Log: Readable by employees
CREATE POLICY "Employees can view weather impact logs"
ON weather_impact_log FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE id = auth.uid()
    )
);

CREATE POLICY "Service role can manage weather impact logs"
ON weather_impact_log FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role')
WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

-- Service Weather Preferences: Readable by employees
CREATE POLICY "Employees can view service weather preferences"
ON service_weather_preferences FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE id = auth.uid()
    )
);

CREATE POLICY "Admins can manage service weather preferences"
ON service_weather_preferences FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE
            id = auth.uid()
            AND position IN ('owner', 'admin', 'manager')
    )
);

CREATE POLICY "Service role can manage service weather preferences"
ON service_weather_preferences FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role')
WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

-- =====================================================
-- SEED DEFAULT SERVICE WEATHER PREFERENCES
-- =====================================================
INSERT INTO service_weather_preferences (
    service_category, service_name, max_temperature_f, min_temperature_f,
    max_wind_speed_mph, max_precipitation_probability,
    unsafe_conditions, weather_events_prevent_service,
    requires_outdoor_work, requires_roof_access, safety_notes
) VALUES
-- HVAC Installation (outdoor unit)
(
    'installation', 'AC Unit Installation', 95, 20, 25, 60,
    ARRAY[
        'thunderstorm',
        'ice_storm',
        'heavy_snow',
        'extreme_heat',
        'extreme_cold'
    ],
    ARRAY[
        'severe_thunderstorm_warning', 'tornado_warning', 'extreme_cold_warning'
    ],
    true, false,
    'Outdoor installation requires stable weather conditions. Avoid extreme temperatures.'
),

-- Roof Work
(
    'maintenance', 'Roof Unit Service', 95, 25, 20, 40,
    ARRAY['thunderstorm', 'lightning', 'ice_storm', 'high_wind', 'heavy_rain'],
    ARRAY[
        'severe_thunderstorm_warning', 'tornado_warning', 'high_wind_warning'
    ],
    true, true,
    'Roof work prohibited during lightning, high winds, or precipitation.'
),

-- Indoor Maintenance
(
    'maintenance', 'Indoor Maintenance', 100, 10, null, null,
    ARRAY['extreme_heat', 'extreme_cold'],
    ARRAY['extreme_cold_warning'],
    false, false,
    'Indoor work can generally proceed in most weather conditions.'
),

-- Emergency Services
(
    'emergency', 'Emergency Repair', null, null, 35, null,
    ARRAY['tornado', 'ice_storm'],
    ARRAY['tornado_warning'],
    null, null,
    'Emergency services should proceed unless conditions are immediately life-threatening.'
),

-- Routine Heating Service
(
    'heating', 'Heating Service', 100, -10, 30, 70,
    ARRAY['ice_storm', 'blizzard'],
    ARRAY['blizzard_warning', 'ice_storm_warning'],
    false, false,
    'Heating service critical in cold weather but may need rescheduling during severe winter storms.'
),

-- Cooling Service
(
    'cooling', 'AC Service', 105, 15, 30, 70,
    ARRAY['thunderstorm', 'ice_storm', 'extreme_heat'],
    ARRAY['severe_thunderstorm_warning', 'excessive_heat_warning'],
    true, false,
    'AC service critical in hot weather but outdoor work may need delays during extreme heat.'
);

-- =====================================================
-- VIEWS
-- =====================================================
CREATE OR REPLACE VIEW active_weather_alerts AS
SELECT
    wa.*,
    count(DISTINCT b.id) AS affected_bookings_count,
    count(DISTINCT b.customer_id) AS affected_customers_count
FROM weather_alerts AS wa
LEFT JOIN addresses AS a ON a.zip = any(wa.affected_zip_codes)
LEFT JOIN bookings AS b
    ON
        a.id = b.service_address_id
        AND b.status NOT IN ('cancelled', 'completed')
        AND b.scheduled_start >= now()
        AND wa.expires >= b.scheduled_start
WHERE
    wa.status = 'active'
    AND wa.expires > now()
GROUP BY wa.id;

CREATE OR REPLACE VIEW weather_impact_summary AS
SELECT
    wil.weather_event,
    wil.impact_type,
    date(wil.created_at) AS impact_date,
    count(*) AS incident_count,
    count(DISTINCT wil.booking_id) AS bookings_affected,
    sum(wil.revenue_impact) AS total_revenue_impact,
    sum(wil.cost_impact) AS total_cost_impact,
    avg(wil.temperature_f) AS avg_temperature,
    avg(wil.wind_speed_mph) AS avg_wind_speed
FROM weather_impact_log AS wil
GROUP BY date(wil.created_at), wil.weather_event, wil.impact_type
ORDER BY impact_date DESC;

COMMENT ON TABLE weather_alerts IS 'Weather alerts and warnings affecting service area';
COMMENT ON TABLE weather_impact_log IS 'Log of how weather conditions impacted operations';
COMMENT ON TABLE service_weather_preferences IS 'Service-specific weather safety requirements';
