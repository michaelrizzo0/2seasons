-- Anomaly Detection System
-- Early warning system for detecting unusual patterns in business metrics

-- =====================================================
-- ANOMALY RULES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS anomaly_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Rule details
    name TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL CHECK (category IN (
        'revenue', 'bookings', 'cancellations', 'payment_failures',
        'technician_performance', 'customer_complaints', 'equipment_failures',
        'inventory', 'response_time', 'conversion_rate', 'custom'
    )),

    -- Detection configuration
    metric_name TEXT NOT NULL,
    metric_source TEXT NOT NULL CHECK (metric_source IN (
        'bookings', 'invoices', 'payments', 'customers', 'employees',
        'equipment', 'service_requests', 'reviews', 'metrics', 'custom_query'
    )),

    -- Anomaly detection method
    detection_method TEXT NOT NULL CHECK (detection_method IN (
        'threshold', -- Simple threshold (above/below value)
        'percent_change', -- Percentage change from baseline
        'standard_deviation', -- Statistical deviation from mean
        'moving_average', -- Deviation from moving average
        'seasonal', -- Seasonal decomposition
        'machine_learning' -- ML-based detection (future)
    )),

    -- Threshold configuration
    threshold_value DECIMAL(10, 2),
    threshold_operator TEXT CHECK (
        threshold_operator IN ('<', '>', '<=', '>=', '=', '!=')
    ),

    -- Statistical configuration
    baseline_period TEXT DEFAULT '7 days', -- PostgreSQL interval
    comparison_period TEXT DEFAULT '24 hours', -- PostgreSQL interval
    -- Standard deviations for statistical methods
    sensitivity DECIMAL(3, 2) DEFAULT 2.0,
    min_data_points INTEGER DEFAULT 10,

    -- Time window
    evaluation_window TEXT DEFAULT '1 hour', -- How often to check

    -- Custom SQL query (for complex metrics)
    custom_query TEXT,

    -- Alert configuration
    severity TEXT NOT NULL CHECK (
        severity IN ('info', 'warning', 'critical', 'emergency')
    ) DEFAULT 'warning',
    alert_channels TEXT [] DEFAULT ARRAY['email'],
    alert_recipients TEXT [] DEFAULT '{}',

    -- Suppression
    -- Don't alert again for this period
    cooldown_duration TEXT DEFAULT '6 hours',
    max_alerts_per_day INTEGER DEFAULT 10,

    -- Status
    enabled BOOLEAN DEFAULT true,
    last_evaluated_at TIMESTAMPTZ,
    last_triggered_at TIMESTAMPTZ,

    -- Metadata
    metadata JSONB DEFAULT '{}',

    -- Audit
    created_by UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX idx_anomaly_rules_enabled ON anomaly_rules (enabled) WHERE enabled
= true;
CREATE INDEX idx_anomaly_rules_category ON anomaly_rules (category);
CREATE INDEX idx_anomaly_rules_method ON anomaly_rules (detection_method);
CREATE INDEX idx_anomaly_rules_last_evaluated ON anomaly_rules (
    last_evaluated_at
);

-- =====================================================
-- DETECTED ANOMALIES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS detected_anomalies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Rule reference
    anomaly_rule_id UUID REFERENCES anomaly_rules (id) ON DELETE CASCADE,
    rule_name TEXT NOT NULL,
    category TEXT NOT NULL,

    -- Detection details
    detected_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    metric_name TEXT NOT NULL,

    -- Values
    current_value DECIMAL(10, 2) NOT NULL,
    expected_value DECIMAL(10, 2),
    baseline_value DECIMAL(10, 2),
    deviation_percent DECIMAL(10, 2),
    deviation_score DECIMAL(10, 2), -- Z-score or similar

    -- Status
    severity TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN (
        'detected', 'investigating', 'confirmed', 'false_positive', 'resolved'
    )) DEFAULT 'detected',

    -- Resolution
    acknowledged BOOLEAN DEFAULT false,
    acknowledged_at TIMESTAMPTZ,
    acknowledged_by UUID REFERENCES employees (id),
    resolution_notes TEXT,
    resolved_at TIMESTAMPTZ,

    -- Alert tracking
    alerts_sent INTEGER DEFAULT 0,
    last_alert_sent_at TIMESTAMPTZ,

    -- Context data
    time_window_start TIMESTAMPTZ,
    time_window_end TIMESTAMPTZ,
    context_data JSONB DEFAULT '{}', -- Additional context about the anomaly

    -- Metadata
    metadata JSONB DEFAULT '{}',

    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX idx_detected_anomalies_rule_id ON detected_anomalies (
    anomaly_rule_id
);
CREATE INDEX idx_detected_anomalies_detected_at ON detected_anomalies (
    detected_at DESC
);
CREATE INDEX idx_detected_anomalies_category ON detected_anomalies (
    category, detected_at DESC
);
CREATE INDEX idx_detected_anomalies_status ON detected_anomalies (status);
CREATE INDEX idx_detected_anomalies_severity ON detected_anomalies (
    severity, detected_at DESC
);
CREATE INDEX idx_detected_anomalies_acknowledged ON detected_anomalies (
    acknowledged
) WHERE acknowledged
= false;

-- =====================================================
-- ANOMALY INSIGHTS TABLE (for pattern learning)
-- =====================================================
CREATE TABLE IF NOT EXISTS anomaly_insights (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Pattern details
    pattern_type TEXT NOT NULL CHECK (pattern_type IN (
        'recurring', 'seasonal', 'trending', 'correlation', 'outlier'
    )),
    category TEXT NOT NULL,
    metric_name TEXT NOT NULL,

    -- Pattern characteristics
    frequency TEXT, -- daily, weekly, monthly
    time_of_day TIME,
    day_of_week INTEGER,
    day_of_month INTEGER,

    -- Statistical data
    occurrence_count INTEGER DEFAULT 1,
    confidence_score DECIMAL(5, 4), -- 0-1
    first_detected_at TIMESTAMPTZ NOT NULL,
    last_detected_at TIMESTAMPTZ NOT NULL,

    -- Pattern data
    pattern_data JSONB DEFAULT '{}',

    -- Status
    is_active BOOLEAN DEFAULT true,

    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX idx_anomaly_insights_category ON anomaly_insights (category);
CREATE INDEX idx_anomaly_insights_pattern_type ON anomaly_insights (
    pattern_type
);
CREATE INDEX idx_anomaly_insights_active ON anomaly_insights (
    is_active
) WHERE is_active
= true;
CREATE INDEX idx_anomaly_insights_confidence ON anomaly_insights (
    confidence_score DESC
);

-- =====================================================
-- FUNCTIONS
-- =====================================================

-- Function: Calculate statistical baseline
CREATE OR REPLACE FUNCTION calculate_metric_baseline(
    p_metric_name TEXT,
    p_metric_source TEXT,
    p_period TEXT DEFAULT '7 days'
)
RETURNS TABLE (
    avg_value DECIMAL(10, 2),
    std_dev DECIMAL(10, 2),
    min_value DECIMAL(10, 2),
    max_value DECIMAL(10, 2),
    sample_count INTEGER
) AS $$
BEGIN
  -- This is a placeholder - implement specific logic based on metric_source
  CASE p_metric_source
    WHEN 'bookings' THEN
      RETURN QUERY
      SELECT
        AVG(COALESCE(total_price, 0))::DECIMAL(10,2),
        STDDEV(COALESCE(total_price, 0))::DECIMAL(10,2),
        MIN(COALESCE(total_price, 0))::DECIMAL(10,2),
        MAX(COALESCE(total_price, 0))::DECIMAL(10,2),
        COUNT(*)::INTEGER
      FROM bookings
      WHERE created_at >= NOW() - p_period::INTERVAL;

    WHEN 'invoices' THEN
      RETURN QUERY
      SELECT
        AVG(total)::DECIMAL(10,2),
        STDDEV(total)::DECIMAL(10,2),
        MIN(total)::DECIMAL(10,2),
        MAX(total)::DECIMAL(10,2),
        COUNT(*)::INTEGER
      FROM invoices
      WHERE created_at >= NOW() - p_period::INTERVAL;

    WHEN 'payments' THEN
      RETURN QUERY
      SELECT
        AVG(amount)::DECIMAL(10,2),
        STDDEV(amount)::DECIMAL(10,2),
        MIN(amount)::DECIMAL(10,2),
        MAX(amount)::DECIMAL(10,2),
        COUNT(*)::INTEGER
      FROM payments
      WHERE created_at >= NOW() - p_period::INTERVAL;

    ELSE
      -- Return nulls for unknown sources
      RETURN QUERY SELECT NULL::DECIMAL, NULL::DECIMAL, NULL::DECIMAL, NULL::DECIMAL, 0;
  END CASE;
END;
$$ LANGUAGE plpgsql;

-- Function: Detect threshold anomaly
CREATE OR REPLACE FUNCTION detect_threshold_anomaly(
    p_current_value DECIMAL(10, 2),
    p_threshold_value DECIMAL(10, 2),
    p_operator TEXT
)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN CASE p_operator
    WHEN '>' THEN p_current_value > p_threshold_value
    WHEN '<' THEN p_current_value < p_threshold_value
    WHEN '>=' THEN p_current_value >= p_threshold_value
    WHEN '<=' THEN p_current_value <= p_threshold_value
    WHEN '=' THEN p_current_value = p_threshold_value
    WHEN '!=' THEN p_current_value != p_threshold_value
    ELSE false
  END;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function: Detect statistical anomaly
CREATE OR REPLACE FUNCTION detect_statistical_anomaly(
    p_current_value DECIMAL(10, 2),
    p_baseline_avg DECIMAL(10, 2),
    p_baseline_stddev DECIMAL(10, 2),
    p_sensitivity DECIMAL(3, 2) DEFAULT 2.0
)
RETURNS TABLE (
    is_anomaly BOOLEAN,
    z_score DECIMAL(10, 4)
) AS $$
DECLARE
  v_z_score DECIMAL(10,4);
BEGIN
  IF p_baseline_stddev = 0 OR p_baseline_stddev IS NULL THEN
    RETURN QUERY SELECT false, 0::DECIMAL(10,4);
    RETURN;
  END IF;

  v_z_score := ABS((p_current_value - p_baseline_avg) / p_baseline_stddev);

  RETURN QUERY SELECT (v_z_score > p_sensitivity), v_z_score;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function: Get active anomalies summary
CREATE OR REPLACE FUNCTION get_anomalies_summary()
RETURNS TABLE (
    total_active INTEGER,
    by_severity JSONB,
    by_category JSONB,
    unacknowledged INTEGER,
    critical_unacknowledged INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*)::INTEGER as total_active,
    jsonb_object_agg(severity, count) as by_severity,
    jsonb_object_agg(category, count) as by_category,
    SUM(CASE WHEN NOT acknowledged THEN 1 ELSE 0 END)::INTEGER as unacknowledged,
    SUM(CASE WHEN severity = 'critical' AND NOT acknowledged THEN 1 ELSE 0 END)::INTEGER as critical_unacknowledged
  FROM (
    SELECT severity, category, acknowledged, COUNT(*) as count
    FROM detected_anomalies
    WHERE status IN ('detected', 'investigating', 'confirmed')
      AND detected_at >= NOW() - INTERVAL '24 hours'
    GROUP BY severity, category, acknowledged
  ) sub;
END;
$$ LANGUAGE plpgsql;

-- Function: Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_anomaly_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_anomaly_rule_timestamp
BEFORE UPDATE ON anomaly_rules
FOR EACH ROW
EXECUTE FUNCTION update_anomaly_timestamp();

CREATE TRIGGER trigger_update_detected_anomaly_timestamp
BEFORE UPDATE ON detected_anomalies
FOR EACH ROW
EXECUTE FUNCTION update_anomaly_timestamp();

CREATE TRIGGER trigger_update_anomaly_insight_timestamp
BEFORE UPDATE ON anomaly_insights
FOR EACH ROW
EXECUTE FUNCTION update_anomaly_timestamp();

-- =====================================================
-- RLS POLICIES
-- =====================================================

ALTER TABLE anomaly_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE detected_anomalies ENABLE ROW LEVEL SECURITY;
ALTER TABLE anomaly_insights ENABLE ROW LEVEL SECURITY;

-- Admins and managers can manage anomaly rules
CREATE POLICY "Admins can manage anomaly rules"
ON anomaly_rules FOR ALL
USING (
    auth.uid() IN (
        SELECT id
        FROM employees
        WHERE position IN ('admin', 'manager', 'ceo') AND active = true
    )
);

-- Employees can view anomaly rules
CREATE POLICY "Employees can view anomaly rules"
ON anomaly_rules FOR SELECT
USING (
    auth.uid() IN (
        SELECT id FROM employees
        WHERE active = true
    )
);

-- Employees can view detected anomalies
CREATE POLICY "Employees can view anomalies"
ON detected_anomalies FOR SELECT
USING (
    auth.uid() IN (
        SELECT id FROM employees
        WHERE active = true
    )
);

-- Admins can manage detected anomalies
CREATE POLICY "Admins can manage anomalies"
ON detected_anomalies FOR ALL
USING (
    auth.uid() IN (
        SELECT id
        FROM employees
        WHERE position IN ('admin', 'manager', 'ceo') AND active = true
    )
);

-- Employees can view insights
CREATE POLICY "Employees can view insights"
ON anomaly_insights FOR SELECT
USING (
    auth.uid() IN (
        SELECT id FROM employees
        WHERE active = true
    )
);

-- Service role can manage all
CREATE POLICY "Service role can manage anomaly rules"
ON anomaly_rules FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role');

CREATE POLICY "Service role can manage anomalies"
ON detected_anomalies FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role');

CREATE POLICY "Service role can manage insights"
ON anomaly_insights FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role');

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON TABLE anomaly_rules IS 'Configuration for anomaly detection rules';
COMMENT ON TABLE detected_anomalies IS 'Detected anomalies requiring attention';
COMMENT ON TABLE anomaly_insights IS 'Learned patterns and insights from historical anomalies';
COMMENT ON FUNCTION calculate_metric_baseline IS 'Calculate statistical baseline for a metric';
COMMENT ON FUNCTION detect_threshold_anomaly IS 'Check if value exceeds threshold';
COMMENT ON FUNCTION detect_statistical_anomaly IS 'Detect statistical anomalies using z-score';
COMMENT ON FUNCTION get_anomalies_summary IS 'Get summary of active anomalies';
