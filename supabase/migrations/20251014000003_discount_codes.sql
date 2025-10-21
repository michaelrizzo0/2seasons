-- Discount Codes System
-- For offering automatic discounts to customers after company-side cancellations/reschedules

-- Create discount_codes table
CREATE TABLE IF NOT EXISTS discount_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT UNIQUE NOT NULL,
    description TEXT,
    discount_type TEXT NOT NULL CHECK (
        discount_type IN ('percentage', 'fixed')
    ),
    discount_value DECIMAL(10, 2) NOT NULL CHECK (discount_value > 0),

    -- Usage limits
    max_uses INTEGER, -- NULL = unlimited
    uses_count INTEGER NOT NULL DEFAULT 0,
    max_uses_per_customer INTEGER DEFAULT 1,

    -- Validity
    valid_from TIMESTAMPTZ NOT NULL DEFAULT now(),
    valid_until TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    -- Restrictions
    min_purchase_amount DECIMAL(10, 2),
    applies_to_service_types TEXT [], -- NULL = all services

    -- Auto-assignment for cancellations
    auto_assign_on_cancellation BOOLEAN NOT NULL DEFAULT FALSE,
    auto_assign_on_reschedule BOOLEAN NOT NULL DEFAULT FALSE,

    -- Tracking
    created_by UUID REFERENCES employees (id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create discount_code_usage table to track who used what
CREATE TABLE IF NOT EXISTS discount_code_usage (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    discount_code_id UUID NOT NULL REFERENCES discount_codes (
        id
    ) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES customers (id),
    booking_id UUID REFERENCES bookings (id),
    invoice_id UUID REFERENCES invoices (id),

    discount_amount DECIMAL(10, 2) NOT NULL,

    used_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    UNIQUE (discount_code_id, customer_id, booking_id)
);

-- Create customer_discount_assignments table (for auto-assigned codes)
CREATE TABLE IF NOT EXISTS customer_discount_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers (id),
    discount_code_id UUID NOT NULL REFERENCES discount_codes (
        id
    ) ON DELETE CASCADE,

    reason TEXT NOT NULL CHECK (
        reason IN ('cancellation', 'reschedule', 'manual')
    ),
    original_booking_id UUID REFERENCES bookings (id),

    assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ,
    used BOOLEAN NOT NULL DEFAULT FALSE,
    used_at TIMESTAMPTZ,

    assigned_by UUID REFERENCES employees (id),

    UNIQUE (customer_id, discount_code_id, original_booking_id)
);

-- Indexes for performance
CREATE INDEX idx_discount_codes_code ON discount_codes (code);
CREATE INDEX idx_discount_codes_active ON discount_codes (
    is_active
) WHERE is_active
= TRUE;
CREATE INDEX idx_discount_codes_auto_assign ON discount_codes (
    auto_assign_on_cancellation, auto_assign_on_reschedule
)
WHERE is_active = TRUE;

CREATE INDEX idx_discount_usage_customer ON discount_code_usage (customer_id);
CREATE INDEX idx_discount_usage_code ON discount_code_usage (discount_code_id);

CREATE INDEX idx_customer_discounts_customer ON customer_discount_assignments (
    customer_id
);
CREATE INDEX idx_customer_discounts_unused ON customer_discount_assignments (
    customer_id, used
) WHERE used
= FALSE;

-- RLS Policies

-- discount_codes: Admin/CEO can manage, others can view active codes
ALTER TABLE discount_codes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins and CEOs can manage discount codes"
ON discount_codes
FOR ALL
USING (
    auth.uid() IN (
        SELECT id
        FROM employees
        WHERE role IN ('admin', 'ceo') AND status = 'active'
    )
);

CREATE POLICY "Active employees can view active codes"
ON discount_codes
FOR SELECT
USING (
    is_active = TRUE
    AND auth.uid() IN (
        SELECT id FROM employees
        WHERE status = 'active'
    )
);

-- discount_code_usage: Employees can view, system can insert
ALTER TABLE discount_code_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Employees can view discount usage"
ON discount_code_usage
FOR SELECT
USING (
    auth.uid() IN (
        SELECT id FROM employees
        WHERE status = 'active'
    )
);

CREATE POLICY "Service role can manage usage records"
ON discount_code_usage
FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role');

-- customer_discount_assignments: Customers can view their own, employees can view all
ALTER TABLE customer_discount_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Customers can view their own discount assignments"
ON customer_discount_assignments
FOR SELECT
USING (customer_id = auth.uid());

CREATE POLICY "Employees can view all discount assignments"
ON customer_discount_assignments
FOR SELECT
USING (
    auth.uid() IN (
        SELECT id FROM employees
        WHERE status = 'active'
    )
);

CREATE POLICY "Service role can manage assignments"
ON customer_discount_assignments
FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role');

-- Function to validate discount code
CREATE OR REPLACE FUNCTION validate_discount_code(
    p_code TEXT,
    p_customer_id UUID,
    p_subtotal DECIMAL
)
RETURNS TABLE (
    valid BOOLEAN,
    discount_code_id UUID,
    discount_type TEXT,
    discount_value DECIMAL,
    discount_amount DECIMAL,
    message TEXT
) AS $$
DECLARE
  v_code discount_codes%ROWTYPE;
  v_usage_count INTEGER;
  v_customer_usage_count INTEGER;
  v_calculated_discount DECIMAL;
BEGIN
  -- Find the discount code
  SELECT * INTO v_code
  FROM discount_codes
  WHERE code = p_code
    AND is_active = TRUE
    AND (valid_from IS NULL OR valid_from <= NOW())
    AND (valid_until IS NULL OR valid_until >= NOW());

  IF NOT FOUND THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, NULL::TEXT, NULL::DECIMAL, NULL::DECIMAL, 'Invalid or expired discount code';
    RETURN;
  END IF;

  -- Check max uses
  IF v_code.max_uses IS NOT NULL AND v_code.uses_count >= v_code.max_uses THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, NULL::TEXT, NULL::DECIMAL, NULL::DECIMAL, 'Discount code has reached maximum uses';
    RETURN;
  END IF;

  -- Check customer usage
  SELECT COUNT(*)  INTO v_customer_usage_count
  FROM discount_code_usage
  WHERE discount_code_id = v_code.id AND customer_id = p_customer_id;

  IF v_code.max_uses_per_customer IS NOT NULL AND v_customer_usage_count >= v_code.max_uses_per_customer THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, NULL::TEXT, NULL::DECIMAL, NULL::DECIMAL, 'You have already used this discount code';
    RETURN;
  END IF;

  -- Check minimum purchase
  IF v_code.min_purchase_amount IS NOT NULL AND p_subtotal < v_code.min_purchase_amount THEN
    RETURN QUERY SELECT
      FALSE,
      NULL::UUID,
      NULL::TEXT,
      NULL::DECIMAL,
      NULL::DECIMAL,
      'Minimum purchase amount of $' || v_code.min_purchase_amount::TEXT || ' required';
    RETURN;
  END IF;

  -- Calculate discount
  IF v_code.discount_type = 'percentage' THEN
    v_calculated_discount := ROUND((p_subtotal * v_code.discount_value / 100)::NUMERIC, 2);
  ELSE
    v_calculated_discount := LEAST(v_code.discount_value, p_subtotal);
  END IF;

  -- Return success
  RETURN QUERY SELECT
    TRUE,
    v_code.id,
    v_code.discount_type,
    v_code.discount_value,
    v_calculated_discount,
    'Discount applied successfully';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to apply discount code
CREATE OR REPLACE FUNCTION apply_discount_code(
    p_code TEXT,
    p_customer_id UUID,
    p_booking_id UUID,
    p_invoice_id UUID,
    p_discount_amount DECIMAL
)
RETURNS BOOLEAN AS $$
DECLARE
  v_code_id UUID;
BEGIN
  -- Get code ID
  SELECT id INTO v_code_id
  FROM discount_codes
  WHERE code = p_code AND is_active = TRUE;

  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  -- Insert usage record
  INSERT INTO discount_code_usage (
    discount_code_id,
    customer_id,
    booking_id,
    invoice_id,
    discount_amount
  ) VALUES (
    v_code_id,
    p_customer_id,
    p_booking_id,
    p_invoice_id,
    p_discount_amount
  );

  -- Increment usage count
  UPDATE discount_codes
  SET uses_count = uses_count + 1
  WHERE id = v_code_id;

  -- Mark assignment as used if exists
  UPDATE customer_discount_assignments
  SET used = TRUE, used_at = NOW()
  WHERE customer_id = p_customer_id
    AND discount_code_id = v_code_id
    AND used = FALSE;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to update updated_at
CREATE OR REPLACE FUNCTION update_discount_codes_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER discount_codes_updated_at
BEFORE UPDATE ON discount_codes
FOR EACH ROW
EXECUTE FUNCTION update_discount_codes_updated_at();

-- Insert default cancellation discount code
INSERT INTO discount_codes (
    code,
    description,
    discount_type,
    discount_value,
    max_uses_per_customer,
    auto_assign_on_cancellation,
    auto_assign_on_reschedule,
    is_active
) VALUES (
    'SORRY15',
    'Automatic 15% discount for company-side cancellations',
    'percentage',
    15.00,
    1,
    TRUE,
    TRUE,
    TRUE
) ON CONFLICT (code) DO NOTHING;
