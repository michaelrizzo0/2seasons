/**
 * Route Optimization System
 * Calculate optimal routes for technicians visiting multiple job sites
 */

-- =====================================================
-- OPTIMIZED ROUTES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS optimized_routes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Ownership
    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,

    -- Route Details
    name TEXT NOT NULL,
    date DATE NOT NULL,

    -- Route Data
    origin_address TEXT NOT NULL,
    origin_lat DECIMAL(10, 8),
    origin_lng DECIMAL(11, 8),

    destination_address TEXT,
    destination_lat DECIMAL(10, 8),
    destination_lng DECIMAL(11, 8),

    -- Optimization Results
    total_distance_miles DECIMAL(10, 2),
    total_duration_minutes INTEGER,
    total_waypoints INTEGER DEFAULT 0,

    -- Route Geometry
    route_geometry JSONB, -- GeoJSON LineString

    -- Status
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN (
        'draft', 'optimized', 'in_progress', 'completed', 'cancelled'
    )),

    -- Metadata
    optimization_algorithm TEXT DEFAULT 'mapbox',
    optimization_params JSONB DEFAULT '{}',
    metadata JSONB DEFAULT '{}',

    -- Audit
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,

    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ
);

CREATE INDEX idx_optimized_routes_employee ON optimized_routes (employee_id);
CREATE INDEX idx_optimized_routes_date ON optimized_routes (date);
CREATE INDEX idx_optimized_routes_status ON optimized_routes (status);
CREATE INDEX idx_optimized_routes_created ON optimized_routes (created_at DESC);

-- =====================================================
-- ROUTE WAYPOINTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS route_waypoints (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    route_id UUID NOT NULL REFERENCES optimized_routes (id) ON DELETE CASCADE,

    -- Associated Booking
    booking_id UUID REFERENCES bookings (id) ON DELETE SET NULL,
    customer_id UUID REFERENCES customers (id) ON DELETE SET NULL,

    -- Waypoint Details
    sequence_order INTEGER NOT NULL,
    address TEXT NOT NULL,
    lat DECIMAL(10, 8),
    lng DECIMAL(11, 8),

    -- Timing
    estimated_arrival TIMESTAMPTZ,
    estimated_duration_minutes INTEGER,
    actual_arrival TIMESTAMPTZ,
    actual_departure TIMESTAMPTZ,

    -- Distance from previous waypoint
    distance_from_previous_miles DECIMAL(10, 2),
    duration_from_previous_minutes INTEGER,

    -- Status
    status TEXT DEFAULT 'pending' CHECK (status IN (
        'pending', 'en_route', 'arrived', 'in_progress', 'completed', 'skipped'
    )),

    -- Notes
    notes TEXT,
    completion_notes TEXT,

    -- Metadata
    metadata JSONB DEFAULT '{}',

    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,

    CONSTRAINT unique_route_sequence UNIQUE (route_id, sequence_order)
);

CREATE INDEX idx_route_waypoints_route ON route_waypoints (route_id);
CREATE INDEX idx_route_waypoints_booking ON route_waypoints (booking_id);
CREATE INDEX idx_route_waypoints_customer ON route_waypoints (customer_id);
CREATE INDEX idx_route_waypoints_sequence ON route_waypoints (
    route_id, sequence_order
);
CREATE INDEX idx_route_waypoints_status ON route_waypoints (status);

-- =====================================================
-- ROUTE OPTIMIZATION JOBS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS route_optimization_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    route_id UUID REFERENCES optimized_routes (id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,

    -- Job Details
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
        'pending', 'processing', 'completed', 'failed'
    )),

    -- Input Data
    waypoints JSONB NOT NULL, -- Array of addresses/coordinates
    optimization_preferences JSONB DEFAULT '{}',

    -- Results
    optimized_order INT [],
    total_distance_miles DECIMAL(10, 2),
    total_duration_minutes INTEGER,

    -- Error Info
    error_message TEXT,
    error_stack TEXT,

    -- Processing Time
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    processing_time_ms INTEGER,

    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX idx_route_optimization_jobs_route ON route_optimization_jobs (
    route_id
);
CREATE INDEX idx_route_optimization_jobs_employee ON route_optimization_jobs (
    employee_id
);
CREATE INDEX idx_route_optimization_jobs_status ON route_optimization_jobs (
    status
);

-- =====================================================
-- AUTO-UPDATE TRIGGERS
-- =====================================================
CREATE OR REPLACE FUNCTION update_optimized_routes_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_optimized_routes_updated_at
BEFORE UPDATE ON optimized_routes
FOR EACH ROW
EXECUTE FUNCTION update_optimized_routes_updated_at();

CREATE OR REPLACE FUNCTION update_route_waypoints_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_route_waypoints_updated_at
BEFORE UPDATE ON route_waypoints
FOR EACH ROW
EXECUTE FUNCTION update_route_waypoints_updated_at();

-- =====================================================
-- DATABASE FUNCTIONS
-- =====================================================

-- Function: Create route from bookings
CREATE OR REPLACE FUNCTION create_route_from_bookings(
    p_employee_id UUID,
    p_booking_ids UUID [],
    p_route_name TEXT,
    p_route_date DATE,
    p_origin_address TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_route_id UUID;
  v_booking RECORD;
  v_sequence INTEGER := 1;
BEGIN
  -- Create route
  INSERT INTO optimized_routes (
    employee_id, name, date, origin_address, status
  ) VALUES (
    p_employee_id, p_route_name, p_route_date, p_origin_address, 'draft'
  )
  RETURNING id INTO v_route_id;

  -- Add waypoints from bookings
  FOR v_booking IN
    SELECT b.id, b.customer_id, a.full_address, a.latitude, a.longitude
    FROM bookings b
    JOIN addresses a ON a.id = b.service_address_id
    WHERE b.id = ANY(p_booking_ids)
    ORDER BY b.scheduled_start
  LOOP
    INSERT INTO route_waypoints (
      route_id, booking_id, customer_id, sequence_order,
      address, lat, lng, status
    ) VALUES (
      v_route_id, v_booking.id, v_booking.customer_id, v_sequence,
      v_booking.full_address, v_booking.latitude, v_booking.longitude, 'pending'
    );

    v_sequence := v_sequence + 1;
  END LOOP;

  -- Update total waypoints
  UPDATE optimized_routes
  SET total_waypoints = v_sequence - 1
  WHERE id = v_route_id;

  RETURN v_route_id;
END;
$$ LANGUAGE plpgsql;

-- Function: Mark waypoint as completed
CREATE OR REPLACE FUNCTION complete_waypoint(
    p_waypoint_id UUID,
    p_completion_notes TEXT DEFAULT NULL
)
RETURNS BOOLEAN AS $$
BEGIN
  UPDATE route_waypoints
  SET
    status = 'completed',
    actual_departure = NOW(),
    completion_notes = p_completion_notes
  WHERE id = p_waypoint_id;

  RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- Function: Get route progress
CREATE OR REPLACE FUNCTION get_route_progress(p_route_id UUID)
RETURNS TABLE (
    total_waypoints INTEGER,
    completed_waypoints INTEGER,
    remaining_waypoints INTEGER,
    percent_complete DECIMAL,
    current_waypoint_id UUID,
    next_waypoint_id UUID
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*)::INTEGER as total_waypoints,
    COUNT(*) FILTER (WHERE rw.status = 'completed')::INTEGER as completed_waypoints,
    COUNT(*) FILTER (WHERE rw.status != 'completed')::INTEGER as remaining_waypoints,
    ROUND((COUNT(*) FILTER (WHERE rw.status = 'completed')::DECIMAL / NULLIF(COUNT(*), 0) * 100), 2) as percent_complete,
    (SELECT id FROM route_waypoints WHERE route_id = p_route_id AND status = 'in_progress' LIMIT 1) as current_waypoint_id,
    (SELECT id FROM route_waypoints WHERE route_id = p_route_id AND status = 'pending' ORDER BY sequence_order LIMIT 1) as next_waypoint_id
  FROM route_waypoints rw
  WHERE rw.route_id = p_route_id;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- ROW LEVEL SECURITY POLICIES
-- =====================================================
ALTER TABLE optimized_routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE route_waypoints ENABLE ROW LEVEL SECURITY;
ALTER TABLE route_optimization_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Employees can view their own routes"
ON optimized_routes FOR SELECT
USING (employee_id = auth.uid());

CREATE POLICY "Employees can create their own routes"
ON optimized_routes FOR INSERT
WITH CHECK (employee_id = auth.uid());

CREATE POLICY "Employees can update their own routes"
ON optimized_routes FOR UPDATE
USING (employee_id = auth.uid());

CREATE POLICY "Employees can delete their own routes"
ON optimized_routes FOR DELETE
USING (employee_id = auth.uid());

CREATE POLICY "Service role can manage all routes"
ON optimized_routes FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role')
WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

CREATE POLICY "Employees can view waypoints for their routes"
ON route_waypoints FOR SELECT
USING (
    route_id IN (
        SELECT id FROM optimized_routes
        WHERE employee_id = auth.uid()
    )
);

CREATE POLICY "Employees can manage waypoints for their routes"
ON route_waypoints FOR ALL
USING (
    route_id IN (
        SELECT id FROM optimized_routes
        WHERE employee_id = auth.uid()
    )
)
WITH CHECK (
    route_id IN (
        SELECT id FROM optimized_routes
        WHERE employee_id = auth.uid()
    )
);

CREATE POLICY "Service role can manage all waypoints"
ON route_waypoints FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role')
WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

CREATE POLICY "Employees can view their own optimization jobs"
ON route_optimization_jobs FOR SELECT
USING (employee_id = auth.uid());

CREATE POLICY "Service role can manage all optimization jobs"
ON route_optimization_jobs FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role')
WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

-- =====================================================
-- VIEWS
-- =====================================================
CREATE OR REPLACE VIEW routes_with_progress AS
SELECT
    r.*,
    e.first_name || ' ' || e.last_name AS employee_name,
    count(w.id) AS total_waypoints,
    count(w.id) FILTER (WHERE w.status = 'completed') AS completed_waypoints,
    count(w.id) FILTER (WHERE w.status = 'pending') AS pending_waypoints,
    round(
        (
            count(w.id) FILTER (WHERE w.status = 'completed')::DECIMAL
            / nullif(count(w.id), 0)
            * 100
        ),
        2
    ) AS percent_complete
FROM optimized_routes AS r
INNER JOIN employees AS e ON r.employee_id = e.id
LEFT JOIN route_waypoints AS w ON r.id = w.route_id
GROUP BY r.id, e.first_name, e.last_name;

COMMENT ON TABLE optimized_routes IS 'Optimized route plans for field technicians';
COMMENT ON TABLE route_waypoints IS 'Individual stops/waypoints in a route';
COMMENT ON TABLE route_optimization_jobs IS 'Background jobs for route calculation';
