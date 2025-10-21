-- Refund Approval Workflow
-- Multi-level approval system for refund requests

-- Create refund_requests table
CREATE TABLE IF NOT EXISTS refund_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Request details
    booking_id UUID REFERENCES bookings (id) ON DELETE SET NULL,
    invoice_id UUID REFERENCES invoices (id) ON DELETE SET NULL,
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,

    -- Refund amount
    original_amount DECIMAL(10, 2) NOT NULL,
    refund_amount DECIMAL(10, 2) NOT NULL,
    reason TEXT NOT NULL,
    refund_type TEXT NOT NULL CHECK (
        refund_type IN (
            'full',
            'partial',
            'cancellation',
            'service_issue',
            'goodwill',
            'billing_error',
            'other'
        )
    ),

    -- Requester
    requested_by UUID NOT NULL REFERENCES employees (id),
    requested_at TIMESTAMPTZ DEFAULT now() NOT NULL,

    -- Approval workflow
    status TEXT NOT NULL DEFAULT 'pending' CHECK (
        status IN (
            'pending',
            'approved',
            'rejected',
            'processed',
            'failed',
            'cancelled'
        )
    ),
    approval_level INTEGER DEFAULT 1,
    required_approval_level INTEGER DEFAULT 1,

    -- Approvers
    approved_by UUID REFERENCES employees (id),
    approved_at TIMESTAMPTZ,
    approval_notes TEXT,

    rejected_by UUID REFERENCES employees (id),
    rejected_at TIMESTAMPTZ,
    rejection_reason TEXT,

    -- Processing
    processed_by UUID REFERENCES employees (id),
    processed_at TIMESTAMPTZ,
    stripe_refund_id TEXT,
    processing_error TEXT,

    -- Metadata
    metadata JSONB DEFAULT '{}',
    attachments JSONB DEFAULT '[]', -- Supporting documents

    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Create approval history table
CREATE TABLE IF NOT EXISTS refund_approval_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    refund_request_id UUID NOT NULL REFERENCES refund_requests (
        id
    ) ON DELETE CASCADE,

    employee_id UUID NOT NULL REFERENCES employees (id),
    action TEXT NOT NULL CHECK (
        action IN (
            'submitted',
            'approved',
            'rejected',
            'processed',
            'cancelled',
            'failed'
        )
    ),
    notes TEXT,
    metadata JSONB DEFAULT '{}',

    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Create indexes
CREATE INDEX idx_refund_requests_customer_id ON refund_requests (customer_id);
CREATE INDEX idx_refund_requests_booking_id ON refund_requests (booking_id);
CREATE INDEX idx_refund_requests_invoice_id ON refund_requests (invoice_id);
CREATE INDEX idx_refund_requests_requested_by ON refund_requests (requested_by);
CREATE INDEX idx_refund_requests_status ON refund_requests (status);
CREATE INDEX idx_refund_requests_approval_level ON refund_requests (
    approval_level, status
);
CREATE INDEX idx_refund_requests_requested_at ON refund_requests (
    requested_at DESC
);

CREATE INDEX idx_refund_approval_history_request_id ON refund_approval_history (
    refund_request_id
);
CREATE INDEX idx_refund_approval_history_employee_id ON refund_approval_history (
    employee_id
);

-- Function: Determine required approval level based on amount
CREATE OR REPLACE FUNCTION calculate_required_approval_level(
    p_refund_amount DECIMAL
)
RETURNS INTEGER AS $$
BEGIN
  IF p_refund_amount < 100 THEN
    RETURN 1; -- Auto-approve or manager
  ELSIF p_refund_amount < 500 THEN
    RETURN 2; -- Manager
  ELSIF p_refund_amount < 1000 THEN
    RETURN 3; -- Senior manager
  ELSE
    RETURN 4; -- Owner/Director
  END IF;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function: Submit refund request
CREATE OR REPLACE FUNCTION submit_refund_request(
    p_customer_id UUID,
    p_booking_id UUID,
    p_invoice_id UUID,
    p_original_amount DECIMAL,
    p_refund_amount DECIMAL,
    p_reason TEXT,
    p_refund_type TEXT,
    p_requested_by UUID,
    p_metadata JSONB DEFAULT '{}'
)
RETURNS UUID AS $$
DECLARE
  v_request_id UUID;
  v_required_level INTEGER;
BEGIN
  -- Calculate required approval level
  v_required_level := calculate_required_approval_level(p_refund_amount);

  -- Insert refund request
  INSERT INTO refund_requests (
    customer_id,
    booking_id,
    invoice_id,
    original_amount,
    refund_amount,
    reason,
    refund_type,
    requested_by,
    status,
    required_approval_level,
    metadata
  ) VALUES (
    p_customer_id,
    p_booking_id,
    p_invoice_id,
    p_original_amount,
    p_refund_amount,
    p_reason,
    p_refund_type,
    p_requested_by,
    'pending',
    v_required_level,
    p_metadata
  )
  RETURNING id INTO v_request_id;

  -- Log submission
  INSERT INTO refund_approval_history (
    refund_request_id,
    employee_id,
    action,
    notes
  ) VALUES (
    v_request_id,
    p_requested_by,
    'submitted',
    'Refund request submitted'
  );

  RETURN v_request_id;
END;
$$ LANGUAGE plpgsql;

-- Function: Approve refund request
CREATE OR REPLACE FUNCTION approve_refund_request(
    p_request_id UUID,
    p_approved_by UUID,
    p_approval_notes TEXT DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
  v_current_level INTEGER;
  v_required_level INTEGER;
BEGIN
  -- Get current levels
  SELECT approval_level, required_approval_level
  INTO v_current_level, v_required_level
  FROM refund_requests
  WHERE id = p_request_id AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Refund request not found or not pending';
  END IF;

  -- Update request
  IF v_current_level >= v_required_level THEN
    -- Final approval
    UPDATE refund_requests
    SET
      status = 'approved',
      approved_by = p_approved_by,
      approved_at = NOW(),
      approval_notes = p_approval_notes,
      updated_at = NOW()
    WHERE id = p_request_id;
  ELSE
    -- Intermediate approval
    UPDATE refund_requests
    SET
      approval_level = approval_level + 1,
      updated_at = NOW()
    WHERE id = p_request_id;
  END IF;

  -- Log approval
  INSERT INTO refund_approval_history (
    refund_request_id,
    employee_id,
    action,
    notes
  ) VALUES (
    p_request_id,
    p_approved_by,
    'approved',
    p_approval_notes
  );

  RETURN true;
END;
$$ LANGUAGE plpgsql;

-- Function: Reject refund request
CREATE OR REPLACE FUNCTION reject_refund_request(
    p_request_id UUID,
    p_rejected_by UUID,
    p_rejection_reason TEXT
)
RETURNS BOOLEAN AS $$
BEGIN
  -- Update request
  UPDATE refund_requests
  SET
    status = 'rejected',
    rejected_by = p_rejected_by,
    rejected_at = NOW(),
    rejection_reason = p_rejection_reason,
    updated_at = NOW()
  WHERE id = p_request_id AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Refund request not found or not pending';
  END IF;

  -- Log rejection
  INSERT INTO refund_approval_history (
    refund_request_id,
    employee_id,
    action,
    notes
  ) VALUES (
    p_request_id,
    p_rejected_by,
    'rejected',
    p_rejection_reason
  );

  RETURN true;
END;
$$ LANGUAGE plpgsql;

-- Function: Mark refund as processed
CREATE OR REPLACE FUNCTION mark_refund_processed(
    p_request_id UUID,
    p_processed_by UUID,
    p_stripe_refund_id TEXT DEFAULT NULL,
    p_processing_error TEXT DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
  v_status TEXT;
BEGIN
  v_status := CASE WHEN p_processing_error IS NULL THEN 'processed' ELSE 'failed' END;

  UPDATE refund_requests
  SET
    status = v_status,
    processed_by = p_processed_by,
    processed_at = NOW(),
    stripe_refund_id = p_stripe_refund_id,
    processing_error = p_processing_error,
    updated_at = NOW()
  WHERE id = p_request_id AND status = 'approved';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Refund request not found or not approved';
  END IF;

  -- Log processing
  INSERT INTO refund_approval_history (
    refund_request_id,
    employee_id,
    action,
    notes
  ) VALUES (
    p_request_id,
    p_processed_by,
    CASE WHEN p_processing_error IS NULL THEN 'processed' ELSE 'failed' END,
    COALESCE(p_processing_error, 'Refund processed successfully')
  );

  RETURN true;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_refund_request_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_refund_request_timestamp
BEFORE UPDATE ON refund_requests
FOR EACH ROW
EXECUTE FUNCTION update_refund_request_timestamp();

-- RLS Policies
ALTER TABLE refund_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE refund_approval_history ENABLE ROW LEVEL SECURITY;

-- Employees can view refund requests
CREATE POLICY "Employees can view refund requests"
ON refund_requests FOR SELECT
USING (
    auth.uid() IN (
        SELECT id FROM employees
        WHERE active = TRUE
    )
);

-- Employees can create refund requests
CREATE POLICY "Employees can create refund requests"
ON refund_requests FOR INSERT
WITH CHECK (
    auth.uid() IN (
        SELECT id FROM employees
        WHERE active = TRUE
    )
    AND requested_by = auth.uid()
);

-- Managers can approve/reject (would need role check in real implementation)
CREATE POLICY "Employees can update refund requests"
ON refund_requests FOR UPDATE
USING (
    auth.uid() IN (
        SELECT id FROM employees
        WHERE active = TRUE
    )
);

-- Service role can manage all
CREATE POLICY "Service role can manage refund requests"
ON refund_requests FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role');

CREATE POLICY "Service role can manage approval history"
ON refund_approval_history FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role');

-- Create view with full details
CREATE OR REPLACE VIEW refund_requests_detail AS
SELECT
    r.*,
    c.email AS customer_email,
    c.phone AS customer_phone,
    b.service_category,
    b.scheduled_start AS booking_date,
    i.invoice_number,
    i.total AS invoice_total,
    c.first_name || ' ' || c.last_name AS customer_name,
    req.first_name || ' ' || req.last_name AS requested_by_name,
    app.first_name || ' ' || app.last_name AS approved_by_name,
    rej.first_name || ' ' || rej.last_name AS rejected_by_name,
    proc.first_name || ' ' || proc.last_name AS processed_by_name
FROM refund_requests AS r
INNER JOIN customers AS c ON r.customer_id = c.id
INNER JOIN employees AS req ON r.requested_by = req.id
LEFT JOIN employees AS app ON r.approved_by = app.id
LEFT JOIN employees AS rej ON r.rejected_by = rej.id
LEFT JOIN employees AS proc ON r.processed_by = proc.id
LEFT JOIN bookings AS b ON r.booking_id = b.id
LEFT JOIN invoices AS i ON r.invoice_id = i.id;

-- Comments
COMMENT ON TABLE refund_requests IS 'Refund requests with multi-level approval workflow';
COMMENT ON TABLE refund_approval_history IS 'Audit trail of all refund approval actions';
COMMENT ON FUNCTION calculate_required_approval_level IS 'Determines approval level based on refund amount';
COMMENT ON FUNCTION submit_refund_request IS 'Submits a new refund request';
COMMENT ON FUNCTION approve_refund_request IS 'Approves a refund request';
COMMENT ON FUNCTION reject_refund_request IS 'Rejects a refund request';
COMMENT ON FUNCTION mark_refund_processed IS 'Marks refund as processed or failed';
