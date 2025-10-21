-- =====================================================
-- ANALYTICS & BUSINESS INTELLIGENCE SYSTEM
-- Complete database schema for advanced analytics
-- =====================================================

-- =====================================================
-- CUSTOMER ANALYTICS
-- =====================================================

-- Customer acquisition tracking
CREATE TABLE IF NOT EXISTS customer_acquisition_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    -- Acquisition data
    channel TEXT NOT NULL CHECK (
        channel IN (
            'organic_search',
            'paid_search',
            'social_media',
            'direct',
            'referral',
            'email',
            'sms',
            'offline',
            'partner',
            'other'
        )
    ),
    source TEXT, -- e.g., 'google', 'facebook', 'yelp'
    medium TEXT, -- e.g., 'cpc', 'organic', 'social'
    campaign TEXT, -- campaign name
    content TEXT, -- ad content
    term TEXT, -- search term

    -- Attribution
    first_touch_channel TEXT,
    first_touch_source TEXT,
    first_touch_campaign TEXT,
    first_touch_at TIMESTAMPTZ,

    last_touch_channel TEXT,
    last_touch_source TEXT,
    last_touch_campaign TEXT,
    last_touch_at TIMESTAMPTZ,

    -- Conversion
    converted BOOLEAN DEFAULT false,
    converted_at TIMESTAMPTZ,
    first_booking_id UUID REFERENCES bookings (id),

    -- Cost data
    acquisition_cost DECIMAL(10, 2),

    -- Device & location
    device_type TEXT CHECK (device_type IN ('desktop', 'mobile', 'tablet')),
    device_os TEXT,
    browser TEXT,
    landing_page TEXT,
    referrer TEXT,

    -- UTM parameters
    utm_source TEXT,
    utm_medium TEXT,
    utm_campaign TEXT,
    utm_content TEXT,
    utm_term TEXT,

    -- Context
    session_id TEXT,
    ip_address INET,
    user_agent TEXT,

    created_at TIMESTAMPTZ DEFAULT now()
);

-- Customer cohorts for retention analysis
CREATE TABLE IF NOT EXISTS customer_cohorts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    -- Cohort definition
    cohort_type TEXT NOT NULL CHECK (
        cohort_type IN (
            'signup_month',
            'first_booking_month',
            'acquisition_channel',
            'service_type',
            'market',
            'custom'
        )
    ),
    cohort_name TEXT NOT NULL,
    cohort_period TEXT NOT NULL, -- e.g., '2024-01', 'Q1-2024'

    -- Cohort entry
    joined_cohort_at TIMESTAMPTZ NOT NULL,

    -- Retention tracking
    last_activity_at TIMESTAMPTZ,
    booking_count INTEGER DEFAULT 0,
    revenue_total DECIMAL(10, 2) DEFAULT 0,

    -- Churn tracking
    is_churned BOOLEAN DEFAULT false,
    churned_at TIMESTAMPTZ,
    churn_reason TEXT,

    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Customer churn prediction
CREATE TABLE IF NOT EXISTS customer_churn_predictions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    -- Prediction
    churn_probability DECIMAL(5, 4) NOT NULL CHECK (
        churn_probability >= 0 AND churn_probability <= 1
    ),
    risk_score INTEGER NOT NULL CHECK (risk_score >= 0 AND risk_score <= 100),
    risk_level TEXT NOT NULL CHECK (
        risk_level IN ('low', 'medium', 'high', 'critical')
    ),

    -- Contributing factors
    -- [{"factor": "no_booking_90d", "weight": 0.3}, ...]
    factors JSONB NOT NULL DEFAULT '[]',

    -- Engagement signals
    days_since_last_booking INTEGER,
    days_since_last_contact INTEGER,
    booking_frequency_change DECIMAL(5, 2), -- % change from baseline
    avg_booking_value_change DECIMAL(5, 2),
    complaint_count INTEGER DEFAULT 0,
    cancellation_count INTEGER DEFAULT 0,

    -- Predicted lifetime value
    predicted_ltv DECIMAL(10, 2),
    predicted_next_booking_date DATE,

    -- Actions
    is_at_risk BOOLEAN DEFAULT false,
    outreach_recommended BOOLEAN DEFAULT false,
    -- 'discount', 'maintenance_reminder', 'satisfaction_check'
    outreach_strategy TEXT,

    -- Model metadata
    model_version TEXT NOT NULL,
    prediction_confidence DECIMAL(5, 4),
    predicted_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    -- Outcome tracking
    actual_churned BOOLEAN,
    actual_churned_at TIMESTAMPTZ,
    prediction_accuracy DECIMAL(5, 4),

    created_at TIMESTAMPTZ DEFAULT now()
);

-- Customer lifetime value tracking
CREATE TABLE IF NOT EXISTS customer_ltv_calculations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    -- Historical LTV
    historical_revenue DECIMAL(10, 2) NOT NULL DEFAULT 0,
    historical_profit DECIMAL(10, 2) NOT NULL DEFAULT 0,
    booking_count INTEGER NOT NULL DEFAULT 0,

    -- Predicted LTV
    predicted_ltv DECIMAL(10, 2) NOT NULL,
    predicted_bookings INTEGER,
    predicted_retention_months INTEGER,

    -- RFM Analysis
    recency_days INTEGER NOT NULL, -- Days since last booking
    frequency_count INTEGER NOT NULL, -- Total bookings
    monetary_value DECIMAL(10, 2) NOT NULL, -- Total revenue
    -- e.g., 555 = best
    rfm_score INTEGER CHECK (rfm_score >= 111 AND rfm_score <= 555),
    rfm_segment TEXT, -- 'champions', 'loyal', 'at_risk', 'lost'

    -- Acquisition
    acquisition_channel TEXT,
    acquisition_cost DECIMAL(10, 2),
    cac_ratio DECIMAL(10, 2), -- LTV / CAC

    -- Time-based metrics
    customer_age_days INTEGER NOT NULL,
    avg_days_between_bookings DECIMAL(10, 2),

    -- Model metadata
    calculation_method TEXT NOT NULL CHECK (
        calculation_method IN ('historical', 'predicted', 'hybrid')
    ),
    model_version TEXT,
    confidence_interval_low DECIMAL(10, 2),
    confidence_interval_high DECIMAL(10, 2),
    calculated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    created_at TIMESTAMPTZ DEFAULT now()
);

-- =====================================================
-- REVENUE ANALYTICS
-- =====================================================

-- Revenue forecasting
CREATE TABLE IF NOT EXISTS revenue_forecasts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Forecast period
    forecast_date DATE NOT NULL,
    forecast_period TEXT NOT NULL CHECK (
        forecast_period IN ('daily', 'weekly', 'monthly')
    ),

    -- Forecast values
    forecasted_revenue DECIMAL(10, 2) NOT NULL,
    confidence_interval_low DECIMAL(10, 2) NOT NULL,
    confidence_interval_high DECIMAL(10, 2) NOT NULL,
    confidence_level DECIMAL(5, 4) NOT NULL DEFAULT 0.95, -- 95% confidence

    -- Components
    base_revenue DECIMAL(10, 2), -- Baseline trend
    seasonal_component DECIMAL(10, 2), -- Seasonal adjustment
    growth_component DECIMAL(10, 2), -- Growth trend

    -- Segmentation
    service_category TEXT,
    market TEXT,

    -- Actual vs forecast (for accuracy tracking)
    actual_revenue DECIMAL(10, 2),
    forecast_error DECIMAL(10, 2),
    mape DECIMAL(5, 2), -- Mean Absolute Percentage Error

    -- Model metadata
    model_type TEXT NOT NULL CHECK (
        model_type IN ('arima', 'prophet', 'regression', 'ensemble')
    ),
    model_version TEXT NOT NULL,
    training_period_start DATE,
    training_period_end DATE,

    -- Scenario analysis
    scenario_name TEXT, -- 'base', 'optimistic', 'pessimistic', 'custom'
    scenario_assumptions JSONB, -- {"price_increase": 0.05, "demand_lift": 0.10}

    created_at TIMESTAMPTZ DEFAULT now()
);

-- Revenue trends and decomposition
CREATE TABLE IF NOT EXISTS revenue_trends (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Period
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    period_type TEXT NOT NULL CHECK (
        period_type IN ('daily', 'weekly', 'monthly', 'quarterly', 'yearly')
    ),

    -- Revenue metrics
    total_revenue DECIMAL(10, 2) NOT NULL DEFAULT 0,
    mrr DECIMAL(10, 2), -- Monthly Recurring Revenue (for subscriptions)
    gmv DECIMAL(10, 2), -- Gross Merchandise Value
    net_revenue DECIMAL(10, 2), -- After refunds/discounts

    -- Order metrics
    order_count INTEGER NOT NULL DEFAULT 0,
    avg_order_value DECIMAL(10, 2),

    -- Refunds
    refund_count INTEGER DEFAULT 0,
    refund_amount DECIMAL(10, 2) DEFAULT 0,
    refund_rate DECIMAL(5, 4), -- refund_amount / total_revenue

    -- Segmentation
    revenue_by_service JSONB, -- {"hvac_repair": 5000, "installation": 15000}
    revenue_by_market JSONB,
    revenue_by_channel JSONB,

    -- Growth metrics
    revenue_growth_pct DECIMAL(5, 2), -- % change vs previous period
    order_growth_pct DECIMAL(5, 2),
    aov_growth_pct DECIMAL(5, 2),

    -- Trend components
    trend_value DECIMAL(10, 2),
    seasonal_value DECIMAL(10, 2),
    residual_value DECIMAL(10, 2),

    created_at TIMESTAMPTZ DEFAULT now()
);

-- =====================================================
-- TECHNICIAN ANALYTICS
-- =====================================================

-- Technician performance metrics
CREATE TABLE IF NOT EXISTS technician_performance_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    technician_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,
    -- Period
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    period_type TEXT NOT NULL CHECK (
        period_type IN ('daily', 'weekly', 'monthly', 'quarterly')
    ),

    -- Productivity
    jobs_completed INTEGER NOT NULL DEFAULT 0,
    jobs_scheduled INTEGER NOT NULL DEFAULT 0,
    completion_rate DECIMAL(5, 4),

    -- Time tracking
    total_hours DECIMAL(10, 2) NOT NULL DEFAULT 0,
    billable_hours DECIMAL(10, 2) NOT NULL DEFAULT 0,
    travel_hours DECIMAL(10, 2) DEFAULT 0,
    utilization_rate DECIMAL(5, 4), -- billable / total

    -- Quality
    first_time_fix_count INTEGER DEFAULT 0,
    first_time_fix_rate DECIMAL(5, 4),
    rework_count INTEGER DEFAULT 0,
    rework_rate DECIMAL(5, 4),
    repeat_visit_count INTEGER DEFAULT 0,

    -- Revenue
    revenue_generated DECIMAL(10, 2) NOT NULL DEFAULT 0,
    avg_job_revenue DECIMAL(10, 2),
    upsell_count INTEGER DEFAULT 0,
    upsell_revenue DECIMAL(10, 2) DEFAULT 0,
    upsell_rate DECIMAL(5, 4),

    -- Customer satisfaction
    total_ratings INTEGER DEFAULT 0,
    avg_rating DECIMAL(3, 2),
    five_star_count INTEGER DEFAULT 0,
    five_star_rate DECIMAL(5, 4),
    complaint_count INTEGER DEFAULT 0,

    -- Efficiency
    avg_job_duration_minutes DECIMAL(10, 2),
    avg_travel_time_minutes DECIMAL(10, 2),
    on_time_arrival_count INTEGER DEFAULT 0,
    on_time_arrival_rate DECIMAL(5, 4),

    -- Rankings (within company)
    productivity_rank INTEGER,
    quality_rank INTEGER,
    revenue_rank INTEGER,
    satisfaction_rank INTEGER,

    -- Flags
    needs_coaching BOOLEAN DEFAULT false,
    coaching_areas TEXT [], -- ['efficiency', 'quality', 'customer_service']
    is_top_performer BOOLEAN DEFAULT false,

    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    UNIQUE (technician_id, period_start, period_end, period_type)
);

-- Technician ratings and reviews
CREATE TABLE IF NOT EXISTS technician_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    technician_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    booking_id UUID REFERENCES bookings (id) ON DELETE SET NULL,
    -- Rating
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),

    -- Review content
    review_text TEXT,
    review_title TEXT,

    -- Sentiment analysis
    sentiment TEXT CHECK (sentiment IN ('positive', 'neutral', 'negative')),
    sentiment_score DECIMAL(5, 4), -- -1 to 1

    -- Categories
    -- ['punctuality', 'professionalism', 'quality', 'communication']
    categories TEXT [],

    -- Verification
    is_verified BOOLEAN DEFAULT false,
    verification_method TEXT, -- 'email', 'sms', 'booking_confirmed'

    -- Response
    technician_response TEXT,
    responded_at TIMESTAMPTZ,

    -- Moderation
    is_flagged BOOLEAN DEFAULT false,
    flagged_reason TEXT,
    is_visible BOOLEAN DEFAULT true,

    -- Source
    review_source TEXT CHECK (
        review_source IN ('internal', 'google', 'facebook', 'yelp', 'other')
    ),
    external_review_id TEXT,
    external_review_url TEXT,

    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- =====================================================
-- OPERATIONS ANALYTICS
-- =====================================================

-- Response time tracking
CREATE TABLE IF NOT EXISTS response_time_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Request info
    request_type TEXT NOT NULL CHECK (
        request_type IN ('booking', 'quote', 'support', 'emergency', 'callback')
    ),
    request_id UUID, -- booking_id, conversation_id, etc.
    channel TEXT NOT NULL CHECK (
        channel IN ('phone', 'email', 'sms', 'chat', 'web_form', 'mobile_app')
    ),

    -- Timing
    request_received_at TIMESTAMPTZ NOT NULL,
    first_response_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,

    -- Calculated times (in seconds)
    time_to_first_response INTEGER,
    time_to_resolution INTEGER,

    -- SLA
    sla_target_seconds INTEGER,
    sla_met BOOLEAN,
    sla_breach_seconds INTEGER, -- How many seconds past SLA

    -- Assignment
    assigned_to UUID REFERENCES employees (id),
    assigned_at TIMESTAMPTZ,
    time_to_assignment INTEGER,

    -- Priority
    priority TEXT CHECK (
        priority IN ('low', 'normal', 'high', 'urgent', 'emergency')
    ),

    -- Queue info
    queue_name TEXT,
    queue_position INTEGER,
    queue_wait_time INTEGER,

    -- Market/location
    market TEXT,
    customer_zip TEXT,

    -- Context
    business_hours BOOLEAN, -- Was it during business hours?
    day_of_week TEXT,
    hour_of_day INTEGER,

    created_at TIMESTAMPTZ DEFAULT now()
);

-- Completion rate tracking
CREATE TABLE IF NOT EXISTS completion_rate_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Period
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    period_type TEXT NOT NULL CHECK (
        period_type IN ('daily', 'weekly', 'monthly')
    ),

    -- Funnel metrics
    scheduled_count INTEGER NOT NULL DEFAULT 0,
    confirmed_count INTEGER NOT NULL DEFAULT 0,
    completed_count INTEGER NOT NULL DEFAULT 0,
    cancelled_count INTEGER NOT NULL DEFAULT 0,
    no_show_count INTEGER NOT NULL DEFAULT 0,
    rescheduled_count INTEGER NOT NULL DEFAULT 0,

    -- Rates
    completion_rate DECIMAL(5, 4), -- completed / scheduled
    cancellation_rate DECIMAL(5, 4),
    no_show_rate DECIMAL(5, 4),
    reschedule_rate DECIMAL(5, 4),

    -- On-time performance
    on_time_count INTEGER DEFAULT 0,
    late_count INTEGER DEFAULT 0,
    on_time_rate DECIMAL(5, 4),
    avg_lateness_minutes DECIMAL(10, 2),

    -- Segmentation
    service_category TEXT,
    market TEXT,
    technician_id UUID REFERENCES employees (id),

    -- Cancellation reasons
    -- {"customer_cancelled": 10, "weather": 2, "emergency": 1}
    cancellation_reasons JSONB,

    -- Quality
    rework_required_count INTEGER DEFAULT 0,
    rework_rate DECIMAL(5, 4),

    created_at TIMESTAMPTZ DEFAULT now()
);

-- =====================================================
-- COMMUNICATION HUB
-- =====================================================

-- SMS/Email conversations
CREATE TABLE IF NOT EXISTS communication_threads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID REFERENCES customers (id) ON DELETE CASCADE,

    -- Thread info
    thread_type TEXT NOT NULL CHECK (thread_type IN ('sms', 'email', 'chat')),
    subject TEXT,

    -- Status
    status TEXT NOT NULL CHECK (
        status IN ('open', 'waiting', 'resolved', 'closed')
    ),

    -- Assignment
    assigned_to UUID REFERENCES employees (id),
    assigned_at TIMESTAMPTZ,

    -- Timing
    first_message_at TIMESTAMPTZ,
    last_message_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    closed_at TIMESTAMPTZ,

    -- Metrics
    message_count INTEGER DEFAULT 0,
    customer_message_count INTEGER DEFAULT 0,
    employee_message_count INTEGER DEFAULT 0,
    avg_response_time_seconds INTEGER,

    -- Related entities
    booking_id UUID REFERENCES bookings (id),
    invoice_id UUID REFERENCES invoices (id),

    -- Tags
    tags TEXT [],

    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Individual messages
CREATE TABLE IF NOT EXISTS communication_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    thread_id UUID NOT NULL REFERENCES communication_threads (
        id
    ) ON DELETE CASCADE,
    -- Message info
    direction TEXT NOT NULL CHECK (direction IN ('inbound', 'outbound')),
    channel TEXT NOT NULL CHECK (channel IN ('sms', 'email', 'chat')),

    -- Sender/recipient
    from_customer_id UUID REFERENCES customers (id),
    from_employee_id UUID REFERENCES employees (id),
    from_phone TEXT,
    from_email TEXT,

    to_customer_id UUID REFERENCES customers (id),
    to_employee_id UUID REFERENCES employees (id),
    to_phone TEXT,
    to_email TEXT,

    -- Content
    subject TEXT,
    body TEXT NOT NULL,
    body_html TEXT,

    -- Attachments
    attachments JSONB, -- [{"name": "receipt.pdf", "url": "...", "size": 12345}]

    -- Template
    template_id UUID,
    template_name TEXT,
    -- {"customer_name": "John", "booking_date": "2024-01-15"}
    merge_fields JSONB,

    -- Delivery
    status TEXT NOT NULL CHECK (
        status IN ('queued', 'sent', 'delivered', 'failed', 'bounced')
    ),
    sent_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    opened_at TIMESTAMPTZ,
    clicked_at TIMESTAMPTZ,
    failed_at TIMESTAMPTZ,
    failure_reason TEXT,

    -- Provider
    provider TEXT, -- 'twilio', 'sendgrid', 'resend'
    provider_message_id TEXT,
    provider_status TEXT,

    -- Automation
    is_automated BOOLEAN DEFAULT false,
    automation_workflow_id UUID,
    automation_step_id UUID,

    -- Sentiment
    sentiment TEXT CHECK (sentiment IN ('positive', 'neutral', 'negative')),
    sentiment_score DECIMAL(5, 4),

    created_at TIMESTAMPTZ DEFAULT now()
);

-- Communication templates
CREATE TABLE IF NOT EXISTS communication_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Template info
    name TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL CHECK (
        category IN (
            'appointment_reminder',
            'confirmation',
            'follow_up',
            'review_request',
            'promotion',
            'notification',
            'other'
        )
    ),

    -- Channel
    channel TEXT NOT NULL CHECK (channel IN ('sms', 'email', 'both')),

    -- Content
    subject TEXT, -- For email
    body TEXT NOT NULL,
    body_html TEXT, -- For email

    -- Merge fields
    -- ['customer_name', 'booking_date', 'technician_name', ...]
    available_merge_fields TEXT [],

    -- Settings
    is_active BOOLEAN DEFAULT true,
    send_from TEXT, -- Phone number or email

    -- Usage tracking
    times_used INTEGER DEFAULT 0,
    last_used_at TIMESTAMPTZ,

    -- Ownership
    created_by UUID REFERENCES employees (id),

    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- =====================================================
-- WORKFLOW AUTOMATION
-- =====================================================

-- Automation workflows
CREATE TABLE IF NOT EXISTS automation_workflows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Workflow info
    name TEXT NOT NULL,
    description TEXT,
    workflow_type TEXT NOT NULL CHECK (
        workflow_type IN (
            'onboarding',
            'follow_up',
            'review_request',
            'maintenance_reminder',
            'win_back',
            'birthday',
            'anniversary',
            'seasonal',
            'custom'
        )
    ),

    -- Trigger
    trigger_type TEXT NOT NULL CHECK (
        trigger_type IN (
            'customer_created',
            'booking_completed',
            'days_after_booking',
            'days_inactive',
            'date_based',
            'manual'
        )
    ),
    trigger_config JSONB NOT NULL, -- {"days_after": 7, "time": "09:00"}

    -- Conditions
    -- [{"field": "total_bookings", "operator": ">=", "value": 1}]
    conditions JSONB,

    -- Status
    is_active BOOLEAN DEFAULT true,

    -- Statistics
    times_triggered INTEGER DEFAULT 0,
    times_completed INTEGER DEFAULT 0,
    success_rate DECIMAL(5, 4),

    -- Ownership
    created_by UUID REFERENCES employees (id),

    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Workflow steps
CREATE TABLE IF NOT EXISTS automation_workflow_steps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workflow_id UUID NOT NULL REFERENCES automation_workflows (
        id
    ) ON DELETE CASCADE,

    -- Step info
    step_order INTEGER NOT NULL,
    name TEXT NOT NULL,
    step_type TEXT NOT NULL CHECK (
        step_type IN (
            'send_email',
            'send_sms',
            'wait',
            'condition',
            'create_task',
            'update_field',
            'webhook'
        )
    ),

    -- Configuration
    config JSONB NOT NULL, -- {"template_id": "...", "wait_days": 3, "field": "status", "value": "active"}

    -- Conditions
    conditions JSONB, -- Run this step only if conditions are met

    -- Error handling
    on_error TEXT CHECK (on_error IN ('continue', 'stop', 'retry')),
    max_retries INTEGER DEFAULT 0,

    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Workflow executions
CREATE TABLE IF NOT EXISTS automation_workflow_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workflow_id UUID NOT NULL REFERENCES automation_workflows (
        id
    ) ON DELETE CASCADE,
    -- Target
    customer_id UUID REFERENCES customers (id) ON DELETE CASCADE,

    -- Execution
    status TEXT NOT NULL CHECK (
        status IN ('pending', 'running', 'completed', 'failed', 'cancelled')
    ),
    current_step_id UUID REFERENCES automation_workflow_steps (id),
    current_step_order INTEGER,

    -- Timing
    triggered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    next_step_at TIMESTAMPTZ,

    -- Results
    steps_completed INTEGER DEFAULT 0,
    steps_total INTEGER,
    error_message TEXT,

    -- Context
    context JSONB, -- Data available to all steps

    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Step execution logs
CREATE TABLE IF NOT EXISTS automation_step_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    execution_id UUID NOT NULL REFERENCES automation_workflow_executions (
        id
    ) ON DELETE CASCADE,
    step_id UUID NOT NULL REFERENCES automation_workflow_steps (
        id
    ) ON DELETE CASCADE,

    -- Execution
    status TEXT NOT NULL CHECK (
        status IN ('pending', 'running', 'completed', 'failed', 'skipped')
    ),

    -- Timing
    started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at TIMESTAMPTZ,

    -- Results
    result JSONB, -- Output from the step
    error_message TEXT,

    -- Retries
    retry_count INTEGER DEFAULT 0,

    created_at TIMESTAMPTZ DEFAULT now()
);

-- =====================================================
-- MARKETING CAMPAIGNS
-- =====================================================

-- Marketing campaigns
CREATE TABLE IF NOT EXISTS marketing_campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Campaign info
    name TEXT NOT NULL,
    description TEXT,
    campaign_type TEXT NOT NULL CHECK (
        campaign_type IN ('email', 'sms', 'both')
    ),

    -- Status
    status TEXT NOT NULL CHECK (
        status IN ('draft', 'scheduled', 'sending', 'sent', 'cancelled')
    ),

    -- Scheduling
    scheduled_send_at TIMESTAMPTZ,
    sent_at TIMESTAMPTZ,

    -- Content
    email_template_id UUID REFERENCES communication_templates (id),
    sms_template_id UUID REFERENCES communication_templates (id),

    subject TEXT,
    email_body TEXT,
    email_body_html TEXT,
    sms_body TEXT,

    -- Audience
    segment_id UUID, -- Reference to customer segment
    segment_conditions JSONB, -- {"status": "active", "last_booking_days": 90}
    estimated_audience_size INTEGER,
    actual_audience_size INTEGER,

    -- A/B Testing
    is_ab_test BOOLEAN DEFAULT false,
    ab_test_variant TEXT CHECK (ab_test_variant IN ('A', 'B')),
    ab_test_split_pct DECIMAL(5, 2) DEFAULT 50, -- % in variant A

    -- Tracking
    send_count INTEGER DEFAULT 0,
    delivered_count INTEGER DEFAULT 0,
    opened_count INTEGER DEFAULT 0,
    clicked_count INTEGER DEFAULT 0,
    bounced_count INTEGER DEFAULT 0,
    unsubscribed_count INTEGER DEFAULT 0,

    -- Conversion
    conversion_goal TEXT, -- 'booking', 'quote_request', 'signup'
    conversion_count INTEGER DEFAULT 0,
    conversion_revenue DECIMAL(10, 2) DEFAULT 0,

    -- Rates
    delivery_rate DECIMAL(5, 4),
    open_rate DECIMAL(5, 4),
    click_rate DECIMAL(5, 4),
    conversion_rate DECIMAL(5, 4),

    -- Cost
    campaign_cost DECIMAL(10, 2),
    roi DECIMAL(10, 2), -- conversion_revenue / campaign_cost

    -- Ownership
    created_by UUID REFERENCES employees (id),

    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Customer segments
CREATE TABLE IF NOT EXISTS customer_segments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Segment info
    name TEXT NOT NULL,
    description TEXT,
    segment_type TEXT NOT NULL CHECK (segment_type IN ('static', 'dynamic')),

    -- Conditions (for dynamic segments)
    -- [{"field": "last_booking_date", "operator": "<", "value": "90 days ago"}]
    conditions JSONB,

    -- Members (for static segments)
    customer_ids UUID [], -- Only for static segments

    -- Size
    estimated_size INTEGER,
    last_calculated_size INTEGER,
    last_calculated_at TIMESTAMPTZ,

    -- Usage
    is_active BOOLEAN DEFAULT true,
    times_used INTEGER DEFAULT 0,

    created_by UUID REFERENCES employees (id),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Promotional offers
CREATE TABLE IF NOT EXISTS promotional_offers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Offer info
    name TEXT NOT NULL,
    description TEXT,
    offer_type TEXT NOT NULL CHECK (
        offer_type IN (
            'percentage',
            'fixed_amount',
            'bundle',
            'free_service',
            'loyalty_points'
        )
    ),

    -- Discount
    discount_percentage DECIMAL(5, 2),
    discount_amount DECIMAL(10, 2),

    -- Codes
    promo_code TEXT UNIQUE,
    is_code_required BOOLEAN DEFAULT true,

    -- Validity
    valid_from DATE NOT NULL,
    valid_until DATE NOT NULL,
    is_active BOOLEAN DEFAULT true,

    -- Restrictions
    min_purchase_amount DECIMAL(10, 2),
    max_discount_amount DECIMAL(10, 2),
    max_uses_total INTEGER, -- Total redemptions allowed
    max_uses_per_customer INTEGER DEFAULT 1,

    -- Applicability
    applicable_services TEXT [], -- Service categories
    applicable_markets TEXT [],

    -- Audience
    segment_id UUID REFERENCES customer_segments (id),

    -- Usage tracking
    times_used INTEGER DEFAULT 0,
    total_discount_given DECIMAL(10, 2) DEFAULT 0,
    total_revenue_generated DECIMAL(10, 2) DEFAULT 0,

    created_by UUID REFERENCES employees (id),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Offer redemptions
CREATE TABLE IF NOT EXISTS offer_redemptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    offer_id UUID NOT NULL REFERENCES promotional_offers (id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    booking_id UUID REFERENCES bookings (id) ON DELETE SET NULL,
    invoice_id UUID REFERENCES invoices (id) ON DELETE SET NULL,

    -- Redemption
    promo_code_used TEXT,
    discount_amount DECIMAL(10, 2) NOT NULL,

    redeemed_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    created_at TIMESTAMPTZ DEFAULT now()
);

-- =====================================================
-- GOOGLE ANALYTICS 4 INTEGRATION
-- =====================================================

-- GA4 event tracking
CREATE TABLE IF NOT EXISTS ga4_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Event info
    event_name TEXT NOT NULL,
    event_category TEXT,
    event_label TEXT,
    event_value DECIMAL(10, 2),

    -- User
    customer_id UUID REFERENCES customers (id),
    session_id TEXT,
    client_id TEXT, -- GA4 client ID

    -- Context
    page_path TEXT,
    page_title TEXT,
    referrer TEXT,

    -- Device
    device_category TEXT, -- mobile, desktop, tablet
    device_os TEXT,
    browser TEXT,

    -- Location
    country TEXT,
    region TEXT,
    city TEXT,

    -- Custom dimensions
    custom_dimensions JSONB,

    -- Timestamp
    event_timestamp TIMESTAMPTZ NOT NULL DEFAULT now(),

    -- Sent to GA4
    sent_to_ga4 BOOLEAN DEFAULT false,
    sent_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ DEFAULT now()
);

-- =====================================================
-- INDEXES
-- =====================================================

-- Customer acquisition indexes
CREATE INDEX IF NOT EXISTS idx_customer_acquisition_customer ON customer_acquisition_events (
    customer_id
);
-- DISABLED (single-tenant): CREATE INDEX IF NOT EXISTS idx_customer_acquisition_company ON customer_acquisition_events (
-- DISABLED (single-tenant):     company_id
-- DISABLED (single-tenant): );
CREATE INDEX IF NOT EXISTS idx_customer_acquisition_channel ON customer_acquisition_events (
    channel
);
CREATE INDEX IF NOT EXISTS idx_customer_acquisition_converted ON customer_acquisition_events (
    converted, converted_at
);
CREATE INDEX IF NOT EXISTS idx_customer_acquisition_first_touch ON customer_acquisition_events (
    first_touch_at
);

-- Cohort indexes
CREATE INDEX IF NOT EXISTS idx_cohort_customer ON customer_cohorts (
    customer_id
);
-- DISABLED (single-tenant): -- DISABLED (single-tenant): CREATE INDEX IF NOT EXISTS idx_cohort_company ON customer_cohorts (company_id);
CREATE INDEX IF NOT EXISTS idx_cohort_type_period ON customer_cohorts (
    cohort_type, cohort_period
);
CREATE INDEX IF NOT EXISTS idx_cohort_churned ON customer_cohorts (
    is_churned, churned_at
);

-- Churn prediction indexes
CREATE INDEX IF NOT EXISTS idx_churn_prediction_customer ON customer_churn_predictions (
    customer_id
);
CREATE INDEX IF NOT EXISTS idx_churn_prediction_risk ON customer_churn_predictions (
    risk_level, is_at_risk
);
CREATE INDEX IF NOT EXISTS idx_churn_prediction_predicted_at ON customer_churn_predictions (
    predicted_at
);

-- LTV indexes
CREATE INDEX IF NOT EXISTS idx_ltv_customer ON customer_ltv_calculations (
    customer_id
);
-- DISABLED (single-tenant): CREATE INDEX IF NOT EXISTS idx_ltv_company ON customer_ltv_calculations (
-- DISABLED (single-tenant):     company_id
-- DISABLED (single-tenant): );
CREATE INDEX IF NOT EXISTS idx_ltv_rfm_segment ON customer_ltv_calculations (
    rfm_segment
);
CREATE INDEX IF NOT EXISTS idx_ltv_predicted ON customer_ltv_calculations (
    predicted_ltv
);

-- Revenue forecast indexes
-- DISABLED (single-tenant): CREATE INDEX IF NOT EXISTS idx_revenue_forecast_company ON revenue_forecasts (
-- DISABLED (single-tenant):     company_id
-- DISABLED (single-tenant): );
CREATE INDEX IF NOT EXISTS idx_revenue_forecast_date ON revenue_forecasts (
    forecast_date
);
-- DISABLED (single-tenant): CREATE INDEX IF NOT EXISTS idx_revenue_forecast_company_date ON revenue_forecasts (
-- DISABLED (single-tenant):     company_id, forecast_date
-- DISABLED (single-tenant): );

-- Revenue trend indexes
-- DISABLED (single-tenant): CREATE INDEX IF NOT EXISTS idx_revenue_trend_company ON revenue_trends (
-- DISABLED (single-tenant):     company_id
-- DISABLED (single-tenant): );
CREATE INDEX IF NOT EXISTS idx_revenue_trend_period ON revenue_trends (
    period_start, period_end
);

-- Technician performance indexes
CREATE INDEX IF NOT EXISTS idx_tech_performance_tech ON technician_performance_metrics (
    technician_id
);
-- DISABLED (single-tenant): CREATE INDEX IF NOT EXISTS idx_tech_performance_company ON technician_performance_metrics (
-- DISABLED (single-tenant):     company_id
-- DISABLED (single-tenant): );
CREATE INDEX IF NOT EXISTS idx_tech_performance_period ON technician_performance_metrics (
    period_start, period_end
);
CREATE INDEX IF NOT EXISTS idx_tech_performance_top ON technician_performance_metrics (
    is_top_performer, productivity_rank
);

-- Technician review indexes
CREATE INDEX IF NOT EXISTS idx_tech_review_tech ON technician_reviews (
    technician_id
);
CREATE INDEX IF NOT EXISTS idx_tech_review_customer ON technician_reviews (
    customer_id
);
CREATE INDEX IF NOT EXISTS idx_tech_review_rating ON technician_reviews (
    rating, created_at
);

-- Response time indexes
-- DISABLED (single-tenant): CREATE INDEX IF NOT EXISTS idx_response_time_company ON response_time_logs (
-- DISABLED (single-tenant):     company_id
-- DISABLED (single-tenant): );
CREATE INDEX IF NOT EXISTS idx_response_time_received ON response_time_logs (
    request_received_at
);
CREATE INDEX IF NOT EXISTS idx_response_time_sla ON response_time_logs (
    sla_met, sla_breach_seconds
);
CREATE INDEX IF NOT EXISTS idx_response_time_channel ON response_time_logs (
    channel, priority
);

-- Completion rate indexes
-- DISABLED (single-tenant): CREATE INDEX IF NOT EXISTS idx_completion_rate_company ON completion_rate_metrics (
-- DISABLED (single-tenant):     company_id
-- DISABLED (single-tenant): );
CREATE INDEX IF NOT EXISTS idx_completion_rate_period ON completion_rate_metrics (
    period_start, period_end
);
CREATE INDEX IF NOT EXISTS idx_completion_rate_tech ON completion_rate_metrics (
    technician_id
);

-- Communication indexes
CREATE INDEX IF NOT EXISTS idx_comm_thread_customer ON communication_threads (
    customer_id
);
CREATE INDEX IF NOT EXISTS idx_comm_thread_status ON communication_threads (
    status, assigned_to
);
CREATE INDEX IF NOT EXISTS idx_comm_message_thread ON communication_messages (
    thread_id
);
CREATE INDEX IF NOT EXISTS idx_comm_message_direction ON communication_messages (
    direction, created_at
);

-- Workflow indexes
-- DISABLED (single-tenant): CREATE INDEX IF NOT EXISTS idx_workflow_company ON automation_workflows (
-- DISABLED (single-tenant):     company_id
-- DISABLED (single-tenant): );
CREATE INDEX IF NOT EXISTS idx_workflow_active ON automation_workflows (
    is_active, workflow_type
);
CREATE INDEX IF NOT EXISTS idx_workflow_exec_workflow ON automation_workflow_executions (
    workflow_id
);
CREATE INDEX IF NOT EXISTS idx_workflow_exec_customer ON automation_workflow_executions (
    customer_id
);
CREATE INDEX IF NOT EXISTS idx_workflow_exec_status ON automation_workflow_executions (
    status, next_step_at
);

-- Campaign indexes
-- DISABLED (single-tenant): CREATE INDEX IF NOT EXISTS idx_campaign_company ON marketing_campaigns (
-- DISABLED (single-tenant):     company_id
-- DISABLED (single-tenant): );
-- DISABLED (table exists, column missing): CREATE INDEX IF NOT EXISTS idx_campaign_status ON marketing_campaigns (
--     status, scheduled_send_at
-- );
-- DISABLED (single-tenant): CREATE INDEX IF NOT EXISTS idx_segment_company ON customer_segments (
-- DISABLED (single-tenant):     company_id
-- DISABLED (single-tenant): );
-- DISABLED (single-tenant): -- DISABLED (single-tenant): CREATE INDEX IF NOT EXISTS idx_offer_company ON promotional_offers (company_id);
CREATE INDEX IF NOT EXISTS idx_offer_code ON promotional_offers (
    promo_code
) WHERE promo_code IS NOT null;
CREATE INDEX IF NOT EXISTS idx_offer_valid ON promotional_offers (
    valid_from, valid_until, is_active
);

-- GA4 indexes
-- DISABLED (single-tenant): -- DISABLED (single-tenant): CREATE INDEX IF NOT EXISTS idx_ga4_company ON ga4_events (company_id);
CREATE INDEX IF NOT EXISTS idx_ga4_event_name ON ga4_events (
    event_name, event_timestamp
);
CREATE INDEX IF NOT EXISTS idx_ga4_customer ON ga4_events (customer_id);
CREATE INDEX IF NOT EXISTS idx_ga4_unsent ON ga4_events (
    sent_to_ga4
) WHERE sent_to_ga4
= false;

-- =====================================================
-- RLS POLICIES
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE customer_acquisition_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_cohorts ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_churn_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_ltv_calculations ENABLE ROW LEVEL SECURITY;
ALTER TABLE revenue_forecasts ENABLE ROW LEVEL SECURITY;
ALTER TABLE revenue_trends ENABLE ROW LEVEL SECURITY;
ALTER TABLE technician_performance_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE technician_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE response_time_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE completion_rate_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE communication_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE communication_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE communication_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_workflow_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_workflow_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_step_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_segments ENABLE ROW LEVEL SECURITY;
ALTER TABLE promotional_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE offer_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ga4_events ENABLE ROW LEVEL SECURITY;

-- Employees can view analytics for their company
-- DISABLED (single-tenant): CREATE POLICY "Employees can view company analytics"
-- DISABLED (single-tenant): ON customer_acquisition_events FOR SELECT
-- DISABLED (single-tenant): USING (
-- DISABLED (single-tenant):     company_id IN (
-- DISABLED (single-tenant):         SELECT company_id
-- DISABLED (single-tenant):         FROM employees
-- DISABLED (single-tenant):         WHERE id = auth.uid() AND active = true
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant): );

-- Apply same policy to other analytics tables
-- DISABLED (single-tenant): CREATE POLICY "Employees can view company analytics" ON customer_cohorts FOR SELECT USING (
-- DISABLED (single-tenant):     company_id IN (
-- DISABLED (single-tenant):         SELECT company_id FROM employees
-- DISABLED (single-tenant):         WHERE id = auth.uid() AND active = true
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant): );
-- DISABLED (single-tenant): CREATE POLICY "Employees can view company analytics" ON customer_churn_predictions FOR SELECT USING (
-- DISABLED (single-tenant):     company_id IN (
-- DISABLED (single-tenant):         SELECT company_id FROM employees
-- DISABLED (single-tenant):         WHERE id = auth.uid() AND active = true
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant): );
-- DISABLED (single-tenant): CREATE POLICY "Employees can view company analytics" ON customer_ltv_calculations FOR SELECT USING (
-- DISABLED (single-tenant):     company_id IN (
-- DISABLED (single-tenant):         SELECT company_id FROM employees
-- DISABLED (single-tenant):         WHERE id = auth.uid() AND active = true
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant): );
-- DISABLED (single-tenant): CREATE POLICY "Employees can view company analytics" ON revenue_forecasts FOR SELECT USING (
-- DISABLED (single-tenant):     company_id IN (
-- DISABLED (single-tenant):         SELECT company_id FROM employees
-- DISABLED (single-tenant):         WHERE id = auth.uid() AND active = true
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant): );
-- DISABLED (single-tenant): CREATE POLICY "Employees can view company analytics" ON revenue_trends FOR SELECT USING (
-- DISABLED (single-tenant):     company_id IN (
-- DISABLED (single-tenant):         SELECT company_id FROM employees
-- DISABLED (single-tenant):         WHERE id = auth.uid() AND active = true
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant): );
-- DISABLED (single-tenant): CREATE POLICY "Employees can view company analytics" ON response_time_logs FOR SELECT USING (
-- DISABLED (single-tenant):     company_id IN (
-- DISABLED (single-tenant):         SELECT company_id FROM employees
-- DISABLED (single-tenant):         WHERE id = auth.uid() AND active = true
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant): );
-- DISABLED (single-tenant): CREATE POLICY "Employees can view company analytics" ON completion_rate_metrics FOR SELECT USING (
-- DISABLED (single-tenant):     company_id IN (
-- DISABLED (single-tenant):         SELECT company_id FROM employees
-- DISABLED (single-tenant):         WHERE id = auth.uid() AND active = true
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant): );
-- DISABLED (single-tenant): CREATE POLICY "Employees can view company analytics" ON ga4_events FOR SELECT USING (
-- DISABLED (single-tenant):     company_id IN (
-- DISABLED (single-tenant):         SELECT company_id FROM employees
-- DISABLED (single-tenant):         WHERE id = auth.uid() AND active = true
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant): );

-- Technicians can view own performance
-- DISABLED (single-tenant): CREATE POLICY "Technicians view own performance"
-- DISABLED (single-tenant): ON technician_performance_metrics FOR SELECT
-- DISABLED (single-tenant): USING (
-- DISABLED (single-tenant):     technician_id = auth.uid()
-- DISABLED (single-tenant):     OR EXISTS (
-- DISABLED (single-tenant):         SELECT 1 FROM employees
-- DISABLED (single-tenant):         WHERE
-- DISABLED (single-tenant):             employees.id = auth.uid()
-- DISABLED (single-tenant):             AND employees.company_id = technician_performance_metrics.company_id
-- DISABLED (single-tenant):             AND employees.status = 'active'
-- DISABLED (single-tenant):             AND employees.position IN ('admin', 'manager')
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant): );

-- Technicians can view own reviews
-- DISABLED (single-tenant): CREATE POLICY "Technicians view own reviews"
-- DISABLED (single-tenant): ON technician_reviews FOR SELECT
-- DISABLED (single-tenant): USING (
-- DISABLED (single-tenant):     technician_id = auth.uid()
-- DISABLED (single-tenant):     OR EXISTS (
-- DISABLED (single-tenant):         SELECT 1 FROM employees
-- DISABLED (single-tenant):         WHERE
-- DISABLED (single-tenant):             employees.id = auth.uid()
-- DISABLED (single-tenant):             AND employees.company_id = technician_reviews.company_id
-- DISABLED (single-tenant):             AND employees.status = 'active'
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant): );

-- Communication policies
-- DISABLED (single-tenant): CREATE POLICY "Employees view company communications"
-- DISABLED (single-tenant): ON communication_threads FOR SELECT
-- DISABLED (single-tenant): USING (
-- DISABLED (single-tenant):     company_id IN (
-- DISABLED (single-tenant):         SELECT company_id
-- DISABLED (single-tenant):         FROM employees
-- DISABLED (single-tenant):         WHERE id = auth.uid() AND active = true
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant): );

-- DISABLED (single-tenant): CREATE POLICY "Employees view company messages"
-- DISABLED (single-tenant): ON communication_messages FOR SELECT
-- DISABLED (single-tenant): USING (
-- DISABLED (single-tenant):     company_id IN (
-- DISABLED (single-tenant):         SELECT company_id
-- DISABLED (single-tenant):         FROM employees
-- DISABLED (single-tenant):         WHERE id = auth.uid() AND active = true
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant): );

-- Service role can manage all (for cron jobs and automations)
CREATE POLICY "Service role full access" ON customer_acquisition_events FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON customer_cohorts FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON customer_churn_predictions FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON customer_ltv_calculations FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON revenue_forecasts FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON revenue_trends FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON technician_performance_metrics FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON technician_reviews FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON response_time_logs FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON completion_rate_metrics FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON communication_threads FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON communication_messages FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON communication_templates FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON automation_workflows FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON automation_workflow_steps FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON automation_workflow_executions FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON automation_step_executions FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON marketing_campaigns FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON customer_segments FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON promotional_offers FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON offer_redemptions FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON ga4_events FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
