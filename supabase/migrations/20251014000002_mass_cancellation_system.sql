-- Mass Cancellation System Tables
-- Supports cancelling all bookings for a technician on a specific day
-- with automatic rescheduling options for customers

-- Mass cancellation log
CREATE TABLE IF NOT EXISTS mass_cancellation_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    technician_id UUID NOT NULL REFERENCES employees (id),
    date DATE NOT NULL,
    reason TEXT NOT NULL CHECK (
        reason IN ('sick', 'no_show', 'emergency', 'vacation', 'other')
    ),
    reason_description TEXT,
    total_bookings INTEGER NOT NULL DEFAULT 0,
    cancelled_count INTEGER NOT NULL DEFAULT 0,
    rescheduling_offered_count INTEGER NOT NULL DEFAULT 0,
    performed_by UUID NOT NULL REFERENCES employees (id),
    performed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Rescheduling tokens for one-click rescheduling
CREATE TABLE IF NOT EXISTS rescheduling_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    token TEXT UNIQUE NOT NULL,
    booking_id UUID NOT NULL REFERENCES bookings (id),
    customer_id UUID REFERENCES customers (id),
    options JSONB NOT NULL, -- Available rescheduling options
    expires_at TIMESTAMPTZ NOT NULL,
    used BOOLEAN NOT NULL DEFAULT FALSE,
    used_at TIMESTAMPTZ,
    new_booking_id UUID REFERENCES bookings (id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- API configuration settings (for admin management)
CREATE TABLE IF NOT EXISTS api_configurations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- 'usps', 'stripe', 'twilio', 'plaid', etc.
    service_name TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL,
    description TEXT,
    required BOOLEAN NOT NULL DEFAULT FALSE,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    config JSONB NOT NULL, -- Service-specific configuration
    credentials JSONB, -- Encrypted credentials
    test_mode BOOLEAN NOT NULL DEFAULT TRUE,
    last_test_at TIMESTAMPTZ,
    last_test_result JSONB,
    expires_at TIMESTAMPTZ, -- For tokens that expire
    updated_by UUID REFERENCES employees (id),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_mass_cancellation_log_technician ON mass_cancellation_log (
    technician_id
);
CREATE INDEX IF NOT EXISTS idx_mass_cancellation_log_date ON mass_cancellation_log (
    date
);
CREATE INDEX IF NOT EXISTS idx_rescheduling_tokens_booking ON rescheduling_tokens (
    booking_id
);
CREATE INDEX IF NOT EXISTS idx_rescheduling_tokens_token ON rescheduling_tokens (
    token
);
CREATE INDEX IF NOT EXISTS idx_rescheduling_tokens_expires ON rescheduling_tokens (
    expires_at
) WHERE NOT used;
CREATE INDEX IF NOT EXISTS idx_api_configurations_service ON api_configurations (
    service_name
);

-- RLS Policies
ALTER TABLE mass_cancellation_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE rescheduling_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_configurations ENABLE ROW LEVEL SECURITY;

-- Only authenticated employees can view mass cancellation logs
CREATE POLICY "Employees can view mass cancellation logs"
ON mass_cancellation_log FOR SELECT
TO authenticated
USING (TRUE);

-- Customers can use their rescheduling tokens
CREATE POLICY "Customers can use their rescheduling tokens"
ON rescheduling_tokens FOR SELECT
TO anon, authenticated
USING (
    expires_at > now()
    AND NOT used
);

CREATE POLICY "Customers can update their rescheduling tokens"
ON rescheduling_tokens FOR UPDATE
TO anon, authenticated
USING (
    expires_at > now()
    AND NOT used
)
WITH CHECK (
    used = TRUE
    AND used_at IS NOT NULL
);

-- Only admins/managers can view API configurations
CREATE POLICY "Admins can manage API configurations"
ON api_configurations FOR ALL
TO authenticated
USING (
    auth.jwt() ->> 'role' IN ('admin', 'manager', 'ceo')
);

-- Insert default API configurations
INSERT INTO api_configurations (
    service_name, display_name, description, required, config
) VALUES
(
    'usps',
    'USPS Address Verification',
    'Verify and normalize customer addresses using USPS API',
    FALSE,
    '{"api_version": "v3", "oauth_enabled": true}'::JSONB
),
(
    'stripe',
    'Stripe Payments',
    'Process payments, refunds, and subscriptions',
    TRUE,
    '{"webhook_enabled": true, "test_mode": true}'::JSONB
),
(
    'twilio',
    'Twilio SMS',
    'Send SMS notifications to customers',
    TRUE,
    '{"messaging_service_enabled": false}'::JSONB
),
(
    'plaid',
    'Plaid Bank Verification',
    'Verify bank accounts for ACH payments',
    FALSE,
    '{"environment": "sandbox"}'::JSONB
),
(
    'google_maps',
    'Google Maps',
    'Route optimization and geocoding',
    TRUE,
    '{"enable_directions": true, "enable_geocoding": true}'::JSONB
),
(
    'resend',
    'Resend Email',
    'Transactional email delivery',
    TRUE,
    '{"default_from": "noreply@2seasons.com"}'::JSONB
)
ON CONFLICT (service_name) DO NOTHING;

-- Function to cleanup expired rescheduling tokens
CREATE OR REPLACE FUNCTION cleanup_expired_rescheduling_tokens()
RETURNS VOID AS $$
BEGIN
  DELETE FROM rescheduling_tokens
  WHERE expires_at < NOW() - INTERVAL '7 days'
  AND NOT used;
END;
$$ LANGUAGE plpgsql;

-- Comments
COMMENT ON TABLE mass_cancellation_log IS 'Logs when entire days are cancelled for technicians';
COMMENT ON TABLE rescheduling_tokens IS 'Temporary tokens for one-click customer rescheduling';
COMMENT ON TABLE api_configurations IS 'Centralized API and integration configuration management';
