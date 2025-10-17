-- =====================================================
-- 2SEASONS HVAC - PAYMENT RETRY & DUNNING ENHANCEMENT
-- Version: 1.1.0
-- Description: Enhanced payment retry tracking and dunning
--              email logging for intelligent retry system
-- =====================================================

-- =====================================================
-- PAYMENT RETRIES TABLE
-- Enhanced tracking for payment retry attempts
-- =====================================================
CREATE TABLE IF NOT EXISTS payment_retries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_transaction_id UUID NOT NULL REFERENCES payment_transactions(id) ON DELETE CASCADE,
    invoice_id UUID REFERENCES invoices(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,

    -- Retry tracking
    attempt_number INTEGER NOT NULL DEFAULT 1 CHECK (attempt_number > 0),
    max_attempts INTEGER NOT NULL DEFAULT 3 CHECK (max_attempts > 0),
    next_retry_at TIMESTAMPTZ,
    last_attempt_at TIMESTAMPTZ,

    -- Failure details
    failure_reason TEXT,
    failure_code VARCHAR(50),
    stripe_error_type VARCHAR(100),
    stripe_error_decline_code VARCHAR(50),

    -- Status
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'retrying', 'succeeded', 'failed', 'abandoned')),
    abandoned_reason TEXT,
    succeeded_at TIMESTAMPTZ,

    -- Notifications
    customer_notified BOOLEAN DEFAULT FALSE,
    last_notification_at TIMESTAMPTZ,
    notification_count INTEGER DEFAULT 0,

    -- Retry strategy
    retry_strategy VARCHAR(30) DEFAULT 'exponential_backoff'
        CHECK (retry_strategy IN ('immediate', 'linear', 'exponential_backoff')),

    -- Metadata
    metadata JSONB DEFAULT '{}',
    notes TEXT,

    -- Audit fields
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    created_by UUID REFERENCES employees(id),
    updated_by UUID REFERENCES employees(id)
);

-- Indexes for payment_retries
CREATE INDEX idx_payment_retries_next_retry ON payment_retries(next_retry_at)
    WHERE status IN ('pending', 'retrying');
CREATE INDEX idx_payment_retries_payment_transaction ON payment_retries(payment_transaction_id);
CREATE INDEX idx_payment_retries_customer ON payment_retries(customer_id);
CREATE INDEX idx_payment_retries_status ON payment_retries(status);
CREATE INDEX idx_payment_retries_invoice ON payment_retries(invoice_id);

-- =====================================================
-- DUNNING EMAILS TABLE
-- Track dunning email notifications sent to customers
-- =====================================================
CREATE TABLE IF NOT EXISTS dunning_emails (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL,
    payment_retry_id UUID REFERENCES payment_retries(id) ON DELETE SET NULL,
    dunning_history_id UUID REFERENCES dunning_history(id) ON DELETE SET NULL,

    -- Email details
    sequence_step INTEGER NOT NULL CHECK (sequence_step > 0),
    email_type VARCHAR(50) NOT NULL CHECK (email_type IN (
        'payment_failed',
        'first_retry_notice',
        'second_retry_notice',
        'final_notice',
        'payment_abandoned',
        'payment_recovered'
    )),

    -- Email delivery
    to_email TEXT NOT NULL,
    subject TEXT NOT NULL,
    sent_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,

    -- Engagement tracking
    opened_at TIMESTAMPTZ,
    clicked_at TIMESTAMPTZ,
    bounced BOOLEAN DEFAULT FALSE,
    bounce_reason TEXT,

    -- Provider details
    email_provider VARCHAR(50) DEFAULT 'resend',
    provider_message_id TEXT,

    -- Metadata
    metadata JSONB DEFAULT '{}',

    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Indexes for dunning_emails
CREATE INDEX idx_dunning_emails_customer ON dunning_emails(customer_id);
CREATE INDEX idx_dunning_emails_payment_retry ON dunning_emails(payment_retry_id);
CREATE INDEX idx_dunning_emails_dunning_history ON dunning_emails(dunning_history_id);
CREATE INDEX idx_dunning_emails_sent_at ON dunning_emails(sent_at);
CREATE INDEX idx_dunning_emails_email_type ON dunning_emails(email_type);

-- =====================================================
-- SUBSCRIPTIONS TABLE
-- Maintenance plan subscriptions
-- =====================================================
CREATE TABLE IF NOT EXISTS subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,

    -- Stripe integration
    stripe_subscription_id TEXT UNIQUE,
    stripe_price_id TEXT,
    stripe_product_id TEXT,

    -- Plan details
    plan_id VARCHAR(50) NOT NULL, -- 'basic-maintenance', 'premium-maintenance'
    plan_name TEXT NOT NULL,
    plan_description TEXT,

    -- Pricing
    amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
    currency VARCHAR(3) DEFAULT 'USD' NOT NULL,
    interval VARCHAR(20) NOT NULL CHECK (interval IN ('month', 'year')),
    interval_count INTEGER DEFAULT 1 CHECK (interval_count > 0),

    -- Status
    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'canceled', 'past_due', 'unpaid', 'incomplete', 'trialing')),

    -- Billing periods
    current_period_start TIMESTAMPTZ NOT NULL,
    current_period_end TIMESTAMPTZ NOT NULL,

    -- Cancellation
    cancel_at_period_end BOOLEAN DEFAULT FALSE,
    canceled_at TIMESTAMPTZ,
    cancellation_reason TEXT,
    cancellation_feedback TEXT,

    -- Trial
    trial_start TIMESTAMPTZ,
    trial_end TIMESTAMPTZ,

    -- Collection method
    collection_method VARCHAR(20) DEFAULT 'charge_automatically'
        CHECK (collection_method IN ('charge_automatically', 'send_invoice')),

    -- Payment tracking
    latest_invoice_id UUID REFERENCES invoices(id),
    payment_method_id UUID REFERENCES payment_methods(id),

    -- Features/benefits (JSONB for flexibility)
    features JSONB DEFAULT '[]',
    benefits JSONB DEFAULT '{}',

    -- Metadata
    metadata JSONB DEFAULT '{}',
    notes TEXT,

    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    created_by UUID REFERENCES employees(id),
    updated_by UUID REFERENCES employees(id),

    -- Ensure valid periods
    CONSTRAINT valid_period CHECK (current_period_end > current_period_start),
    CONSTRAINT valid_trial CHECK (trial_end IS NULL OR trial_end > trial_start)
);

-- Indexes for subscriptions
CREATE INDEX idx_subscriptions_customer ON subscriptions(customer_id);
CREATE INDEX idx_subscriptions_stripe_subscription ON subscriptions(stripe_subscription_id);
CREATE INDEX idx_subscriptions_status ON subscriptions(status);
CREATE INDEX idx_subscriptions_plan ON subscriptions(plan_id);
CREATE INDEX idx_subscriptions_active ON subscriptions(customer_id, status)
    WHERE status = 'active';
CREATE INDEX idx_subscriptions_period_end ON subscriptions(current_period_end)
    WHERE status = 'active';

-- =====================================================
-- HELPER FUNCTIONS
-- =====================================================

-- Function: Schedule next payment retry
CREATE OR REPLACE FUNCTION schedule_next_payment_retry(
    retry_id UUID,
    retry_strategy TEXT DEFAULT 'exponential_backoff'
) RETURNS TIMESTAMPTZ AS $$
DECLARE
    retry_record RECORD;
    next_retry TIMESTAMPTZ;
    hours_to_add INTEGER;
BEGIN
    SELECT * INTO retry_record FROM payment_retries WHERE id = retry_id;

    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    -- Calculate next retry time based on strategy and attempt number
    hours_to_add := CASE retry_strategy
        WHEN 'immediate' THEN 1
        WHEN 'linear' THEN retry_record.attempt_number * 24
        WHEN 'exponential_backoff' THEN
            CASE retry_record.attempt_number
                WHEN 1 THEN 24   -- 1 day
                WHEN 2 THEN 72   -- 3 days
                WHEN 3 THEN 168  -- 7 days
                ELSE 168
            END
        ELSE 24
    END;

    next_retry := NOW() + (hours_to_add || ' hours')::INTERVAL;

    RETURN next_retry;
END;
$$ LANGUAGE plpgsql;

-- Function: Get customer subscription benefits
CREATE OR REPLACE FUNCTION get_customer_subscription_benefits(customer_uuid UUID)
RETURNS TABLE (
    has_active_subscription BOOLEAN,
    plan_id VARCHAR(50),
    plan_name TEXT,
    discount_rate DECIMAL(5,2),
    priority_scheduling BOOLEAN,
    emergency_service BOOLEAN,
    free_tune_ups INTEGER,
    benefits JSONB
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        TRUE as has_active_subscription,
        s.plan_id,
        s.plan_name,
        COALESCE((s.benefits->>'discount_rate')::DECIMAL, 0) as discount_rate,
        COALESCE((s.benefits->>'priority_scheduling')::BOOLEAN, FALSE) as priority_scheduling,
        COALESCE((s.benefits->>'emergency_service')::BOOLEAN, FALSE) as emergency_service,
        COALESCE((s.benefits->>'free_tune_ups')::INTEGER, 0) as free_tune_ups,
        s.benefits
    FROM subscriptions s
    WHERE s.customer_id = customer_uuid
        AND s.status = 'active'
    ORDER BY s.created_at DESC
    LIMIT 1;

    -- If no active subscription found, return defaults
    IF NOT FOUND THEN
        RETURN QUERY
        SELECT
            FALSE as has_active_subscription,
            NULL::VARCHAR(50) as plan_id,
            NULL::TEXT as plan_name,
            0::DECIMAL as discount_rate,
            FALSE as priority_scheduling,
            FALSE as emergency_service,
            0 as free_tune_ups,
            '{}'::JSONB as benefits;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Function: Get dunning statistics for customer
CREATE OR REPLACE FUNCTION get_customer_dunning_stats(customer_uuid UUID)
RETURNS TABLE (
    total_failed_payments INTEGER,
    total_recovered_payments INTEGER,
    total_abandoned_payments INTEGER,
    recovery_rate DECIMAL(5,2),
    avg_recovery_time_hours DECIMAL(10,2),
    last_failed_payment TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        COUNT(*)::INTEGER as total_failed_payments,
        COUNT(CASE WHEN pr.status = 'succeeded' THEN 1 END)::INTEGER as total_recovered_payments,
        COUNT(CASE WHEN pr.status = 'abandoned' THEN 1 END)::INTEGER as total_abandoned_payments,
        CASE
            WHEN COUNT(*) > 0 THEN
                ROUND((COUNT(CASE WHEN pr.status = 'succeeded' THEN 1 END)::DECIMAL / COUNT(*)::DECIMAL) * 100, 2)
            ELSE 0
        END as recovery_rate,
        ROUND(AVG(EXTRACT(EPOCH FROM (pr.succeeded_at - pr.created_at)) / 3600), 2) as avg_recovery_time_hours,
        MAX(pr.created_at) as last_failed_payment
    FROM payment_retries pr
    WHERE pr.customer_id = customer_uuid;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- TRIGGERS
-- =====================================================

-- Trigger: Update payment_retries timestamp
CREATE OR REPLACE FUNCTION update_payment_retries_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_payment_retries_timestamp
    BEFORE UPDATE ON payment_retries
    FOR EACH ROW
    EXECUTE FUNCTION update_payment_retries_timestamp();

-- Trigger: Update subscriptions timestamp
CREATE OR REPLACE FUNCTION update_subscriptions_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_subscriptions_timestamp
    BEFORE UPDATE ON subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION update_subscriptions_timestamp();

-- Trigger: Auto-schedule next retry on payment_retries insert
CREATE OR REPLACE FUNCTION auto_schedule_payment_retry()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.next_retry_at IS NULL AND NEW.status = 'pending' THEN
        NEW.next_retry_at := schedule_next_payment_retry(NEW.id, NEW.retry_strategy);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_auto_schedule_payment_retry
    BEFORE INSERT ON payment_retries
    FOR EACH ROW
    EXECUTE FUNCTION auto_schedule_payment_retry();

-- =====================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================

-- Enable RLS
ALTER TABLE payment_retries ENABLE ROW LEVEL SECURITY;
ALTER TABLE dunning_emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- Payment Retries Policies
CREATE POLICY "Employees can view all payment retries"
    ON payment_retries FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM employees
            WHERE employees.user_id = auth.uid()
        )
    );

CREATE POLICY "Employees can manage payment retries"
    ON payment_retries FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM employees
            WHERE employees.user_id = auth.uid()
            AND employees.role IN ('admin', 'office_manager', 'dispatcher')
        )
    );

-- Dunning Emails Policies
CREATE POLICY "Employees can view dunning emails"
    ON dunning_emails FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM employees
            WHERE employees.user_id = auth.uid()
        )
    );

CREATE POLICY "Employees can manage dunning emails"
    ON dunning_emails FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM employees
            WHERE employees.user_id = auth.uid()
            AND employees.role IN ('admin', 'office_manager', 'dispatcher')
        )
    );

-- Subscriptions Policies
CREATE POLICY "Employees can view all subscriptions"
    ON subscriptions FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM employees
            WHERE employees.user_id = auth.uid()
        )
    );

CREATE POLICY "Customers can view their subscriptions"
    ON subscriptions FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM customers
            WHERE customers.id = subscriptions.customer_id
            AND customers.user_id = auth.uid()
        )
    );

CREATE POLICY "Employees can manage subscriptions"
    ON subscriptions FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM employees
            WHERE employees.user_id = auth.uid()
            AND employees.role IN ('admin', 'office_manager', 'dispatcher')
        )
    );

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON TABLE payment_retries IS 'Enhanced payment retry tracking with intelligent scheduling';
COMMENT ON TABLE dunning_emails IS 'Logs all dunning notification emails sent to customers';
COMMENT ON TABLE subscriptions IS 'Maintenance plan subscriptions with recurring billing';

COMMENT ON FUNCTION schedule_next_payment_retry IS 'Calculates next retry time based on strategy';
COMMENT ON FUNCTION get_customer_subscription_benefits IS 'Returns active subscription benefits for customer';
COMMENT ON FUNCTION get_customer_dunning_stats IS 'Returns comprehensive dunning statistics';
