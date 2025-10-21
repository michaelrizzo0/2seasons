/**
 * Offline Job Mode
 * Support for offline job completion with sync queue
 */

-- =====================================================
-- OFFLINE SYNC QUEUE TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS offline_sync_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Employee/Technician
    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,

    -- Action Details
    action_type TEXT NOT NULL CHECK (action_type IN (
        'job_completion', 'booking_update', 'time_entry', 'photo_upload',
        'signature_capture',
        'equipment_scan',
        'notes_update',
        'customer_info_update'
    )),

    entity_type TEXT NOT NULL CHECK (entity_type IN (
        'booking',
        'work_history',
        'time_entry',
        'customer',
        'equipment',
        'invoice'
    )),

    entity_id UUID,

    -- Payload
    payload JSONB NOT NULL,
    attachments JSONB DEFAULT '[]', -- Base64 encoded or URLs

    -- Sync Status
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
        'pending', 'syncing', 'synced', 'failed', 'conflict'
    )),

    -- Timing
    created_offline_at TIMESTAMPTZ NOT NULL, -- When created offline
    synced_at TIMESTAMPTZ,
    failed_at TIMESTAMPTZ,

    -- Error Handling
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,

    -- Conflict Resolution
    conflict_data JSONB,
    resolved_by UUID REFERENCES employees (id),
    resolved_at TIMESTAMPTZ,

    -- Metadata
    device_info JSONB DEFAULT '{}',
    network_info JSONB DEFAULT '{}',

    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_offline_sync_queue_employee ON offline_sync_queue (
    employee_id
);
CREATE INDEX idx_offline_sync_queue_status ON offline_sync_queue (status);
CREATE INDEX idx_offline_sync_queue_action_type ON offline_sync_queue (
    action_type
);
CREATE INDEX idx_offline_sync_queue_created_offline ON offline_sync_queue (
    created_offline_at DESC
);
CREATE INDEX idx_offline_sync_queue_pending ON offline_sync_queue (
    status, created_offline_at
)
WHERE status = 'pending';

-- =====================================================
-- OFFLINE CACHE METADATA TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS offline_cache_metadata (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,

    -- Cache Info
    cache_key TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_ids UUID [] DEFAULT '{}',

    -- Cache Details
    cached_at TIMESTAMPTZ NOT NULL,
    expires_at TIMESTAMPTZ,
    size_bytes INTEGER,

    -- Version Control
    version INTEGER DEFAULT 1,
    checksum TEXT,

    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    CONSTRAINT unique_employee_cache_key UNIQUE (employee_id, cache_key)
);

CREATE INDEX idx_offline_cache_employee ON offline_cache_metadata (employee_id);
CREATE INDEX idx_offline_cache_expires ON offline_cache_metadata (expires_at)
WHERE expires_at IS NOT NULL;

-- =====================================================
-- OFFLINE SESSIONS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS offline_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,

    -- Session Details
    started_at TIMESTAMPTZ NOT NULL,
    ended_at TIMESTAMPTZ,
    duration_minutes INTEGER GENERATED ALWAYS AS (
        CASE
            WHEN ended_at IS NOT NULL
                THEN extract(EPOCH FROM (ended_at - started_at)) / 60
        END
    ) STORED,

    -- Session Stats
    actions_queued INTEGER DEFAULT 0,
    actions_synced INTEGER DEFAULT 0,
    bytes_cached BIGINT DEFAULT 0,

    -- Device Info
    device_type TEXT,
    os_version TEXT,
    app_version TEXT,
    location_lat DECIMAL(10, 8),
    location_lng DECIMAL(11, 8),

    -- Network Info
    went_offline_at TIMESTAMPTZ,
    came_online_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_offline_sessions_employee ON offline_sessions (employee_id);
CREATE INDEX idx_offline_sessions_started ON offline_sessions (started_at DESC);

-- =====================================================
-- AUTO-UPDATE TRIGGERS
-- =====================================================
CREATE OR REPLACE FUNCTION update_offline_sync_queue_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_offline_sync_queue_updated_at
BEFORE UPDATE ON offline_sync_queue
FOR EACH ROW
EXECUTE FUNCTION update_offline_sync_queue_updated_at();

-- =====================================================
-- DATABASE FUNCTIONS
-- =====================================================

-- Function: Process sync queue item
CREATE OR REPLACE FUNCTION process_sync_queue_item(
    p_queue_id UUID
) RETURNS BOOLEAN AS $$
DECLARE
  v_item RECORD;
  v_success BOOLEAN;
BEGIN
  -- Get queue item
  SELECT * INTO v_item
  FROM offline_sync_queue
  WHERE id = p_queue_id
    AND status = 'pending'
    AND retry_count < max_retries;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  -- Mark as syncing
  UPDATE offline_sync_queue
  SET status = 'syncing'
  WHERE id = p_queue_id;

  -- Process based on action_type
  -- Note: Actual processing would be done in application layer
  -- This function is a placeholder for future enhancements

  RETURN true;
END;
$$ LANGUAGE plpgsql;

-- Function: Mark queue item as synced
CREATE OR REPLACE FUNCTION mark_sync_queue_synced(
    p_queue_id UUID
) RETURNS BOOLEAN AS $$
BEGIN
  UPDATE offline_sync_queue
  SET
    status = 'synced',
    synced_at = NOW()
  WHERE id = p_queue_id
    AND status IN ('pending', 'syncing');

  -- Update session stats
  UPDATE offline_sessions
  SET actions_synced = actions_synced + 1
  WHERE employee_id = (SELECT employee_id FROM offline_sync_queue WHERE id = p_queue_id)
    AND ended_at IS NULL;

  RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- Function: Mark queue item as failed
CREATE OR REPLACE FUNCTION mark_sync_queue_failed(
    p_queue_id UUID,
    p_error_message TEXT
) RETURNS BOOLEAN AS $$
BEGIN
  UPDATE offline_sync_queue
  SET
    status = CASE
      WHEN retry_count + 1 >= max_retries THEN 'failed'
      ELSE 'pending'
    END,
    retry_count = retry_count + 1,
    failed_at = NOW(),
    error_message = p_error_message
  WHERE id = p_queue_id
    AND status IN ('pending', 'syncing');

  RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- Function: Get pending sync items for employee
CREATE OR REPLACE FUNCTION get_pending_sync_items(
    p_employee_id UUID,
    p_limit INTEGER DEFAULT 50
) RETURNS TABLE (
    id UUID,
    action_type TEXT,
    entity_type TEXT,
    entity_id UUID,
    payload JSONB,
    created_offline_at TIMESTAMPTZ,
    retry_count INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    q.id,
    q.action_type,
    q.entity_type,
    q.entity_id,
    q.payload,
    q.created_offline_at,
    q.retry_count
  FROM offline_sync_queue q
  WHERE q.employee_id = p_employee_id
    AND q.status = 'pending'
    AND q.retry_count < q.max_retries
  ORDER BY q.created_offline_at ASC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- ROW LEVEL SECURITY POLICIES
-- =====================================================

-- Enable RLS
ALTER TABLE offline_sync_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE offline_cache_metadata ENABLE ROW LEVEL SECURITY;
ALTER TABLE offline_sessions ENABLE ROW LEVEL SECURITY;

-- Sync Queue: Employees can manage their own queue
CREATE POLICY "Employees can view their own sync queue"
ON offline_sync_queue FOR SELECT
USING (employee_id = auth.uid());

CREATE POLICY "Employees can manage their own sync queue"
ON offline_sync_queue FOR ALL
USING (employee_id = auth.uid())
WITH CHECK (employee_id = auth.uid());

-- Cache Metadata: Employees can manage their own cache
CREATE POLICY "Employees can manage their own cache"
ON offline_cache_metadata FOR ALL
USING (employee_id = auth.uid())
WITH CHECK (employee_id = auth.uid());

-- Offline Sessions: Employees can view their own sessions
CREATE POLICY "Employees can view their own sessions"
ON offline_sessions FOR SELECT
USING (employee_id = auth.uid());

CREATE POLICY "Employees can create their own sessions"
ON offline_sessions FOR INSERT
WITH CHECK (employee_id = auth.uid());

-- Service role can manage all
CREATE POLICY "Service role can manage sync queue"
ON offline_sync_queue FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role')
WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

CREATE POLICY "Service role can manage cache"
ON offline_cache_metadata FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role')
WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

CREATE POLICY "Service role can manage sessions"
ON offline_sessions FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role')
WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

-- =====================================================
-- VIEWS
-- =====================================================

-- View: Sync queue with employee details
CREATE OR REPLACE VIEW offline_sync_queue_detail AS
SELECT
    q.*,
    e.email AS employee_email,
    e.position AS employee_position,
    e.first_name || ' ' || e.last_name AS employee_name
FROM offline_sync_queue AS q
INNER JOIN employees AS e ON q.employee_id = e.id;

COMMENT ON TABLE offline_sync_queue IS 'Queue of actions performed offline awaiting sync';
COMMENT ON TABLE offline_cache_metadata IS 'Metadata about cached data for offline access';
COMMENT ON TABLE offline_sessions IS 'Tracking of offline work sessions';
