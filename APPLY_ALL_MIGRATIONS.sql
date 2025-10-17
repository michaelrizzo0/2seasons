-- =====================================================
-- APPLY ALL MIGRATIONS IN ORDER
-- Copy this entire file and run in Supabase SQL Editor
-- =====================================================

-- =====================================================
-- MIGRATION 1: Saved Searches (20251015000002)
-- =====================================================

-- Create saved_searches table
CREATE TABLE IF NOT EXISTS saved_searches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Ownership
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,

  -- Search details
  name TEXT NOT NULL,
  description TEXT,

  -- Search configuration
  entity_type TEXT NOT NULL CHECK (entity_type IN (
    'customers',
    'bookings',
    'invoices',
    'service_requests',
    'equipment',
    'employees',
    'dunning',
    'conversations'
  )),

  -- Filter criteria stored as JSONB for flexibility
  filters JSONB NOT NULL DEFAULT '{}',

  -- Sort and pagination
  sort_by TEXT,
  sort_order TEXT CHECK (sort_order IN ('asc', 'desc')),

  -- Visibility
  is_shared BOOLEAN DEFAULT false,
  is_favorite BOOLEAN DEFAULT false,

  -- Usage tracking
  use_count INTEGER DEFAULT 0,
  last_used_at TIMESTAMPTZ,

  -- Metadata
  metadata JSONB DEFAULT '{}',

  -- Audit
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,

  -- Constraints
  CONSTRAINT unique_employee_search_name UNIQUE(employee_id, name)
);

CREATE INDEX idx_saved_searches_employee_id ON saved_searches(employee_id);
CREATE INDEX idx_saved_searches_entity_type ON saved_searches(entity_type);
CREATE INDEX idx_saved_searches_is_shared ON saved_searches(is_shared) WHERE is_shared = true;
CREATE INDEX idx_saved_searches_is_favorite ON saved_searches(is_favorite, employee_id) WHERE is_favorite = true;
CREATE INDEX idx_saved_searches_use_count ON saved_searches(use_count DESC);
CREATE INDEX idx_saved_searches_filters ON saved_searches USING gin(filters);

CREATE OR REPLACE FUNCTION update_saved_search_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_saved_search_timestamp
  BEFORE UPDATE ON saved_searches
  FOR EACH ROW
  EXECUTE FUNCTION update_saved_search_timestamp();

CREATE OR REPLACE FUNCTION increment_search_use_count(p_search_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  UPDATE saved_searches
  SET
    use_count = use_count + 1,
    last_used_at = NOW(),
    updated_at = NOW()
  WHERE id = p_search_id;

  RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_popular_searches(
  p_entity_type TEXT DEFAULT NULL,
  p_limit INTEGER DEFAULT 10
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  description TEXT,
  entity_type TEXT,
  filters JSONB,
  use_count INTEGER,
  is_shared BOOLEAN,
  employee_name TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    s.id,
    s.name,
    s.description,
    s.entity_type,
    s.filters,
    s.use_count,
    s.is_shared,
    e.first_name || ' ' || e.last_name as employee_name
  FROM saved_searches s
  JOIN employees e ON e.id = s.employee_id
  WHERE s.is_shared = true
    AND (p_entity_type IS NULL OR s.entity_type = p_entity_type)
  ORDER BY s.use_count DESC, s.created_at DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

ALTER TABLE saved_searches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Employees can view own and shared searches"
  ON saved_searches FOR SELECT
  USING (
    auth.uid() IN (
      SELECT id FROM employees WHERE active = true
    )
    AND (employee_id = auth.uid() OR is_shared = true)
  );

CREATE POLICY "Employees can create own searches"
  ON saved_searches FOR INSERT
  WITH CHECK (
    auth.uid() IN (
      SELECT id FROM employees WHERE active = true
    )
    AND employee_id = auth.uid()
  );

CREATE POLICY "Employees can update own searches"
  ON saved_searches FOR UPDATE
  USING (
    auth.uid() IN (
      SELECT id FROM employees WHERE active = true
    )
    AND employee_id = auth.uid()
  );

CREATE POLICY "Employees can delete own searches"
  ON saved_searches FOR DELETE
  USING (
    auth.uid() IN (
      SELECT id FROM employees WHERE active = true
    )
    AND employee_id = auth.uid()
  );

CREATE POLICY "Service role can manage all searches"
  ON saved_searches FOR ALL
  USING (auth.jwt()->>'role' = 'service_role');

CREATE OR REPLACE VIEW saved_searches_with_employee AS
SELECT
  s.id,
  s.employee_id,
  s.name,
  s.description,
  s.entity_type,
  s.filters,
  s.sort_by,
  s.sort_order,
  s.is_shared,
  s.is_favorite,
  s.use_count,
  s.last_used_at,
  s.metadata,
  s.created_at,
  s.updated_at,
  e.first_name || ' ' || e.last_name as employee_name,
  e.email as employee_email
FROM saved_searches s
JOIN employees e ON e.id = s.employee_id;

-- Migration 1 Complete
SELECT 'Migration 1: Saved Searches - COMPLETE' as status;

-- =====================================================
-- MIGRATION 2: Refund Approval Workflow (20251015000003)
-- =====================================================

CREATE TABLE IF NOT EXISTS refund_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  original_amount DECIMAL(10, 2) NOT NULL,
  refund_amount DECIMAL(10, 2) NOT NULL,
  reason TEXT NOT NULL,
  refund_type TEXT NOT NULL CHECK (
    refund_type IN ('full', 'partial', 'cancellation', 'service_issue', 'goodwill', 'billing_error', 'other')
  ),
  requested_by UUID NOT NULL REFERENCES employees(id),
  requested_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'approved', 'rejected', 'processed', 'failed', 'cancelled')
  ),
  approval_level INTEGER DEFAULT 1,
  required_approval_level INTEGER DEFAULT 1,
  approved_by UUID REFERENCES employees(id),
  approved_at TIMESTAMPTZ,
  approval_notes TEXT,
  rejected_by UUID REFERENCES employees(id),
  rejected_at TIMESTAMPTZ,
  rejection_reason TEXT,
  processed_by UUID REFERENCES employees(id),
  processed_at TIMESTAMPTZ,
  stripe_refund_id TEXT,
  processing_error TEXT,
  metadata JSONB DEFAULT '{}',
  attachments JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS refund_approval_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  refund_request_id UUID NOT NULL REFERENCES refund_requests(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES employees(id),
  action TEXT NOT NULL CHECK (action IN ('submitted', 'approved', 'rejected', 'processed', 'cancelled', 'failed')),
  notes TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX idx_refund_requests_customer_id ON refund_requests(customer_id);
CREATE INDEX idx_refund_requests_booking_id ON refund_requests(booking_id);
CREATE INDEX idx_refund_requests_invoice_id ON refund_requests(invoice_id);
CREATE INDEX idx_refund_requests_requested_by ON refund_requests(requested_by);
CREATE INDEX idx_refund_requests_status ON refund_requests(status);
CREATE INDEX idx_refund_requests_approval_level ON refund_requests(approval_level, status);
CREATE INDEX idx_refund_requests_requested_at ON refund_requests(requested_at DESC);
CREATE INDEX idx_refund_approval_history_request_id ON refund_approval_history(refund_request_id);
CREATE INDEX idx_refund_approval_history_employee_id ON refund_approval_history(employee_id);

CREATE OR REPLACE FUNCTION calculate_required_approval_level(p_refund_amount DECIMAL)
RETURNS INTEGER AS $$
BEGIN
  IF p_refund_amount < 100 THEN
    RETURN 1;
  ELSIF p_refund_amount < 500 THEN
    RETURN 2;
  ELSIF p_refund_amount < 1000 THEN
    RETURN 3;
  ELSE
    RETURN 4;
  END IF;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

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
  v_required_level := calculate_required_approval_level(p_refund_amount);

  INSERT INTO refund_requests (
    customer_id, booking_id, invoice_id, original_amount, refund_amount,
    reason, refund_type, requested_by, status, required_approval_level, metadata
  ) VALUES (
    p_customer_id, p_booking_id, p_invoice_id, p_original_amount, p_refund_amount,
    p_reason, p_refund_type, p_requested_by, 'pending', v_required_level, p_metadata
  )
  RETURNING id INTO v_request_id;

  INSERT INTO refund_approval_history (refund_request_id, employee_id, action, notes)
  VALUES (v_request_id, p_requested_by, 'submitted', 'Refund request submitted');

  RETURN v_request_id;
END;
$$ LANGUAGE plpgsql;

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
  SELECT approval_level, required_approval_level
  INTO v_current_level, v_required_level
  FROM refund_requests
  WHERE id = p_request_id AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Refund request not found or not pending';
  END IF;

  IF v_current_level >= v_required_level THEN
    UPDATE refund_requests
    SET status = 'approved', approved_by = p_approved_by,
        approved_at = NOW(), approval_notes = p_approval_notes, updated_at = NOW()
    WHERE id = p_request_id;
  ELSE
    UPDATE refund_requests
    SET approval_level = approval_level + 1, updated_at = NOW()
    WHERE id = p_request_id;
  END IF;

  INSERT INTO refund_approval_history (refund_request_id, employee_id, action, notes)
  VALUES (p_request_id, p_approved_by, 'approved', p_approval_notes);

  RETURN true;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION reject_refund_request(
  p_request_id UUID,
  p_rejected_by UUID,
  p_rejection_reason TEXT
)
RETURNS BOOLEAN AS $$
BEGIN
  UPDATE refund_requests
  SET status = 'rejected', rejected_by = p_rejected_by,
      rejected_at = NOW(), rejection_reason = p_rejection_reason, updated_at = NOW()
  WHERE id = p_request_id AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Refund request not found or not pending';
  END IF;

  INSERT INTO refund_approval_history (refund_request_id, employee_id, action, notes)
  VALUES (p_request_id, p_rejected_by, 'rejected', p_rejection_reason);

  RETURN true;
END;
$$ LANGUAGE plpgsql;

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
  SET status = v_status, processed_by = p_processed_by, processed_at = NOW(),
      stripe_refund_id = p_stripe_refund_id, processing_error = p_processing_error, updated_at = NOW()
  WHERE id = p_request_id AND status = 'approved';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Refund request not found or not approved';
  END IF;

  INSERT INTO refund_approval_history (refund_request_id, employee_id, action, notes)
  VALUES (p_request_id, p_processed_by,
    CASE WHEN p_processing_error IS NULL THEN 'processed' ELSE 'failed' END,
    COALESCE(p_processing_error, 'Refund processed successfully'));

  RETURN true;
END;
$$ LANGUAGE plpgsql;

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

ALTER TABLE refund_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE refund_approval_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Employees can view refund requests"
  ON refund_requests FOR SELECT
  USING (auth.uid() IN (SELECT id FROM employees WHERE active = true));

CREATE POLICY "Employees can create refund requests"
  ON refund_requests FOR INSERT
  WITH CHECK (auth.uid() IN (SELECT id FROM employees WHERE active = true) AND requested_by = auth.uid());

CREATE POLICY "Employees can update refund requests"
  ON refund_requests FOR UPDATE
  USING (auth.uid() IN (SELECT id FROM employees WHERE active = true));

CREATE POLICY "Service role can manage refund requests"
  ON refund_requests FOR ALL
  USING (auth.jwt()->>'role' = 'service_role');

CREATE POLICY "Service role can manage approval history"
  ON refund_approval_history FOR ALL
  USING (auth.jwt()->>'role' = 'service_role');

CREATE OR REPLACE VIEW refund_requests_detail AS
SELECT
  r.*,
  c.first_name || ' ' || c.last_name as customer_name,
  c.email as customer_email,
  c.phone as customer_phone,
  req.first_name || ' ' || req.last_name as requested_by_name,
  app.first_name || ' ' || app.last_name as approved_by_name,
  rej.first_name || ' ' || rej.last_name as rejected_by_name,
  proc.first_name || ' ' || proc.last_name as processed_by_name,
  b.service_category,
  b.scheduled_start as booking_date,
  i.invoice_number,
  i.total as invoice_total
FROM refund_requests r
JOIN customers c ON c.id = r.customer_id
JOIN employees req ON req.id = r.requested_by
LEFT JOIN employees app ON app.id = r.approved_by
LEFT JOIN employees rej ON rej.id = r.rejected_by
LEFT JOIN employees proc ON proc.id = r.processed_by
LEFT JOIN bookings b ON b.id = r.booking_id
LEFT JOIN invoices i ON i.id = r.invoice_id;

-- Migration 2 Complete
SELECT 'Migration 2: Refund Approval Workflow - COMPLETE' as status;

-- NOTE: Due to length limits, migrations 3-7 should be run separately
-- Please apply the remaining migrations from their individual files:
-- 3. 20251015000004_subscription_management.sql
-- 4. 20251015000005_email_template_builder.sql
-- 5. 20251015000006_ach_payment_onboarding.sql
-- 6. 20251015000007_offline_job_mode.sql

SELECT 'Migrations 1-2 Applied Successfully!' as final_status;
SELECT 'Please apply migrations 3-7 from individual files' as next_step;
