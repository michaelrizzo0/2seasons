-- =====================================================
-- ADD PLAID INTEGRATION FIELDS TO PAYMENT_METHODS
-- Adds support for Plaid-verified bank accounts
-- =====================================================

-- Add Plaid-specific fields to payment_methods table
ALTER TABLE payment_methods
ADD COLUMN IF NOT EXISTS plaid_access_token TEXT,
ADD COLUMN IF NOT EXISTS plaid_item_id TEXT,
ADD COLUMN IF NOT EXISTS plaid_account_id TEXT,
ADD COLUMN IF NOT EXISTS plaid_institution_id TEXT,
ADD COLUMN IF NOT EXISTS plaid_institution_name TEXT;

-- Add indexes for Plaid fields
CREATE INDEX IF NOT EXISTS idx_payment_methods_plaid_item_id ON payment_methods (
    plaid_item_id
);
CREATE INDEX IF NOT EXISTS idx_payment_methods_plaid_account_id ON payment_methods (
    plaid_account_id
);

-- Add comments for documentation
COMMENT ON COLUMN payment_methods.plaid_access_token IS 'Plaid access token for bank account (encrypt in production)';
COMMENT ON COLUMN payment_methods.plaid_item_id IS 'Plaid item ID - used for webhook events';
COMMENT ON COLUMN payment_methods.plaid_account_id IS 'Plaid account ID within the item';
COMMENT ON COLUMN payment_methods.plaid_institution_id IS 'Plaid institution ID (e.g., ins_3)';
COMMENT ON COLUMN payment_methods.plaid_institution_name IS 'Bank/institution name from Plaid';
