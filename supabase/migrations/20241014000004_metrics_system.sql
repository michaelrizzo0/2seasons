-- =====================================================
-- Migration: Comprehensive Metrics Tracking System
-- Description: Production-ready metrics, SLOs, alerting, and time-series data
-- =====================================================

-- Enable TimescaleDB extension for efficient time-series data
CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;

-- =====================================================
-- ENUM TYPES
-- =====================================================

CREATE TYPE metric_type AS ENUM (
    'counter',      -- Monotonically increasing (e.g., total requests)
    'gauge',        -- Point-in-time value (e.g., active users)
    'histogram',    -- Distribution of values (e.g., response times)
    'summary'       -- Aggregated statistics
);

CREATE TYPE slo_status AS ENUM (
    'healthy',      -- Within SLO target
    'warning',      -- Approaching breach (burn rate high)
    'breached',     -- SLO target violated
    'critical'      -- Multiple consecutive breaches
);

CREATE TYPE alert_severity AS ENUM (
    'info',
    'warning',
    'critical',
    'emergency'
);

CREATE TYPE alert_channel AS ENUM (
    'email',
    'slack',
    'sms',
    'webhook'
);

-- =====================================================
-- TABLE: metrics_data
-- Core time-series metrics storage with hypertable optimization
-- =====================================================

CREATE TABLE metrics_data (
    id BIGSERIAL,

    -- Metric Identity
    metric_name VARCHAR(255) NOT NULL,
    metric_type METRIC_TYPE NOT NULL,

    -- Value (use appropriate field based on metric_type)
    value DOUBLE PRECISION NOT NULL,
    count BIGINT DEFAULT 1, -- For counters
    sum DOUBLE PRECISION,   -- For histograms/summaries
    min DOUBLE PRECISION,   -- For histograms
    max DOUBLE PRECISION,   -- For histograms

    -- Percentile values (for histograms)
    p50 DOUBLE PRECISION,
    p95 DOUBLE PRECISION,
    p99 DOUBLE PRECISION,

    -- Metadata & Tags for filtering
    tags JSONB DEFAULT '{}',

    -- Contextual Information
    user_id UUID,
    session_id VARCHAR(255),
    booking_id UUID,
    technician_id UUID,
    customer_id UUID,

    -- Request/Operation Context
    endpoint VARCHAR(500),
    http_method VARCHAR(10),
    status_code INTEGER,
    error_message TEXT,

    -- Timing
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    duration_ms DOUBLE PRECISION, -- For timing metrics

    -- System Context
    environment VARCHAR(50) DEFAULT 'production',
    service_name VARCHAR(100) DEFAULT '2seasons-hvac',
    host_name VARCHAR(255),

    PRIMARY KEY (timestamp, id)
);

-- Convert to TimescaleDB hypertable for efficient time-series queries
SELECT CREATE_HYPERTABLE(
    'metrics_data', 'timestamp',
    chunk_time_interval => INTERVAL '1 day',
    if_not_exists => TRUE
);

-- Create indexes for common queries
CREATE INDEX idx_metrics_name_time ON metrics_data (
    metric_name, timestamp DESC
);
CREATE INDEX idx_metrics_type_time ON metrics_data (
    metric_type, timestamp DESC
);
CREATE INDEX idx_metrics_tags ON metrics_data USING gin (tags);
CREATE INDEX idx_metrics_user ON metrics_data (
    user_id, timestamp DESC
) WHERE user_id IS NOT NULL;
CREATE INDEX idx_metrics_session ON metrics_data (
    session_id, timestamp DESC
) WHERE session_id IS NOT NULL;
CREATE INDEX idx_metrics_endpoint ON metrics_data (
    endpoint, timestamp DESC
) WHERE endpoint IS NOT NULL;
CREATE INDEX idx_metrics_status ON metrics_data (
    status_code, timestamp DESC
) WHERE status_code IS NOT NULL;

-- Compression policy: compress chunks older than 7 days
SELECT
    ADD_COMPRESSION_POLICY('metrics_data', INTERVAL '7 days', if_not_exists => TRUE);

-- Retention policy: drop data older than 13 months (keep 1 year + 1 month)
SELECT
    ADD_RETENTION_POLICY('metrics_data', INTERVAL '13 months', if_not_exists => TRUE);

-- =====================================================
-- TABLE: slo_definitions
-- Define Service Level Objectives and their targets
-- =====================================================

CREATE TABLE slo_definitions (
    id UUID PRIMARY KEY DEFAULT GEN_RANDOM_UUID(),

    -- SLO Identity
    name VARCHAR(255) NOT NULL UNIQUE,
    display_name VARCHAR(255) NOT NULL,
    description TEXT,
    -- 'performance', 'reliability', 'customer', 'business'
    category VARCHAR(100),

    -- SLO Target
    metric_name VARCHAR(255) NOT NULL,
    target_value DOUBLE PRECISION NOT NULL,
    comparison_operator VARCHAR(10) NOT NULL, -- '<', '>', '<=', '>=', '='

    -- Target expressed as percentage (e.g., 99.9% uptime)
    target_percentage DOUBLE PRECISION,

    -- Time Window
    -- Rolling window
    window_duration INTERVAL NOT NULL DEFAULT INTERVAL '30 days',
    evaluation_frequency INTERVAL DEFAULT INTERVAL '5 minutes',

    -- Error Budget
    error_budget_percentage DOUBLE PRECISION DEFAULT 0.1, -- 0.1% = 99.9% SLO

    -- Alerting Configuration
    alert_on_breach BOOLEAN DEFAULT TRUE,
    -- Alert at 80% of error budget consumed
    alert_threshold_percentage DOUBLE PRECISION DEFAULT 80,

    -- Burn Rate Thresholds (for fast/slow burn alerts)
    -- 1 hour to exhaust 30-day budget
    fast_burn_rate DOUBLE PRECISION DEFAULT 14.4,
    slow_burn_rate DOUBLE PRECISION DEFAULT 1.0,  -- Normal consumption rate

    -- Status
    active BOOLEAN DEFAULT TRUE,
    priority INTEGER DEFAULT 5, -- 1 (highest) to 10 (lowest)

    -- Contact & Documentation
    owner_email VARCHAR(255),
    runbook_url TEXT,
    dashboard_url TEXT,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID,

    CONSTRAINT valid_target CHECK (target_value > 0),
    CONSTRAINT valid_percentage CHECK (
        target_percentage >= 0 AND target_percentage <= 100
    ),
    CONSTRAINT valid_comparison CHECK (
        comparison_operator IN ('<', '>', '<=', '>=', '=')
    ),
    CONSTRAINT valid_priority CHECK (priority >= 1 AND priority <= 10)
);

CREATE INDEX idx_slo_active ON slo_definitions (active) WHERE active = TRUE;
CREATE INDEX idx_slo_category ON slo_definitions (category);
CREATE INDEX idx_slo_metric ON slo_definitions (metric_name);

-- =====================================================
-- TABLE: slo_violations
-- Track SLO breaches and error budget consumption
-- =====================================================

CREATE TABLE slo_violations (
    id UUID PRIMARY KEY DEFAULT GEN_RANDOM_UUID(),

    slo_id UUID NOT NULL REFERENCES slo_definitions (id) ON DELETE CASCADE,

    -- Violation Details
    detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ,
    duration_seconds INTEGER,

    -- Metrics at time of violation
    actual_value DOUBLE PRECISION NOT NULL,
    target_value DOUBLE PRECISION NOT NULL,
    deviation_percentage DOUBLE PRECISION,

    -- Error Budget Impact
    error_budget_consumed DOUBLE PRECISION, -- Percentage of error budget used
    error_budget_remaining DOUBLE PRECISION,
    burn_rate DOUBLE PRECISION, -- How fast error budget is being consumed

    -- Severity
    severity ALERT_SEVERITY NOT NULL DEFAULT 'warning',
    status SLO_STATUS NOT NULL DEFAULT 'breached',

    -- Alerting
    alert_sent BOOLEAN DEFAULT FALSE,
    alert_sent_at TIMESTAMPTZ,
    acknowledged BOOLEAN DEFAULT FALSE,
    acknowledged_at TIMESTAMPTZ,
    acknowledged_by UUID,

    -- Context & Root Cause
    context JSONB DEFAULT '{}',
    incident_url TEXT,
    root_cause TEXT,
    resolution_notes TEXT,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_slo_violations_slo ON slo_violations (
    slo_id, detected_at DESC
);
CREATE INDEX idx_slo_violations_unresolved ON slo_violations (
    slo_id, detected_at DESC
)
WHERE resolved_at IS NULL;
CREATE INDEX idx_slo_violations_severity ON slo_violations (
    severity, detected_at DESC
);
CREATE INDEX idx_slo_violations_status ON slo_violations (status);

-- =====================================================
-- TABLE: metric_aggregates
-- Pre-computed aggregations for fast dashboard queries
-- =====================================================

CREATE TABLE metric_aggregates (
    id BIGSERIAL,

    -- Aggregation Identity
    metric_name VARCHAR(255) NOT NULL,
    -- '1 minute', '5 minutes', '1 hour', '1 day'
    aggregation_window INTERVAL NOT NULL,
    window_start TIMESTAMPTZ NOT NULL,
    window_end TIMESTAMPTZ NOT NULL,

    -- Aggregated Values
    count BIGINT NOT NULL DEFAULT 0,
    sum DOUBLE PRECISION,
    avg DOUBLE PRECISION,
    min DOUBLE PRECISION,
    max DOUBLE PRECISION,
    stddev DOUBLE PRECISION,

    -- Percentiles
    p50 DOUBLE PRECISION,
    p90 DOUBLE PRECISION,
    p95 DOUBLE PRECISION,
    p99 DOUBLE PRECISION,

    -- For rate calculations
    rate_per_second DOUBLE PRECISION,

    -- Error tracking
    error_count BIGINT DEFAULT 0,
    error_rate DOUBLE PRECISION,

    -- Tags for filtering
    tags JSONB DEFAULT '{}',

    -- Computed timestamp
    timestamp TIMESTAMPTZ NOT NULL,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT NOW(),

    PRIMARY KEY (timestamp, id)
);

-- Convert to TimescaleDB hypertable
SELECT CREATE_HYPERTABLE(
    'metric_aggregates', 'timestamp',
    chunk_time_interval => INTERVAL '7 days',
    if_not_exists => TRUE
);

CREATE INDEX idx_aggregates_name_window ON metric_aggregates (
    metric_name, aggregation_window, timestamp DESC
);
CREATE INDEX idx_aggregates_tags ON metric_aggregates USING gin (tags);

-- Compression and retention for aggregates
SELECT
    ADD_COMPRESSION_POLICY('metric_aggregates', INTERVAL '30 days', if_not_exists => TRUE);
SELECT
    ADD_RETENTION_POLICY('metric_aggregates', INTERVAL '13 months', if_not_exists => TRUE);

-- =====================================================
-- TABLE: alert_rules
-- Configuration for metric-based alerts
-- =====================================================

CREATE TABLE alert_rules (
    id UUID PRIMARY KEY DEFAULT GEN_RANDOM_UUID(),

    -- Rule Identity
    name VARCHAR(255) NOT NULL UNIQUE,
    display_name VARCHAR(255) NOT NULL,
    description TEXT,

    -- Condition
    metric_name VARCHAR(255) NOT NULL,
    condition_operator VARCHAR(10) NOT NULL, -- '<', '>', '<=', '>=', '='
    threshold_value DOUBLE PRECISION NOT NULL,
    evaluation_window INTERVAL DEFAULT INTERVAL '5 minutes',
    -- Alert after N consecutive breaches
    consecutive_breaches INTEGER DEFAULT 1,

    -- Severity & Priority
    severity ALERT_SEVERITY NOT NULL DEFAULT 'warning',
    priority INTEGER DEFAULT 5,

    -- Notification Channels
    channels ALERT_CHANNEL [] DEFAULT ARRAY['email']::ALERT_CHANNEL [],
    email_recipients TEXT [], -- Array of email addresses
    slack_webhook_url TEXT,
    webhook_url TEXT,

    -- Throttling (prevent alert spam)
    cooldown_duration INTERVAL DEFAULT INTERVAL '15 minutes',
    last_alert_sent_at TIMESTAMPTZ,

    -- Status
    enabled BOOLEAN DEFAULT TRUE,

    -- Documentation
    runbook_url TEXT,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID,

    CONSTRAINT valid_threshold CHECK (threshold_value >= 0),
    CONSTRAINT valid_comparison_op CHECK (
        condition_operator IN ('<', '>', '<=', '>=', '=')
    ),
    CONSTRAINT valid_breaches CHECK (consecutive_breaches > 0)
);

CREATE INDEX idx_alert_rules_enabled ON alert_rules (enabled) WHERE enabled
= TRUE;
CREATE INDEX idx_alert_rules_metric ON alert_rules (metric_name);

-- =====================================================
-- TABLE: alert_history
-- Track all alert notifications sent
-- =====================================================

CREATE TABLE alert_history (
    id UUID PRIMARY KEY DEFAULT GEN_RANDOM_UUID(),

    alert_rule_id UUID REFERENCES alert_rules (id) ON DELETE SET NULL,
    slo_violation_id UUID REFERENCES slo_violations (id) ON DELETE SET NULL,

    -- Alert Details
    alert_name VARCHAR(255) NOT NULL,
    severity ALERT_SEVERITY NOT NULL,
    message TEXT NOT NULL,

    -- Trigger Values
    metric_value DOUBLE PRECISION,
    threshold_value DOUBLE PRECISION,

    -- Notification Status
    channel ALERT_CHANNEL NOT NULL,
    recipient VARCHAR(500), -- Email address, Slack channel, etc.
    sent_at TIMESTAMPTZ DEFAULT NOW(),
    delivered BOOLEAN DEFAULT FALSE,
    delivery_confirmed_at TIMESTAMPTZ,

    -- Response & Resolution
    acknowledged BOOLEAN DEFAULT FALSE,
    acknowledged_at TIMESTAMPTZ,
    acknowledged_by UUID,
    resolved_at TIMESTAMPTZ,

    -- Context
    context JSONB DEFAULT '{}',

    -- Error tracking
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,

    -- System fields
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_alert_history_rule ON alert_history (
    alert_rule_id, sent_at DESC
);
CREATE INDEX idx_alert_history_slo ON alert_history (
    slo_violation_id, sent_at DESC
);
CREATE INDEX idx_alert_history_unresolved ON alert_history (sent_at DESC)
WHERE resolved_at IS NULL;
CREATE INDEX idx_alert_history_severity ON alert_history (
    severity, sent_at DESC
);

-- =====================================================
-- MATERIALIZED VIEWS FOR DASHBOARDS
-- Pre-computed views for fast dashboard rendering
-- =====================================================

-- Real-time SLO status
CREATE MATERIALIZED VIEW slo_status_summary AS
SELECT
    sd.id,
    sd.name,
    sd.display_name,
    sd.category,
    sd.target_value,
    sd.target_percentage,
    sd.error_budget_percentage,

    -- Current status from latest violation
    COALESCE(
        (
            SELECT status FROM slo_violations
            WHERE slo_id = sd.id
            ORDER BY detected_at DESC
            LIMIT 1
        ),
        'healthy'::SLO_STATUS
    ) AS current_status,

    -- Error budget remaining
    COALESCE(
        (
            SELECT error_budget_remaining FROM slo_violations
            WHERE slo_id = sd.id
            ORDER BY detected_at DESC
            LIMIT 1
        ),
        sd.error_budget_percentage
    ) AS error_budget_remaining,

    -- Active violations count
    (
        SELECT COUNT(*) FROM slo_violations
        WHERE
            slo_id = sd.id
            AND resolved_at IS NULL
    ) AS active_violations,

    -- Total violations in last 30 days
    (
        SELECT COUNT(*) FROM slo_violations
        WHERE
            slo_id = sd.id
            AND detected_at > NOW() - INTERVAL '30 days'
    ) AS violations_last_30d,

    -- Last violation time
    (
        SELECT MAX(detected_at) FROM slo_violations
        WHERE slo_id = sd.id
    ) AS last_violation_at,

    NOW() AS last_updated
FROM slo_definitions AS sd
WHERE sd.active = TRUE;

CREATE UNIQUE INDEX idx_slo_status_summary_id ON slo_status_summary (id);
CREATE INDEX idx_slo_status_summary_status ON slo_status_summary (
    current_status
);
CREATE INDEX idx_slo_status_summary_category ON slo_status_summary (category);

-- Hourly metric aggregates for last 7 days
CREATE MATERIALIZED VIEW metrics_hourly_summary AS
SELECT
    metric_name,
    metric_type,
    TIME_BUCKET('1 hour', timestamp) AS hour,
    COUNT(*) AS count,
    AVG(value) AS avg_value,
    MIN(value) AS min_value,
    MAX(value) AS max_value,
    PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY value) AS p50,
    PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY value) AS p95,
    PERCENTILE_CONT(0.99) WITHIN GROUP (ORDER BY value) AS p99,
    AVG(duration_ms) AS avg_duration_ms,
    SUM(CASE WHEN status_code >= 400 THEN 1 ELSE 0 END) AS error_count,
    (
        SUM(CASE WHEN status_code >= 400 THEN 1 ELSE 0 END)::FLOAT
        / COUNT(*)::FLOAT
        * 100
    ) AS error_rate_pct
FROM metrics_data
WHERE timestamp > NOW() - INTERVAL '7 days'
GROUP BY hour, metric_name, metric_type
ORDER BY hour DESC, metric_name ASC;

CREATE INDEX idx_metrics_hourly_hour ON metrics_hourly_summary (hour DESC);
CREATE INDEX idx_metrics_hourly_name ON metrics_hourly_summary (
    metric_name, hour DESC
);

-- =====================================================
-- CONTINUOUS AGGREGATES (TimescaleDB)
-- Automatically maintained real-time aggregations
-- =====================================================

-- 1-minute continuous aggregate for real-time monitoring
CREATE MATERIALIZED VIEW metrics_1min_cagg
WITH (timescaledb.continuous) AS
SELECT
    metric_name,
    TIME_BUCKET('1 minute', timestamp) AS bucket,
    COUNT(*) AS count,
    AVG(value) AS avg,
    MIN(value) AS min,
    MAX(value) AS max,
    PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY value) AS p95,
    PERCENTILE_CONT(0.99) WITHIN GROUP (ORDER BY value) AS p99,
    SUM(CASE WHEN status_code >= 400 THEN 1 ELSE 0 END) AS error_count
FROM metrics_data
GROUP BY bucket, metric_name;

-- Refresh policy: update every minute
SELECT ADD_CONTINUOUS_AGGREGATE_POLICY(
    'metrics_1min_cagg',
    start_offset => INTERVAL '1 hour',
    end_offset => INTERVAL '1 minute',
    schedule_interval => INTERVAL '1 minute',
    if_not_exists => TRUE
);

-- 5-minute continuous aggregate for dashboards
CREATE MATERIALIZED VIEW metrics_5min_cagg
WITH (timescaledb.continuous) AS
SELECT
    metric_name,
    TIME_BUCKET('5 minutes', timestamp) AS bucket,
    COUNT(*) AS count,
    AVG(value) AS avg,
    MIN(value) AS min,
    MAX(value) AS max,
    PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY value) AS p50,
    PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY value) AS p95,
    PERCENTILE_CONT(0.99) WITHIN GROUP (ORDER BY value) AS p99,
    STDDEV(value) AS stddev,
    SUM(CASE WHEN status_code >= 400 THEN 1 ELSE 0 END) AS error_count,
    AVG(duration_ms) AS avg_duration_ms
FROM metrics_data
GROUP BY bucket, metric_name;

SELECT ADD_CONTINUOUS_AGGREGATE_POLICY(
    'metrics_5min_cagg',
    start_offset => INTERVAL '1 day',
    end_offset => INTERVAL '5 minutes',
    schedule_interval => INTERVAL '5 minutes',
    if_not_exists => TRUE
);

-- 1-hour continuous aggregate for historical analysis
CREATE MATERIALIZED VIEW metrics_1hour_cagg
WITH (timescaledb.continuous) AS
SELECT
    metric_name,
    metric_type,
    tags,
    TIME_BUCKET('1 hour', timestamp) AS bucket,
    COUNT(*) AS count,
    AVG(value) AS avg,
    MIN(value) AS min,
    MAX(value) AS max,
    PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY value) AS p50,
    PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY value) AS p90,
    PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY value) AS p95,
    PERCENTILE_CONT(0.99) WITHIN GROUP (ORDER BY value) AS p99,
    STDDEV(value) AS stddev,
    SUM(CASE WHEN status_code >= 400 THEN 1 ELSE 0 END) AS error_count,
    AVG(duration_ms) AS avg_duration_ms
FROM metrics_data
GROUP BY bucket, metric_name, metric_type, tags;

SELECT ADD_CONTINUOUS_AGGREGATE_POLICY(
    'metrics_1hour_cagg',
    start_offset => INTERVAL '1 week',
    end_offset => INTERVAL '1 hour',
    schedule_interval => INTERVAL '1 hour',
    if_not_exists => TRUE
);

-- =====================================================
-- HELPER FUNCTIONS
-- =====================================================

-- Calculate SLO compliance percentage
CREATE OR REPLACE FUNCTION CALCULATE_SLO_COMPLIANCE(
    p_slo_id UUID,
    p_start_time TIMESTAMPTZ DEFAULT NOW() - INTERVAL '30 days',
    p_end_time TIMESTAMPTZ DEFAULT NOW()
)
RETURNS TABLE (
    compliance_percentage DOUBLE PRECISION,
    total_measurements BIGINT,
    successful_measurements BIGINT,
    failed_measurements BIGINT
) AS $$
DECLARE
  v_slo slo_definitions%ROWTYPE;
  v_total BIGINT;
  v_successful BIGINT;
BEGIN
  SELECT * INTO v_slo FROM slo_definitions WHERE id = p_slo_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SLO not found: %', p_slo_id;
  END IF;

  -- Count total and successful measurements based on SLO condition
  EXECUTE format(
    'SELECT
      COUNT(*) as total,
      SUM(CASE WHEN value %s %s THEN 1 ELSE 0 END) as successful
    FROM metrics_data
    WHERE metric_name = %L
    AND timestamp BETWEEN %L AND %L',
    v_slo.comparison_operator,
    v_slo.target_value,
    v_slo.metric_name,
    p_start_time,
    p_end_time
  ) INTO v_total, v_successful;

  RETURN QUERY SELECT
    (v_successful::DOUBLE PRECISION / NULLIF(v_total, 0)::DOUBLE PRECISION * 100) as compliance_percentage,
    v_total as total_measurements,
    v_successful as successful_measurements,
    (v_total - v_successful) as failed_measurements;
END;
$$ LANGUAGE plpgsql STABLE;

-- Calculate error budget remaining
CREATE OR REPLACE FUNCTION CALCULATE_ERROR_BUDGET(
    p_slo_id UUID,
    p_window_start TIMESTAMPTZ DEFAULT NOW() - INTERVAL '30 days'
)
RETURNS TABLE (
    error_budget_percentage DOUBLE PRECISION,
    error_budget_consumed DOUBLE PRECISION,
    error_budget_remaining DOUBLE PRECISION,
    burn_rate DOUBLE PRECISION,
    time_to_exhaustion INTERVAL
) AS $$
DECLARE
  v_slo slo_definitions%ROWTYPE;
  v_compliance_pct DOUBLE PRECISION;
  v_total_budget DOUBLE PRECISION;
  v_consumed DOUBLE PRECISION;
  v_remaining DOUBLE PRECISION;
  v_burn_rate DOUBLE PRECISION;
  v_window_hours DOUBLE PRECISION;
BEGIN
  SELECT * INTO v_slo FROM slo_definitions WHERE id = p_slo_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SLO not found: %', p_slo_id;
  END IF;

  -- Get compliance
  SELECT compliance_percentage
  INTO v_compliance_pct
  FROM calculate_slo_compliance(p_slo_id, p_window_start, NOW());

  v_total_budget := v_slo.error_budget_percentage;
  v_consumed := GREATEST(0, v_slo.target_percentage - COALESCE(v_compliance_pct, 0));
  v_remaining := GREATEST(0, v_total_budget - v_consumed);

  -- Calculate burn rate (how fast we're consuming error budget)
  v_window_hours := EXTRACT(EPOCH FROM (NOW() - p_window_start)) / 3600;
  v_burn_rate := v_consumed / NULLIF(v_window_hours, 0);

  RETURN QUERY SELECT
    v_total_budget as error_budget_percentage,
    v_consumed as error_budget_consumed,
    v_remaining as error_budget_remaining,
    COALESCE(v_burn_rate, 0) as burn_rate,
    CASE
      WHEN v_burn_rate > 0 THEN make_interval(hours => (v_remaining / v_burn_rate)::INTEGER)
      ELSE NULL
    END as time_to_exhaustion;
END;
$$ LANGUAGE plpgsql STABLE;

-- Record a metric (helper function for applications)
CREATE OR REPLACE FUNCTION RECORD_METRIC(
    p_metric_name VARCHAR,
    p_value DOUBLE PRECISION,
    p_metric_type METRIC_TYPE DEFAULT 'gauge',
    p_tags JSONB DEFAULT '{}',
    p_user_id UUID DEFAULT NULL,
    p_session_id VARCHAR DEFAULT NULL,
    p_endpoint VARCHAR DEFAULT NULL,
    p_status_code INTEGER DEFAULT NULL,
    p_duration_ms DOUBLE PRECISION DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_id BIGINT;
BEGIN
  INSERT INTO metrics_data (
    metric_name,
    metric_type,
    value,
    tags,
    user_id,
    session_id,
    endpoint,
    status_code,
    duration_ms,
    timestamp
  ) VALUES (
    p_metric_name,
    p_metric_type,
    p_value,
    p_tags,
    p_user_id,
    p_session_id,
    p_endpoint,
    p_status_code,
    p_duration_ms,
    NOW()
  )
  RETURNING id INTO v_id;

  RETURN NULL; -- Return NULL as UUID since id is BIGSERIAL
END;
$$ LANGUAGE plpgsql;

-- Check SLO status and detect violations
CREATE OR REPLACE FUNCTION CHECK_SLO_VIOLATIONS()
RETURNS TABLE (
    slo_id UUID,
    slo_name VARCHAR,
    is_violated BOOLEAN,
    actual_value DOUBLE PRECISION,
    target_value DOUBLE PRECISION,
    error_budget_consumed DOUBLE PRECISION
) AS $$
BEGIN
  RETURN QUERY
  WITH slo_checks AS (
    SELECT
      sd.id,
      sd.name,
      sd.metric_name,
      sd.target_value,
      sd.comparison_operator,
      sd.target_percentage,
      (SELECT avg FROM metrics_1min_cagg
       WHERE metric_name = sd.metric_name
       ORDER BY bucket DESC
       LIMIT 1) as current_value,
      (SELECT * FROM calculate_error_budget(sd.id)) as error_budget
    FROM slo_definitions sd
    WHERE sd.active = TRUE
  )
  SELECT
    sc.id,
    sc.name,
    CASE
      WHEN sc.comparison_operator = '<' THEN sc.current_value >= sc.target_value
      WHEN sc.comparison_operator = '>' THEN sc.current_value <= sc.target_value
      WHEN sc.comparison_operator = '<=' THEN sc.current_value > sc.target_value
      WHEN sc.comparison_operator = '>=' THEN sc.current_value < sc.target_value
      WHEN sc.comparison_operator = '=' THEN sc.current_value != sc.target_value
      ELSE FALSE
    END as is_violated,
    sc.current_value,
    sc.target_value,
    (sc.error_budget).error_budget_consumed
  FROM slo_checks sc;
END;
$$ LANGUAGE plpgsql STABLE;

-- Refresh materialized views
CREATE OR REPLACE FUNCTION REFRESH_METRICS_VIEWS()
RETURNS VOID AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY slo_status_summary;
  REFRESH MATERIALIZED VIEW CONCURRENTLY metrics_hourly_summary;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- TRIGGERS
-- =====================================================

-- Auto-update updated_at timestamp
CREATE TRIGGER trigger_slo_definitions_updated_at
BEFORE UPDATE ON slo_definitions
FOR EACH ROW
EXECUTE FUNCTION UPDATE_UPDATED_AT_COLUMN();

CREATE TRIGGER trigger_slo_violations_updated_at
BEFORE UPDATE ON slo_violations
FOR EACH ROW
EXECUTE FUNCTION UPDATE_UPDATED_AT_COLUMN();

CREATE TRIGGER trigger_alert_rules_updated_at
BEFORE UPDATE ON alert_rules
FOR EACH ROW
EXECUTE FUNCTION UPDATE_UPDATED_AT_COLUMN();

-- Auto-calculate violation duration when resolved
CREATE OR REPLACE FUNCTION CALCULATE_VIOLATION_DURATION()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.resolved_at IS NOT NULL AND OLD.resolved_at IS NULL THEN
    NEW.duration_seconds := EXTRACT(EPOCH FROM (NEW.resolved_at - NEW.detected_at))::INTEGER;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_calculate_violation_duration
BEFORE UPDATE ON slo_violations
FOR EACH ROW
EXECUTE FUNCTION CALCULATE_VIOLATION_DURATION();

-- =====================================================
-- SEED INITIAL SLO DEFINITIONS
-- =====================================================

INSERT INTO slo_definitions (
    name,
    display_name,
    description,
    category,
    metric_name,
    target_value,
    comparison_operator,
    target_percentage,
    window_duration,
    error_budget_percentage,
    owner_email,
    priority
)
VALUES
-- 1. System Uptime (Target: 99.9%)
(
    'system_uptime',
    'System Uptime',
    'System availability and uptime',
    'reliability',
    'system.availability',
    99.9,
    '>=',
    99.9,
    INTERVAL '30 days',
    0.1,
    'ops@2seasons.com',
    1
),

-- 2. API Response Times (Target: <200ms p95)
(
    'api_response_p95',
    'API Response Time (P95)',
    'API response time 95th percentile under 200ms',
    'performance',
    'api.response_time',
    200,
    '<=',
    95.0,
    INTERVAL '30 days',
    5.0,
    'ops@2seasons.com',
    1
),

-- 3. Error Rates (Target: <0.1%)
(
    'error_rate',
    'Error Rate',
    'API error rate below 0.1%',
    'reliability',
    'api.error_rate',
    0.1,
    '<=',
    99.9,
    INTERVAL '30 days',
    0.1,
    'ops@2seasons.com',
    1
),

-- 4. User Session Duration (Track engagement)
(
    'session_duration',
    'User Session Duration',
    'Average user session duration',
    'customer',
    'user.session_duration',
    300,
    '>=',
    NULL,
    INTERVAL '7 days',
    NULL,
    'product@2seasons.com',
    3
),

-- 5. Feature Adoption Rates (Track feature usage)
(
    'feature_adoption',
    'Feature Adoption Rate',
    'Percentage of active users using new features',
    'customer',
    'feature.adoption_rate',
    20,
    '>=',
    NULL,
    INTERVAL '30 days',
    NULL,
    'product@2seasons.com',
    4
),

-- 6. Customer Satisfaction (CSAT from reviews)
(
    'customer_satisfaction',
    'Customer Satisfaction (CSAT)',
    'Customer satisfaction score from reviews',
    'customer',
    'customer.satisfaction_score',
    4.5,
    '>=',
    90.0,
    INTERVAL '30 days',
    10.0,
    'support@2seasons.com',
    2
),

-- 7. Booking Conversion Rate (Completed vs abandoned)
(
    'booking_conversion',
    'Booking Conversion Rate',
    'Percentage of started bookings that complete',
    'business',
    'booking.conversion_rate',
    70,
    '>=',
    NULL,
    INTERVAL '30 days',
    NULL,
    'sales@2seasons.com',
    3
),

-- 8. Revenue Per Technician (Performance metric)
(
    'revenue_per_tech',
    'Revenue Per Technician',
    'Average revenue per technician per day',
    'business',
    'business.revenue_per_tech',
    1000,
    '>=',
    NULL,
    INTERVAL '30 days',
    NULL,
    'finance@2seasons.com',
    3
),

-- 9. Average Response Time (Customer support)
(
    'support_response_time',
    'Support Response Time',
    'Average customer support response time',
    'customer',
    'support.response_time',
    3600,
    '<=',
    95.0,
    INTERVAL '7 days',
    5.0,
    'support@2seasons.com',
    2
)
ON CONFLICT (name) DO NOTHING;

-- =====================================================
-- SCHEDULED JOBS (using pg_cron if available)
-- =====================================================

-- Note: Requires pg_cron extension
-- Refresh materialized views every 5 minutes
-- SELECT cron.schedule('refresh-metrics-views', '*/5 * * * *', 'SELECT refresh_metrics_views()');

-- Check for SLO violations every minute
-- SELECT cron.schedule('check-slo-violations', '* * * * *', 'SELECT * FROM check_slo_violations()');

-- =====================================================
-- COMMENTS FOR DOCUMENTATION
-- =====================================================

COMMENT ON TABLE metrics_data IS 'Time-series metrics data with TimescaleDB hypertable optimization';
COMMENT ON TABLE slo_definitions IS 'Service Level Objective definitions with targets and error budgets';
COMMENT ON TABLE slo_violations IS 'Track SLO breaches and error budget consumption';
COMMENT ON TABLE metric_aggregates IS 'Pre-computed metric aggregations for fast queries';
COMMENT ON TABLE alert_rules IS 'Metric-based alert configuration';
COMMENT ON TABLE alert_history IS 'Complete history of all alerts sent';

COMMENT ON COLUMN metrics_data.tags IS 'JSONB tags for flexible filtering (e.g., {"environment": "production", "region": "us-east"})';
COMMENT ON COLUMN slo_definitions.error_budget_percentage IS 'Allowed failure percentage (e.g., 0.1% for 99.9% uptime SLO)';
COMMENT ON COLUMN slo_definitions.fast_burn_rate IS 'Burn rate threshold for fast alerts (e.g., 14.4 = 1hr to exhaust 30d budget)';
COMMENT ON COLUMN slo_violations.burn_rate IS 'Rate at which error budget is being consumed';

-- Grant permissions (adjust based on your RLS policies)
-- GRANT SELECT ON ALL TABLES IN SCHEMA public TO authenticated;
-- GRANT INSERT ON metrics_data TO authenticated;
