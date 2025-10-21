-- Google Calendar Sync System
-- This migration creates tables for managing Google Calendar OAuth connections,
-- sync history, and event mappings for two-way sync between bookings and calendar events

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Table: google_calendar_connections
-- Stores OAuth tokens and connection status for each employee
CREATE TABLE IF NOT EXISTS google_calendar_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,

    -- OAuth credentials (encrypted)
    access_token TEXT NOT NULL,
    refresh_token TEXT NOT NULL,
    token_expiry TIMESTAMPTZ NOT NULL,

    -- Google account info
    google_email VARCHAR(255) NOT NULL,
    google_calendar_id VARCHAR(255) NOT NULL DEFAULT 'primary',

    -- Sync preferences
    sync_enabled BOOLEAN NOT NULL DEFAULT true,
    auto_sync BOOLEAN NOT NULL DEFAULT true,
    sync_direction VARCHAR(20) NOT NULL DEFAULT 'bidirectional' CHECK (
        sync_direction IN ('bidirectional', 'to_google', 'from_google')
    ),

    -- Notification settings
    push_channel_id VARCHAR(255),
    push_channel_resource_id VARCHAR(255),
    push_channel_expiry TIMESTAMPTZ,

    -- Sync settings
    sync_past_days INTEGER NOT NULL DEFAULT 7,
    sync_future_days INTEGER NOT NULL DEFAULT 90,

    -- Status tracking
    connection_status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (
        connection_status IN ('active', 'expired', 'revoked', 'error')
    ),
    last_sync_at TIMESTAMPTZ,
    last_sync_status VARCHAR(20) CHECK (
        last_sync_status IN ('success', 'partial', 'failed')
    ),
    last_error TEXT,

    -- Metadata
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    -- Constraints
    UNIQUE (employee_id),
    UNIQUE (google_email)
);

-- Table: calendar_sync_log
-- Tracks sync operations history and debugging information
CREATE TABLE IF NOT EXISTS calendar_sync_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    connection_id UUID NOT NULL REFERENCES google_calendar_connections (
        id
    ) ON DELETE CASCADE,

    -- Sync details
    sync_type VARCHAR(20) NOT NULL CHECK (
        sync_type IN ('manual', 'auto', 'webhook', 'initial')
    ),
    sync_direction VARCHAR(20) NOT NULL CHECK (
        sync_direction IN ('bidirectional', 'to_google', 'from_google')
    ),

    -- Results
    status VARCHAR(20) NOT NULL CHECK (
        status IN ('started', 'success', 'partial', 'failed')
    ),
    events_synced INTEGER NOT NULL DEFAULT 0,
    events_created INTEGER NOT NULL DEFAULT 0,
    events_updated INTEGER NOT NULL DEFAULT 0,
    events_deleted INTEGER NOT NULL DEFAULT 0,

    -- Error tracking
    errors_count INTEGER NOT NULL DEFAULT 0,
    error_details JSONB,

    -- Performance metrics
    duration_ms INTEGER,

    -- Sync window
    sync_start_date DATE,
    sync_end_date DATE,

    -- Metadata
    started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at TIMESTAMPTZ,

    -- Audit
    triggered_by VARCHAR(50),
    metadata JSONB
);

-- Table: calendar_event_mappings
-- Maps bookings to Google Calendar events for two-way sync
CREATE TABLE IF NOT EXISTS calendar_event_mappings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    connection_id UUID NOT NULL REFERENCES google_calendar_connections (
        id
    ) ON DELETE CASCADE,

    -- Mapping
    booking_id UUID NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
    google_event_id VARCHAR(255) NOT NULL,
    google_calendar_id VARCHAR(255) NOT NULL,

    -- Sync status
    last_synced_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    sync_status VARCHAR(20) NOT NULL DEFAULT 'synced' CHECK (
        sync_status IN ('synced', 'pending', 'error', 'conflict')
    ),

    -- Conflict resolution
    booking_version INTEGER NOT NULL DEFAULT 1,
    google_version VARCHAR(50),
    last_modified_source VARCHAR(20) CHECK (
        last_modified_source IN ('booking', 'google', 'system')
    ),

    -- Event details snapshot (for conflict detection)
    booking_snapshot JSONB,
    google_snapshot JSONB,

    -- Metadata
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    -- Constraints
    UNIQUE (booking_id, connection_id),
    UNIQUE (google_event_id, connection_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_google_calendar_connections_employee ON google_calendar_connections (
    employee_id
);
CREATE INDEX IF NOT EXISTS idx_google_calendar_connections_status ON google_calendar_connections (
    connection_status
) WHERE sync_enabled
= true;
CREATE INDEX IF NOT EXISTS idx_google_calendar_connections_sync ON google_calendar_connections (
    last_sync_at
) WHERE sync_enabled
= true
AND connection_status = 'active';
CREATE INDEX IF NOT EXISTS idx_google_calendar_connections_token_expiry ON google_calendar_connections (
    token_expiry
) WHERE connection_status
= 'active';

CREATE INDEX IF NOT EXISTS idx_calendar_sync_log_connection ON calendar_sync_log (
    connection_id
);
CREATE INDEX IF NOT EXISTS idx_calendar_sync_log_status ON calendar_sync_log (
    status, started_at DESC
);
CREATE INDEX IF NOT EXISTS idx_calendar_sync_log_created ON calendar_sync_log (
    started_at DESC
);

CREATE INDEX IF NOT EXISTS idx_calendar_event_mappings_booking ON calendar_event_mappings (
    booking_id
);
CREATE INDEX IF NOT EXISTS idx_calendar_event_mappings_connection ON calendar_event_mappings (
    connection_id
);
CREATE INDEX IF NOT EXISTS idx_calendar_event_mappings_google_event ON calendar_event_mappings (
    google_event_id
);
CREATE INDEX IF NOT EXISTS idx_calendar_event_mappings_sync_status ON calendar_event_mappings (
    sync_status
) WHERE sync_status
!= 'synced';
CREATE INDEX IF NOT EXISTS idx_calendar_event_mappings_last_synced ON calendar_event_mappings (
    last_synced_at
);

-- Function: Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_calendar_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_google_calendar_connections_updated_at
BEFORE UPDATE ON google_calendar_connections
FOR EACH ROW
EXECUTE FUNCTION update_calendar_updated_at();

CREATE TRIGGER update_calendar_event_mappings_updated_at
BEFORE UPDATE ON calendar_event_mappings
FOR EACH ROW
EXECUTE FUNCTION update_calendar_updated_at();

-- Function: Get active connections needing token refresh
CREATE OR REPLACE FUNCTION get_connections_needing_refresh(
    buffer_minutes INTEGER DEFAULT 30
)
RETURNS TABLE (
    connection_id UUID,
    employee_id UUID,
    refresh_token TEXT,
    token_expiry TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        id,
        gcc.employee_id,
        gcc.refresh_token,
        gcc.token_expiry
    FROM google_calendar_connections gcc
    WHERE connection_status = 'active'
        AND sync_enabled = true
        AND token_expiry <= NOW() + (buffer_minutes || ' minutes')::INTERVAL
    ORDER BY token_expiry ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Get connections needing sync
CREATE OR REPLACE FUNCTION get_connections_needing_sync(
    interval_minutes INTEGER DEFAULT 15
)
RETURNS TABLE (
    connection_id UUID,
    employee_id UUID,
    google_email VARCHAR,
    google_calendar_id VARCHAR,
    last_sync_at TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        id,
        gcc.employee_id,
        gcc.google_email,
        gcc.google_calendar_id,
        gcc.last_sync_at
    FROM google_calendar_connections gcc
    WHERE connection_status = 'active'
        AND sync_enabled = true
        AND auto_sync = true
        AND (
            last_sync_at IS NULL
            OR last_sync_at <= NOW() - (interval_minutes || ' minutes')::INTERVAL
        )
    ORDER BY COALESCE(last_sync_at, '1970-01-01'::TIMESTAMPTZ) ASC
    LIMIT 50; -- Process in batches
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Get bookings needing sync
CREATE OR REPLACE FUNCTION get_bookings_needing_sync(p_connection_id UUID)
RETURNS TABLE (
    booking_id UUID,
    mapping_exists BOOLEAN,
    google_event_id VARCHAR,
    booking_data JSONB
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        b.id,
        (cem.id IS NOT NULL) as mapping_exists,
        cem.google_event_id,
        jsonb_build_object(
            'id', b.id,
            'title', COALESCE(s.name, 'Service Appointment'),
            'start_time', b.preferred_date,
            'end_time', b.preferred_date + INTERVAL '2 hours', -- Default duration
            'customer_name', c.name,
            'customer_email', c.email,
            'customer_phone', c.phone,
            'address', COALESCE(a.street, '') || ', ' || COALESCE(a.city, '') || ', ' || COALESCE(a.state, ''),
            'status', b.status,
            'service', s.name,
            'notes', b.notes
        ) as booking_data
    FROM bookings b
    JOIN google_calendar_connections gcc ON gcc.employee_id = b.assigned_to
    LEFT JOIN calendar_event_mappings cem ON cem.booking_id = b.id AND cem.connection_id = p_connection_id
    LEFT JOIN clients c ON c.id = b.client_id
    LEFT JOIN addresses a ON a.id = b.address_id
    LEFT JOIN services s ON s.id = b.service_id
    WHERE gcc.id = p_connection_id
        AND b.status IN ('scheduled', 'confirmed', 'in_progress')
        AND b.preferred_date >= CURRENT_DATE - (SELECT sync_past_days FROM google_calendar_connections WHERE id = p_connection_id)
        AND b.preferred_date <= CURRENT_DATE + (SELECT sync_future_days FROM google_calendar_connections WHERE id = p_connection_id)
        AND (
            cem.id IS NULL -- No mapping exists
            OR cem.sync_status = 'pending' -- Pending sync
            OR b.updated_at > cem.last_synced_at -- Booking updated since last sync
        )
    ORDER BY b.preferred_date ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Record sync attempt
CREATE OR REPLACE FUNCTION record_sync_attempt(
    p_connection_id UUID,
    p_sync_type VARCHAR,
    p_sync_direction VARCHAR,
    p_status VARCHAR,
    p_events_synced INTEGER DEFAULT 0,
    p_events_created INTEGER DEFAULT 0,
    p_events_updated INTEGER DEFAULT 0,
    p_events_deleted INTEGER DEFAULT 0,
    p_errors_count INTEGER DEFAULT 0,
    p_error_details JSONB DEFAULT null,
    p_duration_ms INTEGER DEFAULT null,
    p_triggered_by VARCHAR DEFAULT null
) RETURNS UUID AS $$
DECLARE
    v_sync_log_id UUID;
BEGIN
    INSERT INTO calendar_sync_log (
        connection_id,
        sync_type,
        sync_direction,
        status,
        events_synced,
        events_created,
        events_updated,
        events_deleted,
        errors_count,
        error_details,
        duration_ms,
        triggered_by,
        completed_at
    ) VALUES (
        p_connection_id,
        p_sync_type,
        p_sync_direction,
        p_status,
        p_events_synced,
        p_events_created,
        p_events_updated,
        p_events_deleted,
        p_errors_count,
        p_error_details,
        p_duration_ms,
        p_triggered_by,
        CASE WHEN p_status IN ('success', 'partial', 'failed') THEN NOW() ELSE NULL END
    ) RETURNING id INTO v_sync_log_id;

    -- Update connection sync status
    UPDATE google_calendar_connections
    SET
        last_sync_at = CASE WHEN p_status IN ('success', 'partial') THEN NOW() ELSE last_sync_at END,
        last_sync_status = CASE WHEN p_status IN ('success', 'partial', 'failed') THEN p_status ELSE last_sync_status END,
        last_error = CASE WHEN p_status = 'failed' THEN COALESCE(p_error_details->>'message', 'Unknown error') ELSE last_error END
    WHERE id = p_connection_id;

    RETURN v_sync_log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RLS Policies
ALTER TABLE google_calendar_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendar_sync_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendar_event_mappings ENABLE ROW LEVEL SECURITY;

-- Policy: Employees can manage their own connections
CREATE POLICY google_calendar_connections_employee_policy ON google_calendar_connections
FOR ALL
USING (
    employee_id = auth.uid()
    OR EXISTS (
        SELECT 1 FROM employees
        WHERE
            id = auth.uid()
            AND role IN ('admin', 'manager')
    )
);

-- Policy: Employees can view their own sync logs
CREATE POLICY calendar_sync_log_employee_policy ON calendar_sync_log
FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM google_calendar_connections
        WHERE
            google_calendar_connections.id = calendar_sync_log.connection_id
            AND (
                google_calendar_connections.employee_id = auth.uid()
                OR EXISTS (
                    SELECT 1 FROM employees
                    WHERE
                        id = auth.uid()
                        AND role IN ('admin', 'manager')
                )
            )
    )
);

-- Policy: Service role can insert sync logs
CREATE POLICY calendar_sync_log_service_policy ON calendar_sync_log
FOR INSERT
WITH CHECK (true);

-- Policy: Employees can view their event mappings
CREATE POLICY calendar_event_mappings_employee_policy ON calendar_event_mappings
FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM google_calendar_connections
        WHERE
            google_calendar_connections.id
            = calendar_event_mappings.connection_id
            AND (
                google_calendar_connections.employee_id = auth.uid()
                OR EXISTS (
                    SELECT 1 FROM employees
                    WHERE
                        id = auth.uid()
                        AND role IN ('admin', 'manager')
                )
            )
    )
);

-- Grant permissions
GRANT SELECT,
INSERT,
UPDATE,
DELETE ON google_calendar_connections TO authenticated;
GRANT SELECT ON calendar_sync_log TO authenticated;
GRANT INSERT ON calendar_sync_log TO service_role;
GRANT SELECT,
INSERT,
UPDATE,
DELETE ON calendar_event_mappings TO authenticated;

-- Function permissions
GRANT EXECUTE ON FUNCTION get_connections_needing_refresh TO service_role;
GRANT EXECUTE ON FUNCTION get_connections_needing_sync TO service_role;
GRANT EXECUTE ON FUNCTION get_bookings_needing_sync TO authenticated,
service_role;
GRANT EXECUTE ON FUNCTION record_sync_attempt TO authenticated, service_role;

-- Comments
COMMENT ON TABLE google_calendar_connections IS 'Stores Google Calendar OAuth connections and sync preferences for employees';
COMMENT ON TABLE calendar_sync_log IS 'Tracks history and status of calendar sync operations';
COMMENT ON TABLE calendar_event_mappings IS 'Maps bookings to Google Calendar events for two-way synchronization';

COMMENT ON COLUMN google_calendar_connections.access_token IS 'Encrypted OAuth access token for Google Calendar API';
COMMENT ON COLUMN google_calendar_connections.refresh_token IS 'Encrypted OAuth refresh token for token renewal';
COMMENT ON COLUMN google_calendar_connections.sync_direction IS 'Direction of sync: bidirectional, to_google, or from_google';
COMMENT ON COLUMN google_calendar_connections.push_channel_id IS 'Google Calendar API push notification channel ID';
COMMENT ON COLUMN calendar_event_mappings.booking_snapshot IS 'Snapshot of booking data at last sync for conflict detection';
COMMENT ON COLUMN calendar_event_mappings.google_snapshot IS 'Snapshot of Google event data at last sync for conflict detection';
