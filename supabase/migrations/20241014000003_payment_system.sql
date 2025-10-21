-- =====================================================
-- 2SEASONS HVAC - PAYMENT SYSTEM MIGRATION
-- Version: 1.0.0
-- Description: Complete payment processing system with
--              Stripe integration, recurring billing,
--              payment plans, refunds, and dunning
-- =====================================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- PAYMENT METHODS TABLE
-- Stores customer payment methods (cards, ACH, etc.)
-- =====================================================
CREATE TABLE IF NOT EXISTS payment_methods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,

    -- Stripe Integration
    stripe_payment_method_id TEXT UNIQUE,
    stripe_customer_id TEXT NOT NULL,

    -- Payment Method Details
    type TEXT NOT NULL CHECK (
        type IN ('card', 'ach_debit', 'us_bank_account', 'sepa_debit')
    ),
    status TEXT NOT NULL DEFAULT 'active' CHECK (
        status IN (
            'active', 'expired', 'failed', 'pending_verification', 'disabled'
        )
    ),

    -- Card Details (for display)
    card_brand TEXT, -- visa, mastercard, amex, discover, etc.
    card_last4 TEXT,
    card_exp_month INTEGER,
    card_exp_year INTEGER,
    card_funding TEXT, -- credit, debit, prepaid, unknown

    -- Bank Account Details (for display)
    bank_name TEXT,
    bank_last4 TEXT,
    bank_account_type TEXT, -- checking, savings
    bank_routing_number_last4 TEXT,

    -- Security & Verification
    fingerprint TEXT, -- Stripe fingerprint for duplicate detection
    is_verified BOOLEAN DEFAULT false,
    verified_at TIMESTAMPTZ,
    verification_method TEXT, -- instant, micro_deposits, etc.

    -- 3D Secure Support
    three_d_secure_usage TEXT, -- supported, required, not_supported

    -- Billing Details
    billing_name TEXT NOT NULL,
    billing_email TEXT NOT NULL,
    billing_phone TEXT,
    billing_address_line1 TEXT,
    billing_address_line2 TEXT,
    billing_city TEXT,
    billing_state TEXT,
    billing_postal_code TEXT,
    billing_country TEXT DEFAULT 'US',

    -- Preferences
    is_default BOOLEAN DEFAULT false,
    allow_recurring BOOLEAN DEFAULT true,

    -- Metadata
    metadata JSONB DEFAULT '{}',
    notes TEXT,

    -- Audit Fields
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    created_by UUID REFERENCES employees (id),
    updated_by UUID REFERENCES employees (id),

    -- Constraints
    CONSTRAINT valid_card_details CHECK (
        (type = 'card' AND card_brand IS NOT null AND card_last4 IS NOT null)
        OR (type IN ('ach_debit', 'us_bank_account') AND bank_last4 IS NOT null)
        OR type = 'sepa_debit'
    )
);

-- Indexes for payment_methods
CREATE INDEX idx_payment_methods_customer_id ON payment_methods (customer_id);
CREATE INDEX idx_payment_methods_stripe_payment_method_id ON payment_methods (
    stripe_payment_method_id
);
CREATE INDEX idx_payment_methods_stripe_customer_id ON payment_methods (
    stripe_customer_id
);
CREATE INDEX idx_payment_methods_status ON payment_methods (status);
CREATE INDEX idx_payment_methods_is_default ON payment_methods (
    customer_id, is_default
) WHERE is_default
= true;

-- =====================================================
-- RECURRING BILLING SCHEDULES TABLE
-- Manages recurring payment subscriptions
-- =====================================================
CREATE TABLE IF NOT EXISTS recurring_billing_schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    payment_method_id UUID REFERENCES payment_methods (id) ON DELETE SET NULL,

    -- Stripe Integration
    stripe_subscription_id TEXT UNIQUE,
    stripe_price_id TEXT,

    -- Schedule Details
    name TEXT NOT NULL,
    description TEXT,
    frequency TEXT NOT NULL CHECK (
        frequency IN (
            'weekly',
            'biweekly',
            'monthly',
            'quarterly',
            'semi_annual',
            'annual'
        )
    ),
    amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
    currency TEXT DEFAULT 'USD' NOT NULL,

    -- Schedule Timing
    start_date DATE NOT NULL,
    end_date DATE,
    next_billing_date DATE,
    last_billing_date DATE,
    billing_day_of_month INTEGER CHECK (billing_day_of_month BETWEEN 1 AND 31),
    -- 0 = Sunday
    billing_day_of_week INTEGER CHECK (billing_day_of_week BETWEEN 0 AND 6),

    -- Status & Control
    status TEXT NOT NULL DEFAULT 'active' CHECK (
        status IN (
            'active',
            'paused',
            'cancelled',
            'completed',
            'past_due',
            'suspended'
        )
    ),
    cancel_at_period_end BOOLEAN DEFAULT false,
    cancelled_at TIMESTAMPTZ,
    cancellation_reason TEXT,

    -- Retry Logic
    retry_attempts INTEGER DEFAULT 0,
    max_retry_attempts INTEGER DEFAULT 3,
    last_retry_at TIMESTAMPTZ,

    -- Billing Statistics
    total_billing_cycles INTEGER DEFAULT 0,
    successful_payments INTEGER DEFAULT 0,
    failed_payments INTEGER DEFAULT 0,
    total_amount_collected DECIMAL(10, 2) DEFAULT 0,

    -- Proration Settings
    prorate_on_change BOOLEAN DEFAULT true,

    -- Notifications
    send_reminder_days_before INTEGER DEFAULT 3,
    send_receipt_email BOOLEAN DEFAULT true,
    reminder_sent_at TIMESTAMPTZ,

    -- Trial Period
    trial_start_date DATE,
    trial_end_date DATE,
    is_trial_active BOOLEAN DEFAULT false,

    -- Metadata
    metadata JSONB DEFAULT '{}',
    notes TEXT,

    -- Audit Fields
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    created_by UUID REFERENCES employees (id),
    updated_by UUID REFERENCES employees (id)
);

-- Indexes for recurring_billing_schedules
CREATE INDEX idx_recurring_billing_customer_id ON recurring_billing_schedules (
    customer_id
);
CREATE INDEX idx_recurring_billing_payment_method_id ON recurring_billing_schedules (
    payment_method_id
);
CREATE INDEX idx_recurring_billing_stripe_subscription_id ON recurring_billing_schedules (
    stripe_subscription_id
);
CREATE INDEX idx_recurring_billing_status ON recurring_billing_schedules (
    status
);
CREATE INDEX idx_recurring_billing_next_billing_date ON recurring_billing_schedules (
    next_billing_date
) WHERE status
= 'active';
CREATE INDEX idx_recurring_billing_active_schedules ON recurring_billing_schedules (
    customer_id, status
) WHERE status
= 'active';

-- =====================================================
-- PAYMENT PLANS TABLE
-- Installment plans for large invoices
-- =====================================================
CREATE TABLE IF NOT EXISTS payment_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    invoice_id UUID REFERENCES invoices (id) ON DELETE CASCADE,
    payment_method_id UUID REFERENCES payment_methods (id) ON DELETE SET NULL,

    -- Plan Details
    name TEXT NOT NULL,
    description TEXT,
    total_amount DECIMAL(10, 2) NOT NULL CHECK (total_amount > 0),
    down_payment DECIMAL(10, 2) DEFAULT 0 CHECK (down_payment >= 0),
    installment_amount DECIMAL(10, 2) NOT NULL CHECK (installment_amount > 0),
    number_of_installments INTEGER NOT NULL CHECK (number_of_installments > 0),
    frequency TEXT NOT NULL DEFAULT 'monthly' CHECK (
        frequency IN ('weekly', 'biweekly', 'monthly')
    ),

    -- Financial Calculations
    interest_rate DECIMAL(5, 2) DEFAULT 0 CHECK (interest_rate >= 0),
    total_interest DECIMAL(10, 2) DEFAULT 0,
    total_with_interest DECIMAL(10, 2) NOT NULL,

    -- Payment Tracking
    amount_paid DECIMAL(10, 2) DEFAULT 0,
    remaining_balance DECIMAL(10, 2) NOT NULL,
    installments_paid INTEGER DEFAULT 0,
    installments_remaining INTEGER NOT NULL,

    -- Schedule
    start_date DATE NOT NULL,
    first_payment_date DATE NOT NULL,
    next_payment_date DATE,
    final_payment_date DATE NOT NULL,

    -- Status
    status TEXT NOT NULL DEFAULT 'active' CHECK (
        status IN ('pending', 'active', 'completed', 'defaulted', 'cancelled')
    ),

    -- Late Payment Handling
    allow_late_fees BOOLEAN DEFAULT true,
    late_fee_amount DECIMAL(10, 2) DEFAULT 25.00,
    late_fee_grace_period_days INTEGER DEFAULT 5,
    total_late_fees DECIMAL(10, 2) DEFAULT 0,

    -- Early Payoff
    allow_early_payoff BOOLEAN DEFAULT true,
    early_payoff_discount_percent DECIMAL(5, 2) DEFAULT 0,
    early_payoff_amount DECIMAL(10, 2),

    -- Auto-Payment
    auto_payment_enabled BOOLEAN DEFAULT true,

    -- Agreement
    agreement_signed BOOLEAN DEFAULT false,
    agreement_signed_at TIMESTAMPTZ,
    agreement_signed_by TEXT,
    agreement_ip_address INET,

    -- Metadata
    metadata JSONB DEFAULT '{}',
    notes TEXT,

    -- Audit Fields
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    created_by UUID REFERENCES employees (id),
    updated_by UUID REFERENCES employees (id)
);

-- Indexes for payment_plans
CREATE INDEX idx_payment_plans_customer_id ON payment_plans (customer_id);
CREATE INDEX idx_payment_plans_invoice_id ON payment_plans (invoice_id);
CREATE INDEX idx_payment_plans_payment_method_id ON payment_plans (
    payment_method_id
);
CREATE INDEX idx_payment_plans_status ON payment_plans (status);
CREATE INDEX idx_payment_plans_next_payment_date ON payment_plans (
    next_payment_date
) WHERE status
= 'active';

-- =====================================================
-- PAYMENT TRANSACTIONS TABLE
-- Records all payment attempts and completions
-- =====================================================
CREATE TABLE IF NOT EXISTS payment_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    invoice_id UUID REFERENCES invoices (id) ON DELETE SET NULL,
    payment_method_id UUID REFERENCES payment_methods (id) ON DELETE SET NULL,
    recurring_billing_schedule_id UUID REFERENCES recurring_billing_schedules (
        id
    ) ON DELETE SET NULL,
    payment_plan_id UUID REFERENCES payment_plans (id) ON DELETE SET NULL,

    -- Stripe Integration
    stripe_payment_intent_id TEXT UNIQUE,
    stripe_charge_id TEXT,
    stripe_refund_id TEXT,

    -- Transaction Details
    type TEXT NOT NULL CHECK (
        type IN (
            'one_time', 'recurring', 'installment', 'refund', 'partial_payment'
        )
    ),
    amount DECIMAL(10, 2) NOT NULL,
    currency TEXT DEFAULT 'USD' NOT NULL,

    -- Status & Processing
    status TEXT NOT NULL CHECK (
        status IN (
            'pending',
            'processing',
            'succeeded',
            'failed',
            'cancelled',
            'requires_action',
            'requires_capture'
        )
    ),
    failure_code TEXT,
    failure_message TEXT,

    -- Payment Method Used
    payment_method_type TEXT, -- card, ach_debit, etc.
    payment_method_last4 TEXT,
    payment_method_brand TEXT,

    -- Risk & Fraud
    risk_score INTEGER CHECK (risk_score BETWEEN 0 AND 100),
    risk_level TEXT CHECK (risk_level IN ('normal', 'elevated', 'highest')),
    fraud_detected BOOLEAN DEFAULT false,

    -- 3D Secure
    three_d_secure_authenticated BOOLEAN,
    three_d_secure_version TEXT,

    -- Fees & Net Amount
    processing_fee DECIMAL(10, 2) DEFAULT 0,
    net_amount DECIMAL(10, 2),

    -- Timing
    initiated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    processed_at TIMESTAMPTZ,
    settled_at TIMESTAMPTZ,

    -- Idempotency
    idempotency_key TEXT UNIQUE NOT NULL,

    -- Receipt
    receipt_url TEXT,
    receipt_number TEXT,
    receipt_sent BOOLEAN DEFAULT false,
    receipt_sent_at TIMESTAMPTZ,

    -- Metadata
    metadata JSONB DEFAULT '{}',
    error_details JSONB,
    notes TEXT,

    -- Audit Fields
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    created_by UUID REFERENCES employees (id),
    updated_by UUID REFERENCES employees (id)
);

-- Indexes for payment_transactions
CREATE INDEX idx_payment_transactions_customer_id ON payment_transactions (
    customer_id
);
CREATE INDEX idx_payment_transactions_invoice_id ON payment_transactions (
    invoice_id
);
CREATE INDEX idx_payment_transactions_payment_method_id ON payment_transactions (
    payment_method_id
);
CREATE INDEX idx_payment_transactions_recurring_billing_schedule_id ON payment_transactions (
    recurring_billing_schedule_id
);
CREATE INDEX idx_payment_transactions_payment_plan_id ON payment_transactions (
    payment_plan_id
);
CREATE INDEX idx_payment_transactions_stripe_payment_intent_id ON payment_transactions (
    stripe_payment_intent_id
);
CREATE INDEX idx_payment_transactions_status ON payment_transactions (status);
CREATE INDEX idx_payment_transactions_type ON payment_transactions (type);
CREATE INDEX idx_payment_transactions_initiated_at ON payment_transactions (
    initiated_at
);
CREATE INDEX idx_payment_transactions_idempotency_key ON payment_transactions (
    idempotency_key
);

-- =====================================================
-- REFUNDS TABLE
-- Tracks all refund requests and processing
-- =====================================================
CREATE TABLE IF NOT EXISTS refunds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_transaction_id UUID NOT NULL REFERENCES payment_transactions (
        id
    ) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,

    -- Stripe Integration
    stripe_refund_id TEXT UNIQUE,

    -- Refund Details
    refund_type TEXT NOT NULL CHECK (refund_type IN ('full', 'partial')),
    amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
    currency TEXT DEFAULT 'USD' NOT NULL,
    reason TEXT NOT NULL CHECK (
        reason IN (
            'duplicate',
            'fraudulent',
            'requested_by_customer',
            'service_not_provided',
            'other'
        )
    ),
    reason_details TEXT,

    -- Status
    status TEXT NOT NULL DEFAULT 'pending' CHECK (
        status IN ('pending', 'processing', 'succeeded', 'failed', 'cancelled')
    ),
    failure_reason TEXT,

    -- Refund Destination
    destination TEXT NOT NULL DEFAULT 'original_payment_method' CHECK (
        destination IN ('original_payment_method', 'account_credit')
    ),

    -- Approval Workflow
    requires_approval BOOLEAN DEFAULT true,
    approval_status TEXT DEFAULT 'pending' CHECK (
        approval_status IN ('pending', 'approved', 'rejected')
    ),
    approved_by UUID REFERENCES employees (id),
    approved_at TIMESTAMPTZ,
    rejected_by UUID REFERENCES employees (id),
    rejected_at TIMESTAMPTZ,
    rejection_reason TEXT,

    -- Processing
    processed_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,

    -- Receipt
    receipt_url TEXT,
    receipt_sent BOOLEAN DEFAULT false,
    receipt_sent_at TIMESTAMPTZ,

    -- Accounting
    accounting_entry_id UUID,
    accounting_synced BOOLEAN DEFAULT false,
    accounting_synced_at TIMESTAMPTZ,

    -- Metadata
    metadata JSONB DEFAULT '{}',
    notes TEXT,

    -- Audit Fields
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    created_by UUID REFERENCES employees (id),
    updated_by UUID REFERENCES employees (id)
);

-- Indexes for refunds
CREATE INDEX idx_refunds_payment_transaction_id ON refunds (
    payment_transaction_id
);
CREATE INDEX idx_refunds_customer_id ON refunds (customer_id);
CREATE INDEX idx_refunds_stripe_refund_id ON refunds (stripe_refund_id);
CREATE INDEX idx_refunds_status ON refunds (status);
CREATE INDEX idx_refunds_approval_status ON refunds (approval_status);
CREATE INDEX idx_refunds_created_at ON refunds (created_at);

-- =====================================================
-- DUNNING HISTORY TABLE
-- Tracks failed payment recovery attempts
-- =====================================================
CREATE TABLE IF NOT EXISTS dunning_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    payment_transaction_id UUID REFERENCES payment_transactions (
        id
    ) ON DELETE CASCADE,
    recurring_billing_schedule_id UUID REFERENCES recurring_billing_schedules (
        id
    ) ON DELETE SET NULL,
    payment_plan_id UUID REFERENCES payment_plans (id) ON DELETE SET NULL,

    -- Dunning Details
    attempt_number INTEGER NOT NULL CHECK (attempt_number > 0),
    max_attempts INTEGER DEFAULT 3,
    status TEXT NOT NULL CHECK (
        status IN (
            'pending',
            'in_progress',
            'retry_successful',
            'retry_failed',
            'abandoned',
            'recovered'
        )
    ),

    -- Retry Schedule
    scheduled_retry_at TIMESTAMPTZ NOT NULL,
    attempted_at TIMESTAMPTZ,
    next_retry_at TIMESTAMPTZ,

    -- Retry Strategy
    retry_strategy TEXT NOT NULL DEFAULT 'exponential_backoff' CHECK (
        retry_strategy IN ('immediate', 'linear', 'exponential_backoff')
    ),
    retry_interval_hours INTEGER DEFAULT 24,

    -- Payment Method
    payment_method_id UUID REFERENCES payment_methods (id) ON DELETE SET NULL,
    original_payment_method_id UUID REFERENCES payment_methods (
        id
    ) ON DELETE SET NULL,
    payment_method_changed BOOLEAN DEFAULT false,

    -- Amounts
    original_amount DECIMAL(10, 2) NOT NULL,
    attempted_amount DECIMAL(10, 2),
    late_fees_applied DECIMAL(10, 2) DEFAULT 0,
    total_amount DECIMAL(10, 2),

    -- Results
    result TEXT CHECK (
        result IN (
            'success',
            'failed',
            'payment_method_error',
            'insufficient_funds',
            'card_declined',
            'cancelled'
        )
    ),
    failure_code TEXT,
    failure_message TEXT,

    -- Customer Communication
    notification_sent BOOLEAN DEFAULT false,
    notification_type TEXT CHECK (
        notification_type IN ('email', 'sms', 'both')
    ),
    notification_sent_at TIMESTAMPTZ,
    customer_responded BOOLEAN DEFAULT false,
    customer_response_at TIMESTAMPTZ,

    -- Account Actions
    account_suspended BOOLEAN DEFAULT false,
    account_suspended_at TIMESTAMPTZ,
    suspension_reason TEXT,

    -- Recovery Metrics
    time_to_recovery_hours INTEGER,
    recovery_method TEXT CHECK (
        recovery_method IN (
            'auto_retry', 'customer_initiated', 'manual_payment', 'payment_plan'
        )
    ),

    -- Metadata
    metadata JSONB DEFAULT '{}',
    notes TEXT,

    -- Audit Fields
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    created_by UUID REFERENCES employees (id),
    updated_by UUID REFERENCES employees (id)
);

-- Indexes for dunning_history
CREATE INDEX idx_dunning_history_customer_id ON dunning_history (customer_id);
CREATE INDEX idx_dunning_history_payment_transaction_id ON dunning_history (
    payment_transaction_id
);
CREATE INDEX idx_dunning_history_recurring_billing_schedule_id ON dunning_history (
    recurring_billing_schedule_id
);
CREATE INDEX idx_dunning_history_payment_plan_id ON dunning_history (
    payment_plan_id
);
CREATE INDEX idx_dunning_history_status ON dunning_history (status);
CREATE INDEX idx_dunning_history_scheduled_retry_at ON dunning_history (
    scheduled_retry_at
) WHERE status
= 'pending';
CREATE INDEX idx_dunning_history_account_suspended ON dunning_history (
    customer_id, account_suspended
) WHERE account_suspended
= true;

-- =====================================================
-- PAYMENT INSTALLMENTS TABLE
-- Individual installments for payment plans
-- =====================================================
CREATE TABLE IF NOT EXISTS payment_installments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_plan_id UUID NOT NULL REFERENCES payment_plans (
        id
    ) ON DELETE CASCADE,
    payment_transaction_id UUID REFERENCES payment_transactions (
        id
    ) ON DELETE SET NULL,

    -- Installment Details
    installment_number INTEGER NOT NULL CHECK (installment_number > 0),
    amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
    interest_portion DECIMAL(10, 2) DEFAULT 0,
    principal_portion DECIMAL(10, 2) NOT NULL,

    -- Due Date
    due_date DATE NOT NULL,
    grace_period_end_date DATE,

    -- Status
    status TEXT NOT NULL DEFAULT 'pending' CHECK (
        status IN ('pending', 'processing', 'paid', 'late', 'failed', 'waived')
    ),

    -- Payment Details
    paid_amount DECIMAL(10, 2) DEFAULT 0,
    paid_at TIMESTAMPTZ,

    -- Late Fees
    is_late BOOLEAN DEFAULT false,
    late_fee_amount DECIMAL(10, 2) DEFAULT 0,
    late_fee_applied_at TIMESTAMPTZ,

    -- Metadata
    metadata JSONB DEFAULT '{}',
    notes TEXT,

    -- Audit Fields
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,

    -- Constraints
    CONSTRAINT unique_payment_plan_installment_number UNIQUE (
        payment_plan_id, installment_number
    )
);

-- Indexes for payment_installments
CREATE INDEX idx_payment_installments_payment_plan_id ON payment_installments (
    payment_plan_id
);
CREATE INDEX idx_payment_installments_payment_transaction_id ON payment_installments (
    payment_transaction_id
);
CREATE INDEX idx_payment_installments_due_date ON payment_installments (
    due_date
);
CREATE INDEX idx_payment_installments_status ON payment_installments (status);

-- =====================================================
-- HELPER FUNCTIONS
-- =====================================================

-- Function: Calculate next billing date based on frequency
CREATE OR REPLACE FUNCTION calculate_next_billing_date(
    p_current_date DATE,
    frequency TEXT,
    billing_day_of_month INTEGER DEFAULT null
) RETURNS DATE AS $$
BEGIN
    RETURN CASE frequency
        WHEN 'weekly' THEN p_current_date + INTERVAL '7 days'
        WHEN 'biweekly' THEN p_current_date + INTERVAL '14 days'
        WHEN 'monthly' THEN
            CASE
                WHEN billing_day_of_month IS NOT NULL THEN
                    (DATE_TRUNC('month', p_current_date + INTERVAL '1 month') +
                     INTERVAL '1 day' * (billing_day_of_month - 1))::DATE
                ELSE
                    (p_current_date + INTERVAL '1 month')::DATE
            END
        WHEN 'quarterly' THEN p_current_date + INTERVAL '3 months'
        WHEN 'semi_annual' THEN p_current_date + INTERVAL '6 months'
        WHEN 'annual' THEN p_current_date + INTERVAL '1 year'
        ELSE p_current_date
    END;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function: Calculate payment plan schedule
CREATE OR REPLACE FUNCTION calculate_payment_plan_schedule(
    plan_id UUID
) RETURNS TABLE (
    installment_number INTEGER,
    due_date DATE,
    amount DECIMAL(10, 2),
    principal DECIMAL(10, 2),
    interest DECIMAL(10, 2),
    balance DECIMAL(10, 2)
) AS $$
DECLARE
    plan_record RECORD;
    current_balance DECIMAL(10, 2);
    p_current_date DATE;
    i INTEGER;
BEGIN
    SELECT * INTO plan_record FROM payment_plans WHERE id = plan_id;

    current_balance := plan_record.total_amount - plan_record.down_payment;
    p_current_date := plan_record.first_payment_date;

    FOR i IN 1..plan_record.number_of_installments LOOP
        installment_number := i;
        due_date := p_current_date;

        -- Calculate interest for this period
        interest := ROUND(current_balance * (plan_record.interest_rate / 100 / 12), 2);

        -- Calculate principal payment
        IF i = plan_record.number_of_installments THEN
            -- Last payment: pay remaining balance
            amount := current_balance + interest;
            principal := current_balance;
        ELSE
            amount := plan_record.installment_amount;
            principal := amount - interest;
        END IF;

        balance := current_balance - principal;

        RETURN NEXT;

        current_balance := balance;
        p_current_date := calculate_next_billing_date(p_current_date, plan_record.frequency);
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Function: Get customer payment summary
CREATE OR REPLACE FUNCTION get_customer_payment_summary(customer_uuid UUID)
RETURNS TABLE (
    total_paid DECIMAL(10, 2),
    total_pending DECIMAL(10, 2),
    total_failed DECIMAL(10, 2),
    total_refunded DECIMAL(10, 2),
    active_subscriptions INTEGER,
    active_payment_plans INTEGER,
    payment_success_rate DECIMAL(5, 2)
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        COALESCE(SUM(CASE WHEN pt.status = 'succeeded' THEN pt.amount ELSE 0 END), 0) as total_paid,
        COALESCE(SUM(CASE WHEN pt.status = 'pending' THEN pt.amount ELSE 0 END), 0) as total_pending,
        COALESCE(SUM(CASE WHEN pt.status = 'failed' THEN pt.amount ELSE 0 END), 0) as total_failed,
        COALESCE(SUM(CASE WHEN r.status = 'succeeded' THEN r.amount ELSE 0 END), 0) as total_refunded,
        (SELECT COUNT(*) FROM recurring_billing_schedules WHERE customer_id = customer_uuid AND status = 'active')::INTEGER as active_subscriptions,
        (SELECT COUNT(*) FROM payment_plans WHERE customer_id = customer_uuid AND status = 'active')::INTEGER as active_payment_plans,
        CASE
            WHEN COUNT(pt.id) > 0 THEN
                ROUND((COUNT(CASE WHEN pt.status = 'succeeded' THEN 1 END)::DECIMAL / COUNT(pt.id)::DECIMAL) * 100, 2)
            ELSE 0
        END as payment_success_rate
    FROM payment_transactions pt
    LEFT JOIN refunds r ON r.payment_transaction_id = pt.id
    WHERE pt.customer_id = customer_uuid;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- TRIGGERS FOR AUTOMATIC UPDATES
-- =====================================================

-- Trigger: Update payment_methods updated_at
CREATE OR REPLACE FUNCTION update_payment_methods_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_payment_methods_timestamp
BEFORE UPDATE ON payment_methods
FOR EACH ROW
EXECUTE FUNCTION update_payment_methods_timestamp();

-- Trigger: Update recurring_billing_schedules updated_at
CREATE TRIGGER trigger_update_recurring_billing_timestamp
BEFORE UPDATE ON recurring_billing_schedules
FOR EACH ROW
EXECUTE FUNCTION update_payment_methods_timestamp();

-- Trigger: Update payment_plans updated_at
CREATE TRIGGER trigger_update_payment_plans_timestamp
BEFORE UPDATE ON payment_plans
FOR EACH ROW
EXECUTE FUNCTION update_payment_methods_timestamp();

-- Trigger: Update payment_transactions updated_at
CREATE TRIGGER trigger_update_payment_transactions_timestamp
BEFORE UPDATE ON payment_transactions
FOR EACH ROW
EXECUTE FUNCTION update_payment_methods_timestamp();

-- Trigger: Update refunds updated_at
CREATE TRIGGER trigger_update_refunds_timestamp
BEFORE UPDATE ON refunds
FOR EACH ROW
EXECUTE FUNCTION update_payment_methods_timestamp();

-- Trigger: Update dunning_history updated_at
CREATE TRIGGER trigger_update_dunning_history_timestamp
BEFORE UPDATE ON dunning_history
FOR EACH ROW
EXECUTE FUNCTION update_payment_methods_timestamp();

-- Trigger: Update payment_plans remaining_balance on payment
CREATE OR REPLACE FUNCTION update_payment_plan_balance()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'paid' AND OLD.status != 'paid' THEN
        UPDATE payment_plans
        SET
            amount_paid = amount_paid + NEW.paid_amount,
            remaining_balance = remaining_balance - NEW.paid_amount,
            installments_paid = installments_paid + 1,
            installments_remaining = installments_remaining - 1,
            updated_at = NOW()
        WHERE id = NEW.payment_plan_id;

        -- Check if plan is completed
        UPDATE payment_plans
        SET status = 'completed'
        WHERE id = NEW.payment_plan_id
        AND installments_remaining = 0;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_payment_plan_balance
AFTER UPDATE ON payment_installments
FOR EACH ROW
EXECUTE FUNCTION update_payment_plan_balance();

-- Trigger: Ensure only one default payment method per customer
CREATE OR REPLACE FUNCTION ensure_single_default_payment_method()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.is_default = true THEN
        UPDATE payment_methods
        SET is_default = false
        WHERE customer_id = NEW.customer_id
        AND id != NEW.id
        AND is_default = true;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_ensure_single_default_payment_method
BEFORE INSERT OR UPDATE ON payment_methods
FOR EACH ROW
WHEN (new.is_default = true)
EXECUTE FUNCTION ensure_single_default_payment_method();

-- =====================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE recurring_billing_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE dunning_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_installments ENABLE ROW LEVEL SECURITY;

-- Payment Methods Policies
CREATE POLICY "Employees can view all payment methods"
ON payment_methods FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE employees.user_id = auth.uid()
    )
);

CREATE POLICY "Customers can view their own payment methods"
ON payment_methods FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM customers
        WHERE
            customers.id = payment_methods.customer_id
            AND customers.user_id = auth.uid()
    )
);

CREATE POLICY "Employees can manage payment methods"
ON payment_methods FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE
            employees.user_id = auth.uid()
            AND employees.role IN ('admin', 'office_manager', 'dispatcher')
    )
);

-- Recurring Billing Policies
CREATE POLICY "Employees can view recurring billing schedules"
ON recurring_billing_schedules FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE employees.user_id = auth.uid()
    )
);

CREATE POLICY "Customers can view their recurring billing"
ON recurring_billing_schedules FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM customers
        WHERE
            customers.id = recurring_billing_schedules.customer_id
            AND customers.user_id = auth.uid()
    )
);

CREATE POLICY "Employees can manage recurring billing"
ON recurring_billing_schedules FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE
            employees.user_id = auth.uid()
            AND employees.role IN ('admin', 'office_manager', 'dispatcher')
    )
);

-- Payment Plans Policies
CREATE POLICY "Employees can view payment plans"
ON payment_plans FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE employees.user_id = auth.uid()
    )
);

CREATE POLICY "Customers can view their payment plans"
ON payment_plans FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM customers
        WHERE
            customers.id = payment_plans.customer_id
            AND customers.user_id = auth.uid()
    )
);

CREATE POLICY "Employees can manage payment plans"
ON payment_plans FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE
            employees.user_id = auth.uid()
            AND employees.role IN ('admin', 'office_manager', 'dispatcher')
    )
);

-- Payment Transactions Policies
CREATE POLICY "Employees can view payment transactions"
ON payment_transactions FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE employees.user_id = auth.uid()
    )
);

CREATE POLICY "Customers can view their transactions"
ON payment_transactions FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM customers
        WHERE
            customers.id = payment_transactions.customer_id
            AND customers.user_id = auth.uid()
    )
);

CREATE POLICY "Employees can manage transactions"
ON payment_transactions FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE
            employees.user_id = auth.uid()
            AND employees.role IN ('admin', 'office_manager', 'dispatcher')
    )
);

-- Refunds Policies
CREATE POLICY "Employees can view refunds"
ON refunds FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE employees.user_id = auth.uid()
    )
);

CREATE POLICY "Customers can view their refunds"
ON refunds FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM customers
        WHERE
            customers.id = refunds.customer_id
            AND customers.user_id = auth.uid()
    )
);

CREATE POLICY "Admins can manage refunds"
ON refunds FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE
            employees.user_id = auth.uid()
            AND employees.role IN ('admin', 'office_manager')
    )
);

-- Dunning History Policies
CREATE POLICY "Employees can view dunning history"
ON dunning_history FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE employees.user_id = auth.uid()
    )
);

CREATE POLICY "Employees can manage dunning history"
ON dunning_history FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE
            employees.user_id = auth.uid()
            AND employees.role IN ('admin', 'office_manager', 'dispatcher')
    )
);

-- Payment Installments Policies
CREATE POLICY "Employees can view installments"
ON payment_installments FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE employees.user_id = auth.uid()
    )
);

CREATE POLICY "Customers can view their installments"
ON payment_installments FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM payment_plans AS pp
        INNER JOIN customers AS c ON pp.customer_id = c.id
        WHERE
            pp.id = payment_installments.payment_plan_id
            AND c.user_id = auth.uid()
    )
);

CREATE POLICY "Employees can manage installments"
ON payment_installments FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE
            employees.user_id = auth.uid()
            AND employees.role IN ('admin', 'office_manager', 'dispatcher')
    )
);

-- =====================================================
-- COMMENTS FOR DOCUMENTATION
-- =====================================================

COMMENT ON TABLE payment_methods IS 'Stores customer payment methods with Stripe tokenization for PCI compliance';
COMMENT ON TABLE recurring_billing_schedules IS 'Manages recurring payment subscriptions with flexible scheduling';
COMMENT ON TABLE payment_plans IS 'Handles installment plans for large invoices with interest calculations';
COMMENT ON TABLE payment_transactions IS 'Records all payment attempts with comprehensive audit trail';
COMMENT ON TABLE refunds IS 'Tracks refund requests with approval workflow and accounting integration';
COMMENT ON TABLE dunning_history IS 'Manages failed payment recovery with automatic retry logic';
COMMENT ON TABLE payment_installments IS 'Individual installments for payment plans with due dates';

COMMENT ON FUNCTION calculate_next_billing_date IS 'Calculates next billing date based on frequency and current date';
COMMENT ON FUNCTION calculate_payment_plan_schedule IS 'Generates complete amortization schedule for a payment plan';
COMMENT ON FUNCTION get_customer_payment_summary IS 'Returns comprehensive payment statistics for a customer';
