-- =====================================================
-- Advanced Analytics & ML Forecasting System
-- Version 6.0 Feature Addition
-- =====================================================

-- Business metrics snapshots (daily)
CREATE TABLE IF NOT EXISTS analytics_daily_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    metric_date DATE NOT NULL UNIQUE,
    -- Revenue metrics
    total_revenue DECIMAL(10, 2) DEFAULT 0,
    total_invoices_issued INTEGER DEFAULT 0,
    total_invoices_paid INTEGER DEFAULT 0,
    average_invoice_value DECIMAL(10, 2) DEFAULT 0,
    -- Customer metrics
    new_customers INTEGER DEFAULT 0,
    active_customers INTEGER DEFAULT 0,
    churn_count INTEGER DEFAULT 0,
    -- Service metrics
    total_bookings INTEGER DEFAULT 0,
    completed_bookings INTEGER DEFAULT 0,
    cancelled_bookings INTEGER DEFAULT 0,
    average_booking_value DECIMAL(10, 2) DEFAULT 0,
    -- Operational metrics
    technician_utilization_pct DECIMAL(5, 2) DEFAULT 0,
    average_job_duration_minutes INTEGER DEFAULT 0,
    first_time_fix_rate DECIMAL(5, 2) DEFAULT 0,
    -- Customer satisfaction
    average_rating DECIMAL(3, 2) DEFAULT 0,
    nps_score INTEGER DEFAULT 0, -- Net Promoter Score
    total_reviews INTEGER DEFAULT 0,
    -- Financial health
    total_expenses DECIMAL(10, 2) DEFAULT 0,
    profit_margin_pct DECIMAL(5, 2) DEFAULT 0,
    cash_collected DECIMAL(10, 2) DEFAULT 0,
    outstanding_ar DECIMAL(10, 2) DEFAULT 0, -- Accounts Receivable
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ML forecast models
CREATE TABLE IF NOT EXISTS analytics_forecast_models (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    model_name TEXT NOT NULL,
    model_type TEXT NOT NULL CHECK (model_type IN (
        'revenue_forecast', 'demand_forecast', 'churn_prediction',
        'seasonal_analysis',
        'equipment_failure_prediction',
        'inventory_optimization'
    )),
    algorithm TEXT NOT NULL CHECK (algorithm IN (
        'linear_regression', 'arima', 'prophet', 'lstm', 'random_forest',
        'xgboost', 'sarima', 'exponential_smoothing'
    )),
    version TEXT NOT NULL,
    training_data_start_date DATE,
    training_data_end_date DATE,
    training_sample_size INTEGER,
    accuracy_score DECIMAL(5, 4), -- R² or other metric
    mae DECIMAL(10, 2), -- Mean Absolute Error
    rmse DECIMAL(10, 2), -- Root Mean Squared Error
    mape DECIMAL(5, 2), -- Mean Absolute Percentage Error
    hyperparameters JSONB,
    feature_importance JSONB,
    is_active BOOLEAN DEFAULT true,
    trained_at TIMESTAMPTZ,
    trained_by UUID REFERENCES employees (id),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Forecast predictions
CREATE TABLE IF NOT EXISTS analytics_forecasts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    model_id UUID NOT NULL REFERENCES analytics_forecast_models (
        id
    ) ON DELETE CASCADE,
    forecast_type TEXT NOT NULL CHECK (forecast_type IN (
        'revenue', 'bookings', 'demand', 'inventory', 'cash_flow', 'churn'
    )),
    forecast_date DATE NOT NULL,
    predicted_value DECIMAL(12, 2) NOT NULL,
    confidence_lower DECIMAL(12, 2), -- lower bound of confidence interval
    confidence_upper DECIMAL(12, 2), -- upper bound of confidence interval
    confidence_level DECIMAL(3, 2) DEFAULT 0.95, -- 95% confidence
    actual_value DECIMAL(12, 2), -- filled in when actual data is available
    prediction_error DECIMAL(12, 2), -- actual - predicted
    prediction_error_pct DECIMAL(5, 2), -- (error / actual) * 100
    contributing_factors JSONB, -- factors influencing prediction
    generated_at TIMESTAMPTZ DEFAULT now(),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Customer lifetime value (CLV) analysis
CREATE TABLE IF NOT EXISTS analytics_customer_ltv (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    calculation_date DATE NOT NULL DEFAULT current_date,
    -- Historical metrics
    first_purchase_date DATE,
    last_purchase_date DATE,
    total_purchases INTEGER DEFAULT 0,
    total_revenue DECIMAL(10, 2) DEFAULT 0,
    average_order_value DECIMAL(10, 2) DEFAULT 0,
    purchase_frequency DECIMAL(5, 2) DEFAULT 0, -- purchases per year
    -- Predictive metrics
    predicted_ltv DECIMAL(10, 2), -- total lifetime value
    predicted_ltv_3year DECIMAL(10, 2),
    predicted_ltv_5year DECIMAL(10, 2),
    predicted_annual_value DECIMAL(10, 2),
    churn_probability DECIMAL(5, 4), -- 0-1 probability of churning
    churn_risk_segment TEXT CHECK (
        churn_risk_segment IN ('low', 'medium', 'high', 'critical')
    ),
    -- Segmentation
    customer_segment TEXT CHECK (customer_segment IN (
        'high_value', 'medium_value', 'low_value', 'at_risk', 'new', 'dormant'
    )),
    rfm_score TEXT, -- Recency, Frequency, Monetary score (e.g., '555')
    -- Engagement
    days_since_last_purchase INTEGER,
    predicted_next_purchase_date DATE,
    engagement_score DECIMAL(3, 2), -- 0-1 score
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (customer_id, calculation_date)
);

-- Service demand patterns
CREATE TABLE IF NOT EXISTS analytics_demand_patterns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pattern_type TEXT NOT NULL CHECK (pattern_type IN (
        'daily', 'weekly', 'monthly', 'seasonal', 'holiday', 'weather_based'
    )),
    service_category TEXT, -- 'repair', 'maintenance', 'installation', etc
    day_of_week INTEGER, -- 0-6 (Sunday-Saturday)
    month INTEGER, -- 1-12
    hour INTEGER, -- 0-23
    temperature_range TEXT, -- 'hot', 'mild', 'cold'
    weather_condition TEXT, -- 'sunny', 'rainy', 'snow', etc
    holiday_name TEXT,
    demand_multiplier DECIMAL(5, 2) NOT NULL DEFAULT 1.0, -- vs baseline
    average_bookings DECIMAL(8, 2),
    confidence_score DECIMAL(3, 2),
    sample_size INTEGER,
    last_calculated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Equipment failure predictions
CREATE TABLE IF NOT EXISTS analytics_equipment_predictions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    equipment_id UUID NOT NULL REFERENCES customer_equipment (
        id
    ) ON DELETE CASCADE,
    prediction_date DATE NOT NULL DEFAULT current_date,
    failure_probability DECIMAL(5, 4) NOT NULL, -- 0-1 probability
    risk_level TEXT CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
    predicted_failure_date DATE,
    confidence_interval_days INTEGER, -- +/- days
    contributing_factors JSONB, -- age, usage, maintenance history, etc
    recommended_action TEXT,
    maintenance_priority INTEGER, -- 1-5, 1=highest
    estimated_repair_cost DECIMAL(10, 2),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Marketing campaign analytics
CREATE TABLE IF NOT EXISTS analytics_campaign_performance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- links to marketing automation
    campaign_id UUID REFERENCES marketing_campaigns (id),
    metric_date DATE NOT NULL,
    impressions INTEGER DEFAULT 0,
    clicks INTEGER DEFAULT 0,
    conversions INTEGER DEFAULT 0,
    cost DECIMAL(10, 2) DEFAULT 0,
    revenue DECIMAL(10, 2) DEFAULT 0,
    ctr DECIMAL(5, 4), -- Click-through rate
    conversion_rate DECIMAL(5, 4),
    cost_per_click DECIMAL(8, 2),
    cost_per_acquisition DECIMAL(10, 2),
    roi DECIMAL(8, 2), -- Return on investment %
    bookings_generated INTEGER DEFAULT 0,
    new_customers_acquired INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Technician performance analytics
CREATE TABLE IF NOT EXISTS analytics_technician_performance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    technician_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,
    metric_date DATE NOT NULL,
    jobs_completed INTEGER DEFAULT 0,
    jobs_scheduled INTEGER DEFAULT 0,
    completion_rate DECIMAL(5, 2),
    total_revenue_generated DECIMAL(10, 2) DEFAULT 0,
    average_job_value DECIMAL(10, 2),
    average_job_duration_minutes INTEGER,
    first_time_fix_rate DECIMAL(5, 2),
    customer_satisfaction_avg DECIMAL(3, 2),
    callbacks_required INTEGER DEFAULT 0,
    parts_efficiency_score DECIMAL(3, 2), -- how well they estimate parts
    on_time_arrival_rate DECIMAL(5, 2),
    upsells_generated INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (technician_id, metric_date)
);

-- Service area performance
CREATE TABLE IF NOT EXISTS analytics_service_area_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    zip_code TEXT NOT NULL,
    metric_date DATE NOT NULL,
    total_customers INTEGER DEFAULT 0,
    active_customers INTEGER DEFAULT 0,
    total_bookings INTEGER DEFAULT 0,
    total_revenue DECIMAL(10, 2) DEFAULT 0,
    average_job_value DECIMAL(10, 2),
    market_penetration_pct DECIMAL(5, 2), -- % of households served
    customer_density DECIMAL(8, 2), -- customers per sq mile
    average_drive_time_minutes INTEGER,
    profitability_score DECIMAL(3, 2), -- 0-1 score
    growth_rate_pct DECIMAL(5, 2), -- vs last period
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (zip_code, metric_date)
);

-- Business KPIs dashboard
CREATE TABLE IF NOT EXISTS analytics_kpis (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kpi_name TEXT NOT NULL,
    kpi_category TEXT NOT NULL CHECK (kpi_category IN (
        'financial', 'operational', 'customer', 'growth', 'efficiency'
    )),
    metric_date DATE NOT NULL,
    actual_value DECIMAL(12, 2) NOT NULL,
    target_value DECIMAL(12, 2),
    previous_period_value DECIMAL(12, 2),
    change_amount DECIMAL(12, 2),
    change_percent DECIMAL(5, 2),
    performance_status TEXT CHECK (performance_status IN (
        'exceeds', 'meets', 'below', 'critical'
    )),
    trend TEXT CHECK (trend IN ('up', 'down', 'stable')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (kpi_name, metric_date)
);

-- Cohort analysis
CREATE TABLE IF NOT EXISTS analytics_cohorts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cohort_name TEXT NOT NULL,
    cohort_type TEXT NOT NULL CHECK (cohort_type IN (
        'acquisition_month', 'first_service_type', 'equipment_type',
        'service_area', 'referral_source', 'customer_segment'
    )),
    cohort_start_date DATE NOT NULL,
    cohort_month INTEGER NOT NULL, -- 0, 1, 2, ... months since cohort start
    customer_count INTEGER DEFAULT 0,
    active_customers INTEGER DEFAULT 0,
    retention_rate DECIMAL(5, 2),
    revenue DECIMAL(10, 2) DEFAULT 0,
    revenue_per_customer DECIMAL(10, 2),
    repeat_purchase_rate DECIMAL(5, 2),
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (cohort_name, cohort_month)
);

-- Real-time analytics cache
CREATE TABLE IF NOT EXISTS analytics_cache (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cache_key TEXT NOT NULL UNIQUE,
    cache_type TEXT NOT NULL,
    cached_data JSONB NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_daily_metrics_date ON analytics_daily_metrics (
    metric_date DESC
);
CREATE INDEX IF NOT EXISTS idx_forecast_models_type ON analytics_forecast_models (
    model_type
);
CREATE INDEX IF NOT EXISTS idx_forecast_models_active ON analytics_forecast_models (
    is_active
);
CREATE INDEX IF NOT EXISTS idx_forecasts_model_id ON analytics_forecasts (
    model_id
);
CREATE INDEX IF NOT EXISTS idx_forecasts_date ON analytics_forecasts (
    forecast_date
);
CREATE INDEX IF NOT EXISTS idx_forecasts_type ON analytics_forecasts (
    forecast_type
);
CREATE INDEX IF NOT EXISTS idx_customer_ltv_customer_id ON analytics_customer_ltv (
    customer_id
);
CREATE INDEX IF NOT EXISTS idx_customer_ltv_date ON analytics_customer_ltv (
    calculation_date DESC
);
CREATE INDEX IF NOT EXISTS idx_customer_ltv_segment ON analytics_customer_ltv (
    customer_segment
);
CREATE INDEX IF NOT EXISTS idx_customer_ltv_churn_risk ON analytics_customer_ltv (
    churn_risk_segment
);
CREATE INDEX IF NOT EXISTS idx_demand_patterns_type ON analytics_demand_patterns (
    pattern_type
);
CREATE INDEX IF NOT EXISTS idx_equipment_predictions_equipment_id ON analytics_equipment_predictions (
    equipment_id
);
CREATE INDEX IF NOT EXISTS idx_equipment_predictions_risk ON analytics_equipment_predictions (
    risk_level
);
CREATE INDEX IF NOT EXISTS idx_equipment_predictions_date ON analytics_equipment_predictions (
    prediction_date
);
CREATE INDEX IF NOT EXISTS idx_campaign_performance_campaign_id ON analytics_campaign_performance (
    campaign_id
);
CREATE INDEX IF NOT EXISTS idx_campaign_performance_date ON analytics_campaign_performance (
    metric_date DESC
);
CREATE INDEX IF NOT EXISTS idx_technician_performance_tech_id ON analytics_technician_performance (
    technician_id
);
CREATE INDEX IF NOT EXISTS idx_technician_performance_date ON analytics_technician_performance (
    metric_date DESC
);
CREATE INDEX IF NOT EXISTS idx_service_area_metrics_zip ON analytics_service_area_metrics (
    zip_code
);
CREATE INDEX IF NOT EXISTS idx_service_area_metrics_date ON analytics_service_area_metrics (
    metric_date DESC
);
CREATE INDEX IF NOT EXISTS idx_kpis_category ON analytics_kpis (kpi_category);
CREATE INDEX IF NOT EXISTS idx_kpis_date ON analytics_kpis (metric_date DESC);
CREATE INDEX IF NOT EXISTS idx_cohorts_name ON analytics_cohorts (cohort_name);
CREATE INDEX IF NOT EXISTS idx_cohorts_type ON analytics_cohorts (cohort_type);
CREATE INDEX IF NOT EXISTS idx_analytics_cache_key ON analytics_cache (
    cache_key
);
CREATE INDEX IF NOT EXISTS idx_analytics_cache_expires ON analytics_cache (
    expires_at
);

-- Triggers
CREATE TRIGGER update_forecast_models_updated_at
BEFORE UPDATE ON analytics_forecast_models
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_customer_ltv_updated_at
BEFORE UPDATE ON analytics_customer_ltv
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_demand_patterns_updated_at
BEFORE UPDATE ON analytics_demand_patterns
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_equipment_predictions_updated_at
BEFORE UPDATE ON analytics_equipment_predictions
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_analytics_cache_updated_at
BEFORE UPDATE ON analytics_cache
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

-- Function to calculate daily metrics
CREATE OR REPLACE FUNCTION calculate_daily_metrics(
    p_date DATE DEFAULT current_date
)
RETURNS VOID AS $$
DECLARE
  v_revenue DECIMAL(10,2);
  v_invoices_issued INTEGER;
  v_invoices_paid INTEGER;
  v_avg_invoice DECIMAL(10,2);
  v_new_customers INTEGER;
  v_total_bookings INTEGER;
  v_completed_bookings INTEGER;
  v_cancelled_bookings INTEGER;
  v_avg_rating DECIMAL(3,2);
BEGIN
  -- Calculate revenue
  SELECT
    COALESCE(SUM(amount_paid), 0),
    COUNT(*) FILTER (WHERE status IN ('paid', 'partial', 'overdue', 'unpaid')),
    COUNT(*) FILTER (WHERE status = 'paid')
  INTO v_revenue, v_invoices_issued, v_invoices_paid
  FROM invoices
  WHERE DATE(invoice_date) = p_date;

  -- Average invoice value
  SELECT COALESCE(AVG(total), 0)
  INTO v_avg_invoice
  FROM invoices
  WHERE DATE(invoice_date) = p_date;

  -- New customers
  SELECT COUNT(*)
  INTO v_new_customers
  FROM customers
  WHERE DATE(created_at) = p_date;

  -- Bookings
  SELECT
    COUNT(*),
    COUNT(*) FILTER (WHERE status = 'completed'),
    COUNT(*) FILTER (WHERE status = 'cancelled')
  INTO v_total_bookings, v_completed_bookings, v_cancelled_bookings
  FROM bookings
  WHERE DATE(scheduled_at) = p_date;

  -- Average rating
  SELECT COALESCE(AVG(rating), 0)
  INTO v_avg_rating
  FROM customer_reviews
  WHERE DATE(created_at) = p_date;

  -- Insert or update daily metrics
  INSERT INTO analytics_daily_metrics (
    metric_date, total_revenue, total_invoices_issued, total_invoices_paid,
    average_invoice_value, new_customers, total_bookings, completed_bookings,
    cancelled_bookings, average_rating
  ) VALUES (
    p_date, v_revenue, v_invoices_issued, v_invoices_paid,
    v_avg_invoice, v_new_customers, v_total_bookings, v_completed_bookings,
    v_cancelled_bookings, v_avg_rating
  )
  ON CONFLICT (metric_date) DO UPDATE SET
    total_revenue = EXCLUDED.total_revenue,
    total_invoices_issued = EXCLUDED.total_invoices_issued,
    total_invoices_paid = EXCLUDED.total_invoices_paid,
    average_invoice_value = EXCLUDED.average_invoice_value,
    new_customers = EXCLUDED.new_customers,
    total_bookings = EXCLUDED.total_bookings,
    completed_bookings = EXCLUDED.completed_bookings,
    cancelled_bookings = EXCLUDED.cancelled_bookings,
    average_rating = EXCLUDED.average_rating;
END;
$$ LANGUAGE plpgsql;

-- Function to calculate customer LTV
CREATE OR REPLACE FUNCTION calculate_customer_ltv(p_customer_id UUID)
RETURNS VOID AS $$
DECLARE
  v_first_purchase DATE;
  v_last_purchase DATE;
  v_total_purchases INTEGER;
  v_total_revenue DECIMAL(10,2);
  v_avg_order_value DECIMAL(10,2);
  v_purchase_frequency DECIMAL(5,2);
  v_predicted_ltv DECIMAL(10,2);
  v_days_since_last INTEGER;
  v_churn_probability DECIMAL(5,4);
  v_churn_risk TEXT;
  v_segment TEXT;
BEGIN
  -- Get customer purchase history
  SELECT
    MIN(invoice_date),
    MAX(invoice_date),
    COUNT(*),
    COALESCE(SUM(total), 0),
    COALESCE(AVG(total), 0)
  INTO
    v_first_purchase,
    v_last_purchase,
    v_total_purchases,
    v_total_revenue,
    v_avg_order_value
  FROM invoices
  WHERE customer_id = p_customer_id
    AND status = 'paid';

  -- Calculate purchase frequency (purchases per year)
  IF v_first_purchase IS NOT NULL AND v_last_purchase IS NOT NULL THEN
    v_purchase_frequency := v_total_purchases::DECIMAL /
      GREATEST((v_last_purchase - v_first_purchase)::DECIMAL / 365.25, 0.1);
  ELSE
    v_purchase_frequency := 0;
  END IF;

  -- Days since last purchase
  v_days_since_last := COALESCE(CURRENT_DATE - v_last_purchase, 9999);

  -- Simple churn prediction (can be replaced with ML model)
  v_churn_probability := CASE
    WHEN v_days_since_last > 730 THEN 0.9 -- 2+ years
    WHEN v_days_since_last > 365 THEN 0.6 -- 1-2 years
    WHEN v_days_since_last > 180 THEN 0.3 -- 6-12 months
    ELSE 0.1 -- < 6 months
  END;

  -- Churn risk segment
  v_churn_risk := CASE
    WHEN v_churn_probability >= 0.75 THEN 'critical'
    WHEN v_churn_probability >= 0.5 THEN 'high'
    WHEN v_churn_probability >= 0.25 THEN 'medium'
    ELSE 'low'
  END;

  -- Customer segment
  v_segment := CASE
    WHEN v_total_revenue >= 10000 THEN 'high_value'
    WHEN v_total_revenue >= 5000 THEN 'medium_value'
    WHEN v_total_revenue >= 1000 THEN 'low_value'
    WHEN v_total_purchases = 0 THEN 'new'
    WHEN v_days_since_last > 365 THEN 'dormant'
    ELSE 'low_value'
  END;

  -- Predicted LTV (simple model: avg order value * frequency * expected years)
  v_predicted_ltv := v_avg_order_value * v_purchase_frequency *
                     CASE
                       WHEN v_churn_probability < 0.5 THEN 5.0 -- 5 years
                       WHEN v_churn_probability < 0.75 THEN 3.0 -- 3 years
                       ELSE 1.0 -- 1 year
                     END;

  -- Insert or update LTV record
  INSERT INTO analytics_customer_ltv (
    customer_id, first_purchase_date, last_purchase_date, total_purchases,
    total_revenue, average_order_value, purchase_frequency, predicted_ltv,
    churn_probability, churn_risk_segment, customer_segment, days_since_last_purchase
  ) VALUES (
    p_customer_id, v_first_purchase, v_last_purchase, v_total_purchases,
    v_total_revenue, v_avg_order_value, v_purchase_frequency, v_predicted_ltv,
    v_churn_probability, v_churn_risk, v_segment, v_days_since_last
  )
  ON CONFLICT (customer_id, calculation_date) DO UPDATE SET
    first_purchase_date = EXCLUDED.first_purchase_date,
    last_purchase_date = EXCLUDED.last_purchase_date,
    total_purchases = EXCLUDED.total_purchases,
    total_revenue = EXCLUDED.total_revenue,
    average_order_value = EXCLUDED.average_order_value,
    purchase_frequency = EXCLUDED.purchase_frequency,
    predicted_ltv = EXCLUDED.predicted_ltv,
    churn_probability = EXCLUDED.churn_probability,
    churn_risk_segment = EXCLUDED.churn_risk_segment,
    customer_segment = EXCLUDED.customer_segment,
    days_since_last_purchase = EXCLUDED.days_since_last_purchase,
    updated_at = NOW();
END;
$$ LANGUAGE plpgsql;

-- Comments
COMMENT ON TABLE analytics_daily_metrics IS 'Daily business metrics snapshot';
COMMENT ON TABLE analytics_forecast_models IS 'ML forecasting models and their performance';
COMMENT ON TABLE analytics_forecasts IS 'Predictive forecasts for revenue, demand, inventory, etc';
COMMENT ON TABLE analytics_customer_ltv IS 'Customer lifetime value analysis and churn prediction';
COMMENT ON TABLE analytics_demand_patterns IS 'Service demand patterns by time, weather, season';
COMMENT ON TABLE analytics_equipment_predictions IS 'Predictive maintenance for equipment';
COMMENT ON TABLE analytics_campaign_performance IS 'Marketing campaign ROI tracking';
COMMENT ON TABLE analytics_technician_performance IS 'Technician KPIs and performance metrics';
COMMENT ON TABLE analytics_service_area_metrics IS 'Geographic performance by ZIP code';
COMMENT ON TABLE analytics_kpis IS 'Key business performance indicators dashboard';
COMMENT ON TABLE analytics_cohorts IS 'Cohort analysis for customer retention';
