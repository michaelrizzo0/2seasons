/**
 * ACH Payment Onboarding with Plaid
 * Secure bank account linking and ACH payment processing
 */

-- =====================================================
-- ACH BANK ACCOUNTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS ach_bank_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,

    -- Plaid Details
    -- Encrypted with application key
    plaid_access_token_encrypted TEXT NOT NULL,
    plaid_item_id TEXT NOT NULL,
    plaid_account_id TEXT NOT NULL,

    -- Bank Account Info (masked for display)
    bank_name TEXT,
    account_name TEXT,
    account_type TEXT CHECK (account_type IN ('checking', 'savings')),
    account_mask TEXT, -- Last 4 digits only
    routing_number_mask TEXT, -- Masked routing number

    -- Verification Status
    verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (
        verification_status IN (
            'pending',
            'pending_automatic_verification',
            'pending_manual_verification',
            'manually_verified',
            'verification_expired',
            'verification_failed',
            'verified'
        )
    ),
    verified_at TIMESTAMPTZ,

    -- Micro-deposits (if used)
    micro_deposit_verification_id TEXT,
    micro_deposit_attempts INTEGER DEFAULT 0,
    micro_deposit_max_attempts INTEGER DEFAULT 3,

    -- Payment Processing
    stripe_bank_account_id TEXT, -- Stripe Bank Account ID
    stripe_payment_method_id TEXT, -- Stripe Payment Method ID

    -- Status
    is_default BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    last_used_at TIMESTAMPTZ,

    -- Metadata
    metadata JSONB DEFAULT '{}',

    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    -- Constraints
    CONSTRAINT unique_plaid_account UNIQUE (plaid_account_id),
    CONSTRAINT unique_stripe_payment_method UNIQUE (stripe_payment_method_id)
);

CREATE INDEX idx_ach_bank_accounts_customer ON ach_bank_accounts (customer_id);
CREATE INDEX idx_ach_bank_accounts_verification ON ach_bank_accounts (
    verification_status
);
CREATE INDEX idx_ach_bank_accounts_plaid_item ON ach_bank_accounts (
    plaid_item_id
);

-- =====================================================
-- ACH PAYMENTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS ach_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    invoice_id UUID REFERENCES invoices (id) ON DELETE SET NULL,
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    bank_account_id UUID NOT NULL REFERENCES ach_bank_accounts (
        id
    ) ON DELETE RESTRICT,

    -- Payment Details
    amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
    currency TEXT DEFAULT 'usd',
    description TEXT,

    -- Processing Status
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
        'pending', 'processing', 'succeeded', 'failed', 'canceled', 'refunded'
    )),

    -- External IDs
    stripe_payment_intent_id TEXT UNIQUE,
    plaid_payment_id TEXT,

    -- Timing
    initiated_at TIMESTAMPTZ DEFAULT now(),
    processing_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    failed_at TIMESTAMPTZ,

    -- Failure Info
    failure_code TEXT,
    failure_message TEXT,

    -- Refund Info
    refunded_at TIMESTAMPTZ,
    refund_amount DECIMAL(10, 2),
    refund_reason TEXT,

    -- Metadata
    metadata JSONB DEFAULT '{}',

    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_ach_payments_customer ON ach_payments (customer_id);
CREATE INDEX idx_ach_payments_invoice ON ach_payments (invoice_id);
CREATE INDEX idx_ach_payments_bank_account ON ach_payments (bank_account_id);
CREATE INDEX idx_ach_payments_status ON ach_payments (status);
CREATE INDEX idx_ach_payments_stripe_intent ON ach_payments (
    stripe_payment_intent_id
);

-- =====================================================
-- PLAID LINK EVENTS TABLE (Audit Trail)
-- =====================================================
CREATE TABLE IF NOT EXISTS plaid_link_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,

    event_type TEXT NOT NULL CHECK (event_type IN (
        'link_session_started', 'link_session_finished', 'link_session_exit',
        'account_linked', 'account_verified', 'account_removed',
        'error', 'webhook_received'
    )),

    event_data JSONB DEFAULT '{}',
    plaid_request_id TEXT,

    ip_address INET,
    user_agent TEXT,

    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_plaid_link_events_customer ON plaid_link_events (customer_id);
CREATE INDEX idx_plaid_link_events_type ON plaid_link_events (event_type);
CREATE INDEX idx_plaid_link_events_created ON plaid_link_events (
    created_at DESC
);

-- =====================================================
-- AUTO-UPDATE TRIGGERS
-- =====================================================
CREATE OR REPLACE FUNCTION update_ach_bank_accounts_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_ach_bank_accounts_updated_at
BEFORE UPDATE ON ach_bank_accounts
FOR EACH ROW
EXECUTE FUNCTION update_ach_bank_accounts_updated_at();

CREATE OR REPLACE FUNCTION update_ach_payments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_ach_payments_updated_at
BEFORE UPDATE ON ach_payments
FOR EACH ROW
EXECUTE FUNCTION update_ach_payments_updated_at();

-- =====================================================
-- DATABASE FUNCTIONS
-- =====================================================

-- Function: Set default bank account
CREATE OR REPLACE FUNCTION set_default_bank_account(
    p_account_id UUID,
    p_customer_id UUID
) RETURNS BOOLEAN AS $$
BEGIN
  -- Remove default from all other accounts
  UPDATE ach_bank_accounts
  SET is_default = false
  WHERE customer_id = p_customer_id;

  -- Set new default
  UPDATE ach_bank_accounts
  SET is_default = true
  WHERE id = p_account_id AND customer_id = p_customer_id;

  RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- Function: Mark payment as succeeded
CREATE OR REPLACE FUNCTION mark_ach_payment_succeeded(
    p_payment_id UUID,
    p_stripe_payment_intent_id TEXT DEFAULT null
) RETURNS BOOLEAN AS $$
BEGIN
  UPDATE ach_payments
  SET
    status = 'succeeded',
    completed_at = NOW(),
    stripe_payment_intent_id = COALESCE(p_stripe_payment_intent_id, stripe_payment_intent_id)
  WHERE id = p_payment_id AND status IN ('pending', 'processing');

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  -- Update last_used_at for bank account
  UPDATE ach_bank_accounts
  SET last_used_at = NOW()
  WHERE id = (SELECT bank_account_id FROM ach_payments WHERE id = p_payment_id);

  RETURN true;
END;
$$ LANGUAGE plpgsql;

-- Function: Mark payment as failed
CREATE OR REPLACE FUNCTION mark_ach_payment_failed(
    p_payment_id UUID,
    p_failure_code TEXT,
    p_failure_message TEXT
) RETURNS BOOLEAN AS $$
BEGIN
  UPDATE ach_payments
  SET
    status = 'failed',
    failed_at = NOW(),
    failure_code = p_failure_code,
    failure_message = p_failure_message
  WHERE id = p_payment_id AND status IN ('pending', 'processing');

  RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- ROW LEVEL SECURITY POLICIES
-- =====================================================

-- Enable RLS
ALTER TABLE ach_bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE ach_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE plaid_link_events ENABLE ROW LEVEL SECURITY;

-- Bank Accounts: Customers can view/manage their own
CREATE POLICY "Customers can view their own bank accounts"
ON ach_bank_accounts FOR SELECT
USING (customer_id = auth.uid());

CREATE POLICY "Customers can manage their own bank accounts"
ON ach_bank_accounts FOR ALL
USING (customer_id = auth.uid())
WITH CHECK (customer_id = auth.uid());

-- ACH Payments: Customers can view their own
CREATE POLICY "Customers can view their own ACH payments"
ON ach_payments FOR SELECT
USING (customer_id = auth.uid());

-- Service role can manage all
CREATE POLICY "Service role can manage bank accounts"
ON ach_bank_accounts FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role')
WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

CREATE POLICY "Service role can manage ACH payments"
ON ach_payments FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role')
WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

CREATE POLICY "Service role can manage Plaid events"
ON plaid_link_events FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role')
WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

-- =====================================================
-- VIEWS
-- =====================================================

-- View: Customer bank accounts with payment history
CREATE OR REPLACE VIEW customer_bank_accounts_detail AS
SELECT
    a.*,
    c.email AS customer_email,
    c.first_name || ' ' || c.last_name AS customer_name,
    count(p.id) AS payment_count,
    sum(CASE WHEN p.status = 'succeeded' THEN p.amount ELSE 0 END) AS total_paid
FROM ach_bank_accounts AS a
INNER JOIN customers AS c ON a.customer_id = c.id
LEFT JOIN ach_payments AS p ON a.id = p.bank_account_id
GROUP BY a.id, c.first_name, c.last_name, c.email;

COMMENT ON TABLE ach_bank_accounts IS 'Customer bank accounts linked via Plaid for ACH payments';
COMMENT ON TABLE ach_payments IS 'ACH payment transactions and processing status';
COMMENT ON TABLE plaid_link_events IS 'Audit trail of Plaid Link integration events';
