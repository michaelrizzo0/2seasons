-- =====================================================
-- ANALYTICS SYSTEM - DATABASE FUNCTIONS
-- Business logic and calculations for analytics
-- =====================================================

-- =====================================================
-- CUSTOMER ANALYTICS FUNCTIONS
-- =====================================================

-- Calculate customer acquisition cost (CAC) by channel
CREATE OR REPLACE FUNCTION calculate_cac_by_channel(
    p_company_id UUID,
    p_start_date DATE,
    p_end_date DATE
)
RETURNS TABLE (
    channel TEXT,
    total_customers INTEGER,
    total_cost DECIMAL(10, 2),
    cac DECIMAL(10, 2),
    converted_customers INTEGER,
    conversion_rate DECIMAL(5, 4)
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    cae.channel,
    COUNT(DISTINCT cae.customer_id)::INTEGER as total_customers,
    COALESCE(SUM(cae.acquisition_cost), 0) as total_cost,
    CASE
      WHEN COUNT(DISTINCT cae.customer_id) > 0
      THEN COALESCE(SUM(cae.acquisition_cost), 0) / COUNT(DISTINCT cae.customer_id)
      ELSE 0
    END as cac,
    COUNT(DISTINCT CASE WHEN cae.converted THEN cae.customer_id END)::INTEGER as converted_customers,
    CASE
      WHEN COUNT(DISTINCT cae.customer_id) > 0
      THEN COUNT(DISTINCT CASE WHEN cae.converted THEN cae.customer_id END)::DECIMAL / COUNT(DISTINCT cae.customer_id)
      ELSE 0
    END as conversion_rate
  FROM customer_acquisition_events cae
  WHERE cae.company_id = p_company_id
    AND cae.created_at::DATE BETWEEN p_start_date AND p_end_date
  GROUP BY cae.channel
  ORDER BY total_customers DESC;
END;
$$ LANGUAGE plpgsql;

-- Calculate customer retention rates by cohort
CREATE OR REPLACE FUNCTION calculate_retention_rates(
    p_company_id UUID,
    p_cohort_period TEXT,
    p_days INTEGER DEFAULT 30
)
RETURNS TABLE (
    cohort_period TEXT,
    cohort_size INTEGER,
    retained_customers INTEGER,
    retention_rate DECIMAL(5, 4),
    churned_customers INTEGER,
    churn_rate DECIMAL(5, 4)
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    cc.cohort_period,
    COUNT(DISTINCT cc.customer_id)::INTEGER as cohort_size,
    COUNT(DISTINCT CASE
      WHEN cc.last_activity_at >= NOW() - (p_days || ' days')::INTERVAL
      THEN cc.customer_id
    END)::INTEGER as retained_customers,
    CASE
      WHEN COUNT(DISTINCT cc.customer_id) > 0
      THEN COUNT(DISTINCT CASE
        WHEN cc.last_activity_at >= NOW() - (p_days || ' days')::INTERVAL
        THEN cc.customer_id
      END)::DECIMAL / COUNT(DISTINCT cc.customer_id)
      ELSE 0
    END as retention_rate,
    COUNT(DISTINCT CASE WHEN cc.is_churned THEN cc.customer_id END)::INTEGER as churned_customers,
    CASE
      WHEN COUNT(DISTINCT cc.customer_id) > 0
      THEN COUNT(DISTINCT CASE WHEN cc.is_churned THEN cc.customer_id END)::DECIMAL / COUNT(DISTINCT cc.customer_id)
      ELSE 0
    END as churn_rate
  FROM customer_cohorts cc
  WHERE cc.company_id = p_company_id
    AND cc.cohort_period = p_cohort_period
  GROUP BY cc.cohort_period
  ORDER BY cc.cohort_period DESC;
END;
$$ LANGUAGE plpgsql;

-- Calculate customer LTV and RFM segments
CREATE OR REPLACE FUNCTION calculate_customer_ltv(
    p_customer_id UUID,
    p_company_id UUID
)
RETURNS TABLE (
    customer_id UUID,
    historical_revenue DECIMAL(10, 2),
    predicted_ltv DECIMAL(10, 2),
    rfm_score INTEGER,
    rfm_segment TEXT
) AS $$
DECLARE
  v_total_revenue DECIMAL(10,2);
  v_booking_count INTEGER;
  v_days_since_last_booking INTEGER;
  v_customer_age_days INTEGER;
  v_avg_days_between_bookings DECIMAL(10,2);
  v_recency_score INTEGER;
  v_frequency_score INTEGER;
  v_monetary_score INTEGER;
  v_rfm_score INTEGER;
  v_rfm_segment TEXT;
  v_predicted_ltv DECIMAL(10,2);
BEGIN
  -- Calculate historical metrics
  SELECT
    COALESCE(SUM(i.total), 0),
    COUNT(DISTINCT b.id),
    EXTRACT(DAY FROM NOW() - MAX(b.scheduled_start_time))::INTEGER,
    EXTRACT(DAY FROM NOW() - MIN(b.scheduled_start_time))::INTEGER
  INTO
    v_total_revenue,
    v_booking_count,
    v_days_since_last_booking,
    v_customer_age_days
  FROM bookings b
  LEFT JOIN invoices i ON i.booking_id = b.id
  WHERE b.customer_id = p_customer_id
    AND b.company_id = p_company_id
    AND b.status IN ('completed', 'invoiced');

  -- Calculate average days between bookings
  IF v_booking_count > 1 THEN
    v_avg_days_between_bookings := v_customer_age_days::DECIMAL / (v_booking_count - 1);
  ELSE
    v_avg_days_between_bookings := 0;
  END IF;

  -- Calculate RFM scores (1-5 scale)
  -- Recency: fewer days = higher score
  v_recency_score := CASE
    WHEN v_days_since_last_booking <= 30 THEN 5
    WHEN v_days_since_last_booking <= 60 THEN 4
    WHEN v_days_since_last_booking <= 90 THEN 3
    WHEN v_days_since_last_booking <= 180 THEN 2
    ELSE 1
  END;

  -- Frequency: more bookings = higher score
  v_frequency_score := CASE
    WHEN v_booking_count >= 10 THEN 5
    WHEN v_booking_count >= 7 THEN 4
    WHEN v_booking_count >= 4 THEN 3
    WHEN v_booking_count >= 2 THEN 2
    ELSE 1
  END;

  -- Monetary: higher revenue = higher score
  v_monetary_score := CASE
    WHEN v_total_revenue >= 10000 THEN 5
    WHEN v_total_revenue >= 5000 THEN 4
    WHEN v_total_revenue >= 2000 THEN 3
    WHEN v_total_revenue >= 500 THEN 2
    ELSE 1
  END;

  -- Combine RFM scores
  v_rfm_score := v_recency_score * 100 + v_frequency_score * 10 + v_monetary_score;

  -- Determine segment
  v_rfm_segment := CASE
    WHEN v_rfm_score >= 555 THEN 'champions'
    WHEN v_rfm_score >= 454 THEN 'loyal'
    WHEN v_rfm_score >= 444 THEN 'potential_loyalist'
    WHEN v_rfm_score >= 334 THEN 'promising'
    WHEN v_rfm_score >= 234 THEN 'needs_attention'
    WHEN v_rfm_score >= 144 THEN 'at_risk'
    WHEN v_rfm_score >= 124 THEN 'cant_lose'
    ELSE 'lost'
  END;

  -- Predict LTV (simple model: historical * expected future)
  IF v_booking_count > 0 AND v_avg_days_between_bookings > 0 THEN
    -- Estimate 5 years of future bookings
    v_predicted_ltv := v_total_revenue + (
      (v_total_revenue / v_booking_count) * -- avg booking value
      ((365 * 5) / v_avg_days_between_bookings) * -- expected future bookings
      0.8 -- discount factor for uncertainty
    );
  ELSE
    v_predicted_ltv := v_total_revenue;
  END IF;

  RETURN QUERY
  SELECT
    p_customer_id,
    v_total_revenue,
    v_predicted_ltv,
    v_rfm_score,
    v_rfm_segment;
END;
$$ LANGUAGE plpgsql;

-- Identify at-risk customers
CREATE OR REPLACE FUNCTION identify_at_risk_customers(
    p_company_id UUID,
    p_risk_threshold DECIMAL(5, 4) DEFAULT 0.70
)
RETURNS TABLE (
    customer_id UUID,
    customer_name TEXT,
    risk_score INTEGER,
    churn_probability DECIMAL(5, 4),
    days_since_last_booking INTEGER,
    recommended_action TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    ccp.customer_id,
    c.first_name || ' ' || c.last_name as customer_name,
    ccp.risk_score,
    ccp.churn_probability,
    ccp.days_since_last_booking,
    ccp.outreach_strategy as recommended_action
  FROM customer_churn_predictions ccp
  JOIN customers c ON c.id = ccp.customer_id
  WHERE ccp.company_id = p_company_id
    AND ccp.churn_probability >= p_risk_threshold
    AND ccp.is_at_risk = true
    AND ccp.predicted_at >= NOW() - INTERVAL '7 days'
  ORDER BY ccp.churn_probability DESC, ccp.risk_score DESC
  LIMIT 100;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- REVENUE ANALYTICS FUNCTIONS
-- =====================================================

-- Generate revenue forecast using simple linear regression
CREATE OR REPLACE FUNCTION generate_revenue_forecast(
    p_company_id UUID,
    p_forecast_days INTEGER DEFAULT 30,
    p_service_category TEXT DEFAULT NULL
)
RETURNS TABLE (
    forecast_date DATE,
    forecasted_revenue DECIMAL(10, 2),
    confidence_low DECIMAL(10, 2),
    confidence_high DECIMAL(10, 2)
) AS $$
DECLARE
  v_avg_daily_revenue DECIMAL(10,2);
  v_growth_rate DECIMAL(5,4);
  v_std_dev DECIMAL(10,2);
  v_seasonal_factor DECIMAL(5,4);
  v_current_date DATE := CURRENT_DATE;
  v_i INTEGER;
BEGIN
  -- Calculate historical average and growth rate (last 90 days)
  SELECT
    AVG(total_revenue),
    STDDEV(total_revenue)
  INTO
    v_avg_daily_revenue,
    v_std_dev
  FROM revenue_trends
  WHERE company_id = p_company_id
    AND period_type = 'daily'
    AND period_start >= CURRENT_DATE - INTERVAL '90 days'
    AND (p_service_category IS NULL OR revenue_by_service ? p_service_category);

  -- Calculate growth rate (simple linear trend)
  SELECT
    COALESCE(
      (AVG(CASE WHEN period_start >= CURRENT_DATE - 30 THEN total_revenue END) -
       AVG(CASE WHEN period_start < CURRENT_DATE - 30 AND period_start >= CURRENT_DATE - 60 THEN total_revenue END)) /
      NULLIF(AVG(CASE WHEN period_start < CURRENT_DATE - 30 AND period_start >= CURRENT_DATE - 60 THEN total_revenue END), 0),
      0
    )
  INTO v_growth_rate
  FROM revenue_trends
  WHERE company_id = p_company_id
    AND period_type = 'daily'
    AND period_start >= CURRENT_DATE - INTERVAL '60 days';

  -- Default to 0 if no data
  v_avg_daily_revenue := COALESCE(v_avg_daily_revenue, 0);
  v_std_dev := COALESCE(v_std_dev, v_avg_daily_revenue * 0.2);
  v_growth_rate := COALESCE(v_growth_rate, 0);

  -- Generate forecast for each day
  FOR v_i IN 1..p_forecast_days LOOP
    v_current_date := CURRENT_DATE + v_i;

    -- Simple seasonal factor (higher on weekdays)
    v_seasonal_factor := CASE EXTRACT(DOW FROM v_current_date)
      WHEN 0 THEN 0.7 -- Sunday
      WHEN 6 THEN 0.8 -- Saturday
      ELSE 1.0 -- Weekdays
    END;

    -- Calculate forecast with growth and seasonality
    RETURN QUERY SELECT
      v_current_date,
      (v_avg_daily_revenue * (1 + v_growth_rate) * v_seasonal_factor)::DECIMAL(10,2),
      (v_avg_daily_revenue * (1 + v_growth_rate) * v_seasonal_factor - v_std_dev * 1.96)::DECIMAL(10,2),
      (v_avg_daily_revenue * (1 + v_growth_rate) * v_seasonal_factor + v_std_dev * 1.96)::DECIMAL(10,2);
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Calculate revenue metrics summary
CREATE OR REPLACE FUNCTION get_revenue_metrics_summary(
    p_company_id UUID,
    p_start_date DATE,
    p_end_date DATE
)
RETURNS TABLE (
    total_revenue DECIMAL(10, 2),
    avg_order_value DECIMAL(10, 2),
    order_count INTEGER,
    refund_rate DECIMAL(5, 4),
    revenue_growth_pct DECIMAL(5, 2),
    top_service_category TEXT,
    top_market TEXT
) AS $$
BEGIN
  RETURN QUERY
  WITH current_period AS (
    SELECT
      SUM(total_revenue) as revenue,
      AVG(avg_order_value) as aov,
      SUM(order_count) as orders,
      AVG(refund_rate) as refund_pct
    FROM revenue_trends
    WHERE company_id = p_company_id
      AND period_start >= p_start_date
      AND period_end <= p_end_date
  ),
  previous_period AS (
    SELECT SUM(total_revenue) as revenue
    FROM revenue_trends
    WHERE company_id = p_company_id
      AND period_start >= p_start_date - (p_end_date - p_start_date)
      AND period_end <= p_start_date
  ),
  top_service AS (
    SELECT jsonb_object_keys(revenue_by_service) as service
    FROM revenue_trends
    WHERE company_id = p_company_id
      AND period_start >= p_start_date
      AND period_end <= p_end_date
    GROUP BY service
    ORDER BY SUM((revenue_by_service->>service)::DECIMAL) DESC
    LIMIT 1
  ),
  top_mkt AS (
    SELECT jsonb_object_keys(revenue_by_market) as market
    FROM revenue_trends
    WHERE company_id = p_company_id
      AND period_start >= p_start_date
      AND period_end <= p_end_date
    GROUP BY market
    ORDER BY SUM((revenue_by_market->>market)::DECIMAL) DESC
    LIMIT 1
  )
  SELECT
    COALESCE(cp.revenue, 0),
    COALESCE(cp.aov, 0),
    COALESCE(cp.orders, 0)::INTEGER,
    COALESCE(cp.refund_pct, 0),
    CASE
      WHEN COALESCE(pp.revenue, 0) > 0
      THEN ((cp.revenue - pp.revenue) / pp.revenue * 100)::DECIMAL(5,2)
      ELSE 0
    END,
    ts.service,
    tm.market
  FROM current_period cp
  CROSS JOIN previous_period pp
  CROSS JOIN LATERAL (SELECT service FROM top_service) ts
  CROSS JOIN LATERAL (SELECT market FROM top_mkt) tm;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- TECHNICIAN ANALYTICS FUNCTIONS
-- =====================================================

-- Calculate technician rankings
CREATE OR REPLACE FUNCTION calculate_technician_rankings(
    p_company_id UUID,
    p_period_start DATE,
    p_period_end DATE
)
RETURNS VOID AS $$
BEGIN
  -- Update productivity rankings
  WITH ranked AS (
    SELECT
      id,
      ROW_NUMBER() OVER (ORDER BY jobs_completed DESC, billable_hours DESC) as rank
    FROM technician_performance_metrics
    WHERE company_id = p_company_id
      AND period_start = p_period_start
      AND period_end = p_period_end
  )
  UPDATE technician_performance_metrics tpm
  SET productivity_rank = ranked.rank
  FROM ranked
  WHERE tpm.id = ranked.id;

  -- Update quality rankings
  WITH ranked AS (
    SELECT
      id,
      ROW_NUMBER() OVER (ORDER BY first_time_fix_rate DESC, rework_rate ASC) as rank
    FROM technician_performance_metrics
    WHERE company_id = p_company_id
      AND period_start = p_period_start
      AND period_end = p_period_end
  )
  UPDATE technician_performance_metrics tpm
  SET quality_rank = ranked.rank
  FROM ranked
  WHERE tpm.id = ranked.id;

  -- Update revenue rankings
  WITH ranked AS (
    SELECT
      id,
      ROW_NUMBER() OVER (ORDER BY revenue_generated DESC, upsell_revenue DESC) as rank
    FROM technician_performance_metrics
    WHERE company_id = p_company_id
      AND period_start = p_period_start
      AND period_end = p_period_end
  )
  UPDATE technician_performance_metrics tpm
  SET revenue_rank = ranked.rank
  FROM ranked
  WHERE tpm.id = ranked.id;

  -- Update satisfaction rankings
  WITH ranked AS (
    SELECT
      id,
      ROW_NUMBER() OVER (ORDER BY avg_rating DESC NULLS LAST, five_star_rate DESC) as rank
    FROM technician_performance_metrics
    WHERE company_id = p_company_id
      AND period_start = p_period_start
      AND period_end = p_period_end
  )
  UPDATE technician_performance_metrics tpm
  SET satisfaction_rank = ranked.rank
  FROM ranked
  WHERE tpm.id = ranked.id;

  -- Mark top performers (top 20% in at least 3 categories)
  UPDATE technician_performance_metrics
  SET is_top_performer = true
  WHERE company_id = p_company_id
    AND period_start = p_period_start
    AND period_end = p_period_end
    AND (
      CASE WHEN productivity_rank <= (SELECT COUNT(*) * 0.2 FROM technician_performance_metrics WHERE company_id = p_company_id AND period_start = p_period_start) THEN 1 ELSE 0 END +
      CASE WHEN quality_rank <= (SELECT COUNT(*) * 0.2 FROM technician_performance_metrics WHERE company_id = p_company_id AND period_start = p_period_start) THEN 1 ELSE 0 END +
      CASE WHEN revenue_rank <= (SELECT COUNT(*) * 0.2 FROM technician_performance_metrics WHERE company_id = p_company_id AND period_start = p_period_start) THEN 1 ELSE 0 END +
      CASE WHEN satisfaction_rank <= (SELECT COUNT(*) * 0.2 FROM technician_performance_metrics WHERE company_id = p_company_id AND period_start = p_period_start) THEN 1 ELSE 0 END
    ) >= 3;
END;
$$ LANGUAGE plpgsql;

-- Get technician performance summary
CREATE OR REPLACE FUNCTION get_technician_performance_summary(
    p_technician_id UUID,
    p_period_start DATE,
    p_period_end DATE
)
RETURNS TABLE (
    jobs_completed INTEGER,
    utilization_rate DECIMAL(5, 4),
    first_time_fix_rate DECIMAL(5, 4),
    avg_rating DECIMAL(3, 2),
    revenue_generated DECIMAL(10, 2),
    efficiency_score DECIMAL(5, 2)
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    tpm.jobs_completed,
    tpm.utilization_rate,
    tpm.first_time_fix_rate,
    tpm.avg_rating,
    tpm.revenue_generated,
    -- Calculate efficiency score (0-100)
    (
      (COALESCE(tpm.utilization_rate, 0) * 25) +
      (COALESCE(tpm.first_time_fix_rate, 0) * 25) +
      (COALESCE(tpm.avg_rating, 0) / 5 * 25) +
      (CASE
        WHEN tpm.on_time_arrival_rate >= 0.90 THEN 25
        WHEN tpm.on_time_arrival_rate >= 0.80 THEN 20
        WHEN tpm.on_time_arrival_rate >= 0.70 THEN 15
        ELSE 10
      END)
    )::DECIMAL(5,2) as efficiency_score
  FROM technician_performance_metrics tpm
  WHERE tpm.technician_id = p_technician_id
    AND tpm.period_start = p_period_start
    AND tpm.period_end = p_period_end;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- OPERATIONS ANALYTICS FUNCTIONS
-- =====================================================

-- Calculate SLA metrics
CREATE OR REPLACE FUNCTION calculate_sla_metrics(
    p_company_id UUID,
    p_start_date TIMESTAMPTZ,
    p_end_date TIMESTAMPTZ,
    p_channel TEXT DEFAULT NULL
)
RETURNS TABLE (
    channel TEXT,
    total_requests INTEGER,
    sla_met_count INTEGER,
    sla_met_rate DECIMAL(5, 4),
    avg_response_time_seconds INTEGER,
    p50_response_time_seconds INTEGER,
    p90_response_time_seconds INTEGER,
    p95_response_time_seconds INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    rtl.channel,
    COUNT(*)::INTEGER as total_requests,
    COUNT(CASE WHEN rtl.sla_met THEN 1 END)::INTEGER as sla_met_count,
    CASE
      WHEN COUNT(*) > 0
      THEN COUNT(CASE WHEN rtl.sla_met THEN 1 END)::DECIMAL / COUNT(*)
      ELSE 0
    END as sla_met_rate,
    AVG(rtl.time_to_first_response)::INTEGER as avg_response_time,
    PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY rtl.time_to_first_response)::INTEGER as p50,
    PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY rtl.time_to_first_response)::INTEGER as p90,
    PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY rtl.time_to_first_response)::INTEGER as p95
  FROM response_time_logs rtl
  WHERE rtl.company_id = p_company_id
    AND rtl.request_received_at BETWEEN p_start_date AND p_end_date
    AND (p_channel IS NULL OR rtl.channel = p_channel)
  GROUP BY rtl.channel
  ORDER BY total_requests DESC;
END;
$$ LANGUAGE plpgsql;

-- Get operations dashboard summary
CREATE OR REPLACE FUNCTION get_operations_summary(
    p_company_id UUID,
    p_start_date DATE,
    p_end_date DATE
)
RETURNS TABLE (
    completion_rate DECIMAL(5, 4),
    on_time_rate DECIMAL(5, 4),
    cancellation_rate DECIMAL(5, 4),
    avg_sla_met_rate DECIMAL(5, 4),
    avg_response_time_seconds INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    AVG(crm.completion_rate),
    AVG(crm.on_time_rate),
    AVG(crm.cancellation_rate),
    (SELECT AVG(CASE WHEN sla_met THEN 1.0 ELSE 0.0 END)
     FROM response_time_logs
     WHERE company_id = p_company_id
       AND request_received_at::DATE BETWEEN p_start_date AND p_end_date),
    (SELECT AVG(time_to_first_response)::INTEGER
     FROM response_time_logs
     WHERE company_id = p_company_id
       AND request_received_at::DATE BETWEEN p_start_date AND p_end_date)
  FROM completion_rate_metrics crm
  WHERE crm.company_id = p_company_id
    AND crm.period_start >= p_start_date
    AND crm.period_end <= p_end_date;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- WORKFLOW AUTOMATION FUNCTIONS
-- =====================================================

-- Trigger workflow for customer
CREATE OR REPLACE FUNCTION trigger_workflow_for_customer(
    p_workflow_id UUID,
    p_customer_id UUID
)
RETURNS UUID AS $$
DECLARE
  v_execution_id UUID;
  v_workflow automation_workflows%ROWTYPE;
  v_steps_total INTEGER;
BEGIN
  -- Get workflow details
  SELECT * INTO v_workflow FROM automation_workflows WHERE id = p_workflow_id;

  IF NOT FOUND OR NOT v_workflow.is_active THEN
    RAISE EXCEPTION 'Workflow not found or not active';
  END IF;

  -- Count total steps
  SELECT COUNT(*) INTO v_steps_total
  FROM automation_workflow_steps
  WHERE workflow_id = p_workflow_id;

  -- Create execution
  INSERT INTO automation_workflow_executions (
    workflow_id,
    company_id,
    customer_id,
    status,
    steps_total,
    triggered_at,
    next_step_at
  )
  VALUES (
    p_workflow_id,
    v_workflow.company_id,
    p_customer_id,
    'pending',
    v_steps_total,
    NOW(),
    NOW() -- Start immediately
  )
  RETURNING id INTO v_execution_id;

  -- Update workflow stats
  UPDATE automation_workflows
  SET times_triggered = times_triggered + 1
  WHERE id = p_workflow_id;

  RETURN v_execution_id;
END;
$$ LANGUAGE plpgsql;

-- Process next workflow step
CREATE OR REPLACE FUNCTION process_workflow_step(
    p_execution_id UUID
)
RETURNS BOOLEAN AS $$
DECLARE
  v_execution automation_workflow_executions%ROWTYPE;
  v_step automation_workflow_steps%ROWTYPE;
  v_step_execution_id UUID;
BEGIN
  -- Get execution
  SELECT * INTO v_execution FROM automation_workflow_executions WHERE id = p_execution_id;

  IF NOT FOUND OR v_execution.status != 'pending' THEN
    RETURN false;
  END IF;

  -- Get next step
  SELECT * INTO v_step
  FROM automation_workflow_steps
  WHERE workflow_id = v_execution.workflow_id
    AND step_order > COALESCE(v_execution.current_step_order, 0)
  ORDER BY step_order
  LIMIT 1;

  IF NOT FOUND THEN
    -- No more steps, mark as completed
    UPDATE automation_workflow_executions
    SET
      status = 'completed',
      completed_at = NOW()
    WHERE id = p_execution_id;

    UPDATE automation_workflows
    SET times_completed = times_completed + 1
    WHERE id = v_execution.workflow_id;

    RETURN true;
  END IF;

  -- Create step execution
  INSERT INTO automation_step_executions (
    execution_id,
    step_id,
    status,
    started_at
  )
  VALUES (
    p_execution_id,
    v_step.id,
    'pending',
    NOW()
  )
  RETURNING id INTO v_step_execution_id;

  -- Update execution
  UPDATE automation_workflow_executions
  SET
    current_step_id = v_step.id,
    current_step_order = v_step.step_order,
    steps_completed = steps_completed + 1
  WHERE id = p_execution_id;

  RETURN true;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- COMMUNICATION FUNCTIONS
-- =====================================================

-- Create or get conversation thread
CREATE OR REPLACE FUNCTION get_or_create_thread(
    p_company_id UUID,
    p_customer_id UUID,
    p_thread_type TEXT,
    p_subject TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_thread_id UUID;
BEGIN
  -- Try to find open thread
  SELECT id INTO v_thread_id
  FROM communication_threads
  WHERE company_id = p_company_id
    AND customer_id = p_customer_id
    AND thread_type = p_thread_type
    AND status IN ('open', 'waiting')
  ORDER BY created_at DESC
  LIMIT 1;

  -- Create new thread if not found
  IF v_thread_id IS NULL THEN
    INSERT INTO communication_threads (
      company_id,
      customer_id,
      thread_type,
      subject,
      status,
      first_message_at
    )
    VALUES (
      p_company_id,
      p_customer_id,
      p_thread_type,
      p_subject,
      'open',
      NOW()
    )
    RETURNING id INTO v_thread_id;
  END IF;

  RETURN v_thread_id;
END;
$$ LANGUAGE plpgsql;

-- Update thread metrics when message is added
CREATE OR REPLACE FUNCTION update_thread_metrics()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE communication_threads
  SET
    message_count = message_count + 1,
    customer_message_count = customer_message_count + CASE WHEN NEW.direction = 'inbound' THEN 1 ELSE 0 END,
    employee_message_count = employee_message_count + CASE WHEN NEW.direction = 'outbound' THEN 1 ELSE 0 END,
    last_message_at = NEW.created_at,
    updated_at = NOW()
  WHERE id = NEW.thread_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_thread_metrics_trigger
AFTER INSERT ON communication_messages
FOR EACH ROW
EXECUTE FUNCTION update_thread_metrics();

-- =====================================================
-- MARKETING FUNCTIONS
-- =====================================================

-- Calculate campaign metrics
CREATE OR REPLACE FUNCTION calculate_campaign_metrics(
    p_campaign_id UUID
)
RETURNS VOID AS $$
BEGIN
  UPDATE marketing_campaigns
  SET
    delivery_rate = CASE WHEN send_count > 0 THEN delivered_count::DECIMAL / send_count ELSE 0 END,
    open_rate = CASE WHEN delivered_count > 0 THEN opened_count::DECIMAL / delivered_count ELSE 0 END,
    click_rate = CASE WHEN opened_count > 0 THEN clicked_count::DECIMAL / opened_count ELSE 0 END,
    conversion_rate = CASE WHEN send_count > 0 THEN conversion_count::DECIMAL / send_count ELSE 0 END,
    roi = CASE WHEN campaign_cost > 0 THEN conversion_revenue / campaign_cost ELSE 0 END
  WHERE id = p_campaign_id;
END;
$$ LANGUAGE plpgsql;

-- Evaluate customer segment
CREATE OR REPLACE FUNCTION evaluate_customer_segment(
    p_segment_id UUID,
    p_customer_id UUID
)
RETURNS BOOLEAN AS $$
DECLARE
  v_segment customer_segments%ROWTYPE;
  v_matches BOOLEAN;
BEGIN
  SELECT * INTO v_segment FROM customer_segments WHERE id = p_segment_id;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  -- Static segment: check if customer is in list
  IF v_segment.segment_type = 'static' THEN
    RETURN p_customer_id = ANY(v_segment.customer_ids);
  END IF;

  -- Dynamic segment: evaluate conditions
  -- This is simplified - real implementation would parse JSONB conditions
  -- and query customer data dynamically
  v_matches := true;

  RETURN v_matches;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- AUTO-UPDATE TRIGGERS
-- =====================================================

-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to all tables with updated_at
CREATE TRIGGER update_customer_cohorts_updated_at BEFORE UPDATE ON customer_cohorts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_technician_performance_updated_at BEFORE UPDATE ON technician_performance_metrics FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_technician_reviews_updated_at BEFORE UPDATE ON technician_reviews FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_communication_threads_updated_at BEFORE UPDATE ON communication_threads FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_communication_templates_updated_at BEFORE UPDATE ON communication_templates FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_automation_workflows_updated_at BEFORE UPDATE ON automation_workflows FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_automation_workflow_steps_updated_at BEFORE UPDATE ON automation_workflow_steps FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_automation_workflow_executions_updated_at BEFORE UPDATE ON automation_workflow_executions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_marketing_campaigns_updated_at BEFORE UPDATE ON marketing_campaigns FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_customer_segments_updated_at BEFORE UPDATE ON customer_segments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_promotional_offers_updated_at BEFORE UPDATE ON promotional_offers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
