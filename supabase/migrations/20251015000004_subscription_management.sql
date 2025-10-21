/**
 * Subscription Management System
 * Allows customers to enroll in maintenance plans with recurring billing
 */

-- =====================================================
-- SUBSCRIPTION PLANS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS subscription_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
    billing_interval TEXT NOT NULL CHECK (
        billing_interval IN ('monthly', 'quarterly', 'annual')
    ),
    features JSONB DEFAULT '[]',
    is_active BOOLEAN DEFAULT true,
    max_subscribers INTEGER,
    stripe_price_id TEXT, -- Stripe Price ID for billing
    stripe_product_id TEXT, -- Stripe Product ID
    sort_order INTEGER DEFAULT 0,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_subscription_plans_active ON subscription_plans (is_active);
CREATE INDEX idx_subscription_plans_sort ON subscription_plans (sort_order);

-- =====================================================
-- CUSTOMER SUBSCRIPTIONS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS customer_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    plan_id UUID NOT NULL REFERENCES subscription_plans (id),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
        'pending', 'active', 'past_due', 'canceled', 'paused', 'expired'
    )),

    -- Billing info
    current_period_start TIMESTAMPTZ,
    current_period_end TIMESTAMPTZ,
    next_billing_date TIMESTAMPTZ,
    billing_cycle_anchor TIMESTAMPTZ,

    -- Payment info
    payment_method TEXT CHECK (payment_method IN ('card', 'ach', 'invoice')),
    stripe_subscription_id TEXT UNIQUE,
    stripe_customer_id TEXT,

    -- Pricing
    price DECIMAL(10, 2) NOT NULL,
    discount_percent DECIMAL(5, 2) DEFAULT 0 CHECK (
        discount_percent >= 0 AND discount_percent <= 100
    ),
    discount_amount DECIMAL(10, 2) DEFAULT 0 CHECK (discount_amount >= 0),

    -- Lifecycle
    enrolled_at TIMESTAMPTZ DEFAULT now(),
    activated_at TIMESTAMPTZ,
    canceled_at TIMESTAMPTZ,
    cancellation_reason TEXT,
    paused_at TIMESTAMPTZ,
    pause_reason TEXT,

    -- Auto-renewal
    auto_renew BOOLEAN DEFAULT true,
    cancel_at_period_end BOOLEAN DEFAULT false,

    -- Benefits tracking
    benefits_used JSONB DEFAULT '{}',

    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    -- Constraints
    CONSTRAINT valid_period CHECK (
        current_period_end IS null OR current_period_start < current_period_end
    )
);

CREATE INDEX idx_customer_subscriptions_customer ON customer_subscriptions (
    customer_id
);
CREATE INDEX idx_customer_subscriptions_plan ON customer_subscriptions (
    plan_id
);
CREATE INDEX idx_customer_subscriptions_status ON customer_subscriptions (
    status
);
CREATE INDEX idx_customer_subscriptions_next_billing ON customer_subscriptions (
    next_billing_date
);
CREATE INDEX idx_customer_subscriptions_stripe ON customer_subscriptions (
    stripe_subscription_id
);

-- =====================================================
-- SUBSCRIPTION INVOICES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS subscription_invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subscription_id UUID NOT NULL REFERENCES customer_subscriptions (
        id
    ) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,

    invoice_number TEXT UNIQUE,
    amount DECIMAL(10, 2) NOT NULL,
    tax_amount DECIMAL(10, 2) DEFAULT 0,
    total_amount DECIMAL(10, 2) NOT NULL,

    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
        'pending', 'paid', 'failed', 'voided', 'refunded'
    )),

    billing_period_start TIMESTAMPTZ NOT NULL,
    billing_period_end TIMESTAMPTZ NOT NULL,

    due_date TIMESTAMPTZ,
    paid_at TIMESTAMPTZ,

    stripe_invoice_id TEXT,
    payment_intent_id TEXT,

    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_subscription_invoices_subscription ON subscription_invoices (
    subscription_id
);
CREATE INDEX idx_subscription_invoices_customer ON subscription_invoices (
    customer_id
);
CREATE INDEX idx_subscription_invoices_status ON subscription_invoices (status);
CREATE INDEX idx_subscription_invoices_due ON subscription_invoices (due_date);

-- =====================================================
-- SUBSCRIPTION EVENTS TABLE (Audit Trail)
-- =====================================================
CREATE TABLE IF NOT EXISTS subscription_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subscription_id UUID NOT NULL REFERENCES customer_subscriptions (
        id
    ) ON DELETE CASCADE,
    event_type TEXT NOT NULL CHECK (event_type IN (
        'enrolled',
        'activated',
        'renewed',
        'payment_succeeded',
        'payment_failed',
        'paused',
        'resumed',
        'canceled',
        'expired',
        'plan_changed',
        'price_changed'
    )),
    event_data JSONB DEFAULT '{}',
    triggered_by UUID REFERENCES employees (id),
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_subscription_events_subscription ON subscription_events (
    subscription_id
);
CREATE INDEX idx_subscription_events_type ON subscription_events (event_type);
CREATE INDEX idx_subscription_events_created ON subscription_events (
    created_at
);

-- =====================================================
-- AUTO-UPDATE TRIGGERS
-- =====================================================
CREATE OR REPLACE FUNCTION update_subscription_plans_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_subscription_plans_updated_at
BEFORE UPDATE ON subscription_plans
FOR EACH ROW
EXECUTE FUNCTION update_subscription_plans_updated_at();

CREATE OR REPLACE FUNCTION update_customer_subscriptions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_customer_subscriptions_updated_at
BEFORE UPDATE ON customer_subscriptions
FOR EACH ROW
EXECUTE FUNCTION update_customer_subscriptions_updated_at();

CREATE OR REPLACE FUNCTION update_subscription_invoices_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_subscription_invoices_updated_at
BEFORE UPDATE ON subscription_invoices
FOR EACH ROW
EXECUTE FUNCTION update_subscription_invoices_updated_at();

-- =====================================================
-- LOG SUBSCRIPTION EVENTS TRIGGER
-- =====================================================
CREATE OR REPLACE FUNCTION log_subscription_event()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO subscription_events (subscription_id, event_type, event_data)
    VALUES (NEW.id, 'enrolled', jsonb_build_object('plan_id', NEW.plan_id, 'price', NEW.price));
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.status != NEW.status THEN
      INSERT INTO subscription_events (subscription_id, event_type, event_data)
      VALUES (NEW.id, NEW.status, jsonb_build_object('old_status', OLD.status, 'new_status', NEW.status));
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_log_subscription_event
AFTER INSERT OR UPDATE ON customer_subscriptions
FOR EACH ROW
EXECUTE FUNCTION log_subscription_event();

-- =====================================================
-- DATABASE FUNCTIONS
-- =====================================================

-- Function: Enroll customer in subscription plan
CREATE OR REPLACE FUNCTION enroll_in_subscription(
    p_customer_id UUID,
    p_plan_id UUID,
    p_payment_method TEXT,
    p_discount_percent DECIMAL DEFAULT 0,
    p_discount_amount DECIMAL DEFAULT 0
) RETURNS UUID AS $$
DECLARE
  v_subscription_id UUID;
  v_plan_price DECIMAL;
  v_billing_interval TEXT;
  v_next_billing_date TIMESTAMPTZ;
BEGIN
  -- Get plan details
  SELECT price, billing_interval INTO v_plan_price, v_billing_interval
  FROM subscription_plans
  WHERE id = p_plan_id AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Plan not found or inactive';
  END IF;

  -- Check if customer already has active subscription to this plan
  IF EXISTS (
    SELECT 1 FROM customer_subscriptions
    WHERE customer_id = p_customer_id
      AND plan_id = p_plan_id
      AND status IN ('active', 'pending')
  ) THEN
    RAISE EXCEPTION 'Customer already has an active subscription to this plan';
  END IF;

  -- Calculate next billing date based on interval
  CASE v_billing_interval
    WHEN 'monthly' THEN
      v_next_billing_date := NOW() + INTERVAL '1 month';
    WHEN 'quarterly' THEN
      v_next_billing_date := NOW() + INTERVAL '3 months';
    WHEN 'annual' THEN
      v_next_billing_date := NOW() + INTERVAL '1 year';
  END CASE;

  -- Create subscription
  INSERT INTO customer_subscriptions (
    customer_id,
    plan_id,
    status,
    price,
    discount_percent,
    discount_amount,
    payment_method,
    current_period_start,
    current_period_end,
    next_billing_date,
    billing_cycle_anchor
  ) VALUES (
    p_customer_id,
    p_plan_id,
    'pending',
    v_plan_price,
    p_discount_percent,
    p_discount_amount,
    p_payment_method,
    NOW(),
    v_next_billing_date,
    v_next_billing_date,
    NOW()
  )
  RETURNING id INTO v_subscription_id;

  RETURN v_subscription_id;
END;
$$ LANGUAGE plpgsql;

-- Function: Activate subscription
CREATE OR REPLACE FUNCTION activate_subscription(
    p_subscription_id UUID,
    p_stripe_subscription_id TEXT DEFAULT null,
    p_stripe_customer_id TEXT DEFAULT null
) RETURNS BOOLEAN AS $$
BEGIN
  UPDATE customer_subscriptions
  SET
    status = 'active',
    activated_at = NOW(),
    stripe_subscription_id = COALESCE(p_stripe_subscription_id, stripe_subscription_id),
    stripe_customer_id = COALESCE(p_stripe_customer_id, stripe_customer_id)
  WHERE id = p_subscription_id
    AND status = 'pending';

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  RETURN true;
END;
$$ LANGUAGE plpgsql;

-- Function: Cancel subscription
CREATE OR REPLACE FUNCTION cancel_subscription(
    p_subscription_id UUID,
    p_cancellation_reason TEXT DEFAULT null,
    p_cancel_immediately BOOLEAN DEFAULT false
) RETURNS BOOLEAN AS $$
BEGIN
  IF p_cancel_immediately THEN
    UPDATE customer_subscriptions
    SET
      status = 'canceled',
      canceled_at = NOW(),
      cancellation_reason = p_cancellation_reason,
      auto_renew = false
    WHERE id = p_subscription_id
      AND status IN ('active', 'past_due');
  ELSE
    UPDATE customer_subscriptions
    SET
      cancel_at_period_end = true,
      auto_renew = false,
      cancellation_reason = p_cancellation_reason
    WHERE id = p_subscription_id
      AND status IN ('active', 'past_due');
  END IF;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  RETURN true;
END;
$$ LANGUAGE plpgsql;

-- Function: Pause subscription
CREATE OR REPLACE FUNCTION pause_subscription(
    p_subscription_id UUID,
    p_pause_reason TEXT DEFAULT null
) RETURNS BOOLEAN AS $$
BEGIN
  UPDATE customer_subscriptions
  SET
    status = 'paused',
    paused_at = NOW(),
    pause_reason = p_pause_reason
  WHERE id = p_subscription_id
    AND status = 'active';

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  RETURN true;
END;
$$ LANGUAGE plpgsql;

-- Function: Resume subscription
CREATE OR REPLACE FUNCTION resume_subscription(
    p_subscription_id UUID
) RETURNS BOOLEAN AS $$
BEGIN
  UPDATE customer_subscriptions
  SET
    status = 'active',
    paused_at = NULL,
    pause_reason = NULL
  WHERE id = p_subscription_id
    AND status = 'paused';

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  RETURN true;
END;
$$ LANGUAGE plpgsql;

-- Function: Record subscription payment
CREATE OR REPLACE FUNCTION record_subscription_payment(
    p_subscription_id UUID,
    p_amount DECIMAL,
    p_stripe_invoice_id TEXT DEFAULT null,
    p_payment_intent_id TEXT DEFAULT null
) RETURNS UUID AS $$
DECLARE
  v_invoice_id UUID;
  v_customer_id UUID;
  v_period_start TIMESTAMPTZ;
  v_period_end TIMESTAMPTZ;
  v_billing_interval TEXT;
  v_next_billing_date TIMESTAMPTZ;
BEGIN
  -- Get subscription details
  SELECT cs.customer_id, cs.current_period_start, cs.current_period_end, sp.billing_interval
  INTO v_customer_id, v_period_start, v_period_end, v_billing_interval
  FROM customer_subscriptions cs
  JOIN subscription_plans sp ON cs.plan_id = sp.id
  WHERE cs.id = p_subscription_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Subscription not found';
  END IF;

  -- Generate invoice number
  INSERT INTO subscription_invoices (
    subscription_id,
    customer_id,
    invoice_number,
    amount,
    total_amount,
    status,
    billing_period_start,
    billing_period_end,
    paid_at,
    stripe_invoice_id,
    payment_intent_id
  ) VALUES (
    p_subscription_id,
    v_customer_id,
    'SUB-' || EXTRACT(YEAR FROM NOW()) || '-' || LPAD(NEXTVAL('invoice_number_seq')::TEXT, 6, '0'),
    p_amount,
    p_amount,
    'paid',
    v_period_start,
    v_period_end,
    NOW(),
    p_stripe_invoice_id,
    p_payment_intent_id
  )
  RETURNING id INTO v_invoice_id;

  -- Update subscription period
  CASE v_billing_interval
    WHEN 'monthly' THEN
      v_next_billing_date := v_period_end + INTERVAL '1 month';
    WHEN 'quarterly' THEN
      v_next_billing_date := v_period_end + INTERVAL '3 months';
    WHEN 'annual' THEN
      v_next_billing_date := v_period_end + INTERVAL '1 year';
  END CASE;

  UPDATE customer_subscriptions
  SET
    current_period_start = v_period_end,
    current_period_end = v_next_billing_date,
    next_billing_date = v_next_billing_date
  WHERE id = p_subscription_id;

  RETURN v_invoice_id;
END;
$$ LANGUAGE plpgsql;

-- Create invoice number sequence
CREATE SEQUENCE IF NOT EXISTS invoice_number_seq START 1000;

-- =====================================================
-- ROW LEVEL SECURITY POLICIES
-- =====================================================

-- Enable RLS
ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_events ENABLE ROW LEVEL SECURITY;

-- Subscription Plans: Public read for active plans, employees manage
CREATE POLICY "Anyone can view active plans"
ON subscription_plans FOR SELECT
USING (is_active = true);

CREATE POLICY "Service role can manage plans"
ON subscription_plans FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role')
WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

-- Customer Subscriptions: Customers view their own, employees view all
CREATE POLICY "Customers can view their own subscriptions"
ON customer_subscriptions FOR SELECT
USING (
    customer_id IN (
        SELECT id FROM customers
        WHERE id = auth.uid()
    )
);

CREATE POLICY "Service role can manage all subscriptions"
ON customer_subscriptions FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role')
WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

-- Subscription Invoices: Customers view their own, employees view all
CREATE POLICY "Customers can view their own invoices"
ON subscription_invoices FOR SELECT
USING (
    customer_id IN (
        SELECT id FROM customers
        WHERE id = auth.uid()
    )
);

CREATE POLICY "Service role can manage all invoices"
ON subscription_invoices FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role')
WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

-- Subscription Events: Service role only
CREATE POLICY "Service role can manage events"
ON subscription_events FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role')
WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

-- =====================================================
-- VIEWS
-- =====================================================

-- View: Subscription details with plan info
CREATE OR REPLACE VIEW customer_subscriptions_detail AS
SELECT
    cs.*,
    sp.name AS plan_name,
    sp.description AS plan_description,
    sp.billing_interval,
    sp.features AS plan_features,
    c.email AS customer_email,
    c.phone AS customer_phone,
    c.first_name || ' ' || c.last_name AS customer_name,
    (cs.price - cs.discount_amount)
    * (1 - cs.discount_percent / 100) AS effective_price
FROM customer_subscriptions AS cs
INNER JOIN subscription_plans AS sp ON cs.plan_id = sp.id
INNER JOIN customers AS c ON cs.customer_id = c.id;

-- =====================================================
-- SEED DATA: Default Plans
-- =====================================================
INSERT INTO subscription_plans (
    name, description, price, billing_interval, features, sort_order
)
VALUES
(
    'Basic Maintenance Plan',
    'Essential maintenance for your HVAC system',
    79.99,
    'annual',
    '["Annual tune-up", "Priority scheduling", "10% off repairs", "System inspection"]'::JSONB,
    1
),
(
    'Premium Maintenance Plan',
    'Comprehensive coverage with enhanced benefits',
    149.99,
    'annual',
    '["2 annual tune-ups", "Priority scheduling", "15% off repairs", "System inspection", "Free filter replacements", "24/7 emergency line"]'::JSONB,
    2
),
(
    'Monthly Protection Plan',
    'Pay monthly for ongoing protection',
    12.99,
    'monthly',
    '["Annual tune-up", "Priority scheduling", "10% off repairs", "Flexible cancellation"]'::JSONB,
    3
)
ON CONFLICT DO NOTHING;

COMMENT ON TABLE subscription_plans IS 'Available subscription plans for customers';
COMMENT ON TABLE customer_subscriptions IS 'Active customer subscriptions with billing details';
COMMENT ON TABLE subscription_invoices IS 'Billing invoices for subscription payments';
COMMENT ON TABLE subscription_events IS 'Audit trail of subscription lifecycle events';
