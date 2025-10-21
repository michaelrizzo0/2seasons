-- Migration: Booking Reschedule and Cancellation Features
-- Date: 2024-10-14
-- Purpose: Add columns and functions for booking reschedule/cancel with refund processing

-- ============================================================================
-- ADD COLUMNS TO BOOKINGS TABLE
-- ============================================================================

-- Cancellation fields
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS cancellation_reason TEXT,
ADD COLUMN IF NOT EXISTS cancelled_by_customer_id UUID REFERENCES customers (
    id
),
ADD COLUMN IF NOT EXISTS refund_amount DECIMAL(10, 2),
ADD COLUMN IF NOT EXISTS refund_processed BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS refund_processed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS deposit_paid DECIMAL(10, 2) DEFAULT 0.00;

-- Reschedule tracking
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS reschedule_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_rescheduled_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS original_scheduled_start TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS original_scheduled_end TIMESTAMPTZ;

-- Payment tracking (for deposits/refunds)
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS stripe_payment_intent_id VARCHAR(255),
ADD COLUMN IF NOT EXISTS stripe_refund_id VARCHAR(255);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_bookings_cancelled_by_customer
ON bookings (cancelled_by_customer_id)
WHERE cancelled_by_customer_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_bookings_refund_processed
ON bookings (refund_processed)
WHERE refund_processed = FALSE AND refund_amount IS NOT NULL;

-- ============================================================================
-- CREATE AUDIT LOG TABLE FOR BOOKING CHANGES
-- ============================================================================

CREATE TABLE IF NOT EXISTS booking_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
    action VARCHAR(50) NOT NULL CHECK (
        action IN (
            'created', 'rescheduled', 'cancelled', 'completed', 'status_changed'
        )
    ),
    performed_by_type VARCHAR(20) NOT NULL CHECK (
        performed_by_type IN ('customer', 'employee', 'system')
    ),
    performed_by_id UUID,
    old_values JSONB,
    new_values JSONB,
    reason TEXT,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_booking_audit_log_booking_id ON booking_audit_log (
    booking_id
);
CREATE INDEX IF NOT EXISTS idx_booking_audit_log_action ON booking_audit_log (
    action
);
CREATE INDEX IF NOT EXISTS idx_booking_audit_log_created_at ON booking_audit_log (
    created_at DESC
);

COMMENT ON TABLE booking_audit_log IS 'Tracks all changes to bookings for compliance and customer support';

-- ============================================================================
-- FUNCTION: Calculate Refund Amount Based on Cancellation Policy
-- ============================================================================

CREATE OR REPLACE FUNCTION calculate_booking_refund(
    p_booking_id UUID
)
RETURNS TABLE (
    refund_amount DECIMAL(10, 2),
    cancellation_fee DECIMAL(10, 2),
    policy_applied VARCHAR(50),
    hours_until_booking DECIMAL(10, 2)
) AS $$
DECLARE
  v_booking RECORD;
  v_hours_until DECIMAL(10,2);
  v_deposit DECIMAL(10,2);
  v_refund DECIMAL(10,2);
  v_fee DECIMAL(10,2);
  v_policy VARCHAR(50);
BEGIN
  -- Get booking details
  SELECT b.scheduled_start, b.deposit_paid, b.estimated_cost
  INTO v_booking
  FROM bookings b
  WHERE b.id = p_booking_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;

  -- Calculate hours until booking
  v_hours_until := EXTRACT(EPOCH FROM (v_booking.scheduled_start - NOW())) / 3600;
  v_deposit := COALESCE(v_booking.deposit_paid, 0);

  -- Apply cancellation policy
  IF v_hours_until > 24 THEN
    -- More than 24 hours: Full refund
    v_refund := v_deposit;
    v_fee := 0;
    v_policy := 'full_refund';
  ELSIF v_hours_until > 2 THEN
    -- Between 2-24 hours: $50 cancellation fee
    v_refund := GREATEST(v_deposit - 50, 0);
    v_fee := LEAST(50, v_deposit);
    v_policy := 'cancellation_fee';
  ELSE
    -- Less than 2 hours: No refund
    v_refund := 0;
    v_fee := v_deposit;
    v_policy := 'no_refund';
  END IF;

  -- Return results
  RETURN QUERY SELECT v_refund, v_fee, v_policy, v_hours_until;
END;
$$ LANGUAGE plpgsql STABLE;

COMMENT ON FUNCTION calculate_booking_refund IS 'Calculates refund amount based on 24-hour cancellation policy';

-- ============================================================================
-- FUNCTION: Check Technician Availability for Reschedule
-- ============================================================================

CREATE OR REPLACE FUNCTION check_reschedule_availability(
    p_booking_id UUID,
    p_new_start TIMESTAMPTZ,
    p_new_end TIMESTAMPTZ
)
RETURNS TABLE (
    is_available BOOLEAN,
    conflict_count INTEGER,
    conflicting_bookings UUID []
) AS $$
DECLARE
  v_tech_id UUID;
  v_conflict_count INTEGER;
  v_conflicts UUID[];
BEGIN
  -- Get primary technician from booking
  SELECT primary_tech_id INTO v_tech_id
  FROM bookings
  WHERE id = p_booking_id;

  IF v_tech_id IS NULL THEN
    -- No tech assigned yet, assume available
    RETURN QUERY SELECT TRUE, 0, ARRAY[]::UUID[];
    RETURN;
  END IF;

  -- Check for conflicting bookings (excluding current booking)
  SELECT
    COUNT(*)::INTEGER,
    ARRAY_AGG(id)
  INTO v_conflict_count, v_conflicts
  FROM bookings
  WHERE id != p_booking_id
    AND primary_tech_id = v_tech_id
    AND status NOT IN ('cancelled', 'completed')
    AND (scheduled_start, scheduled_end) OVERLAPS (p_new_start, p_new_end);

  -- Return availability status
  RETURN QUERY SELECT
    (v_conflict_count = 0),
    v_conflict_count,
    COALESCE(v_conflicts, ARRAY[]::UUID[]);
END;
$$ LANGUAGE plpgsql STABLE;

COMMENT ON FUNCTION check_reschedule_availability IS 'Checks if reschedule time slot is available for assigned technician';

-- ============================================================================
-- FUNCTION: Get Alternate Time Slots for Reschedule
-- ============================================================================

CREATE OR REPLACE FUNCTION get_alternate_time_slots(
    p_booking_id UUID,
    p_preferred_date DATE,
    p_duration_minutes INTEGER DEFAULT 120
)
RETURNS TABLE (
    slot_start TIMESTAMPTZ,
    slot_end TIMESTAMPTZ,
    tech_id UUID,
    tech_name TEXT
) AS $$
DECLARE
  v_booking RECORD;
  v_slot_start TIMESTAMPTZ;
  v_slot_end TIMESTAMPTZ;
  v_hour INTEGER;
BEGIN
  -- Get booking details
  SELECT
    b.service_category,
    b.primary_tech_id,
    t.first_name || ' ' || t.last_name as tech_name
  INTO v_booking
  FROM bookings b
  LEFT JOIN technicians t ON t.id = b.primary_tech_id
  WHERE b.id = p_booking_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;

  -- Generate time slots for the preferred date (8 AM to 5 PM)
  FOR v_hour IN 8..16 LOOP
    v_slot_start := p_preferred_date + (v_hour || ' hours')::INTERVAL;
    v_slot_end := v_slot_start + (p_duration_minutes || ' minutes')::INTERVAL;

    -- Check if slot is available
    IF NOT EXISTS (
      SELECT 1 FROM bookings
      WHERE id != p_booking_id
        AND primary_tech_id = v_booking.primary_tech_id
        AND status NOT IN ('cancelled', 'completed')
        AND (scheduled_start, scheduled_end) OVERLAPS (v_slot_start, v_slot_end)
    ) THEN
      -- Return available slot
      RETURN QUERY SELECT
        v_slot_start,
        v_slot_end,
        v_booking.primary_tech_id,
        v_booking.tech_name;
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql STABLE;

COMMENT ON FUNCTION get_alternate_time_slots IS 'Suggests alternate available time slots when reschedule conflicts exist';

-- ============================================================================
-- FUNCTION: Process Booking Cancellation
-- ============================================================================

CREATE OR REPLACE FUNCTION process_booking_cancellation(
    p_booking_id UUID,
    p_customer_id UUID,
    p_reason TEXT DEFAULT NULL,
    p_ip_address INET DEFAULT NULL
)
RETURNS TABLE (
    success BOOLEAN,
    refund_amount DECIMAL(10, 2),
    policy_applied VARCHAR(50),
    message TEXT
) AS $$
DECLARE
  v_booking RECORD;
  v_refund_calc RECORD;
  v_hours_until DECIMAL(10,2);
BEGIN
  -- Get booking details
  SELECT * INTO v_booking
  FROM bookings
  WHERE id = p_booking_id
    AND customer_id = p_customer_id
    AND status NOT IN ('cancelled', 'completed');

  IF NOT FOUND THEN
    RETURN QUERY SELECT FALSE, 0.00, 'error', 'Booking not found or cannot be cancelled';
    RETURN;
  END IF;

  -- Calculate refund
  SELECT * INTO v_refund_calc
  FROM calculate_booking_refund(p_booking_id);

  -- Update booking status
  UPDATE bookings SET
    status = 'cancelled',
    cancelled_at = NOW(),
    cancelled_by = p_customer_id::TEXT,
    cancelled_by_customer_id = p_customer_id,
    cancellation_reason = p_reason,
    refund_amount = v_refund_calc.refund_amount,
    refund_processed = FALSE,
    updated_at = NOW()
  WHERE id = p_booking_id;

  -- Create audit log entry
  INSERT INTO booking_audit_log (
    booking_id,
    action,
    performed_by_type,
    performed_by_id,
    old_values,
    new_values,
    reason,
    ip_address
  ) VALUES (
    p_booking_id,
    'cancelled',
    'customer',
    p_customer_id,
    jsonb_build_object('status', v_booking.status),
    jsonb_build_object('status', 'cancelled', 'refund_amount', v_refund_calc.refund_amount),
    p_reason,
    p_ip_address
  );

  -- Return success with refund details
  RETURN QUERY SELECT
    TRUE,
    v_refund_calc.refund_amount,
    v_refund_calc.policy_applied,
    CASE
      WHEN v_refund_calc.policy_applied = 'full_refund' THEN
        'Booking cancelled. Full refund of $' || v_refund_calc.refund_amount || ' will be processed.'
      WHEN v_refund_calc.policy_applied = 'cancellation_fee' THEN
        'Booking cancelled. Refund of $' || v_refund_calc.refund_amount || ' (after $50 cancellation fee) will be processed.'
      ELSE
        'Booking cancelled. No refund available due to late cancellation (less than 2 hours notice).'
    END;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION process_booking_cancellation IS 'Processes booking cancellation with automatic refund calculation';

-- ============================================================================
-- FUNCTION: Process Booking Reschedule
-- ============================================================================

CREATE OR REPLACE FUNCTION process_booking_reschedule(
    p_booking_id UUID,
    p_customer_id UUID,
    p_new_start TIMESTAMPTZ,
    p_new_end TIMESTAMPTZ,
    p_reason TEXT DEFAULT NULL,
    p_ip_address INET DEFAULT NULL
)
RETURNS TABLE (
    success BOOLEAN,
    message TEXT,
    conflicts INTEGER
) AS $$
DECLARE
  v_booking RECORD;
  v_availability RECORD;
  v_hours_until DECIMAL(10,2);
  v_reschedule_allowed BOOLEAN;
BEGIN
  -- Get booking details
  SELECT * INTO v_booking
  FROM bookings
  WHERE id = p_booking_id
    AND customer_id = p_customer_id
    AND status NOT IN ('cancelled', 'completed');

  IF NOT FOUND THEN
    RETURN QUERY SELECT FALSE, 'Booking not found or cannot be rescheduled', 0;
    RETURN;
  END IF;

  -- Check 24-hour policy
  v_hours_until := EXTRACT(EPOCH FROM (v_booking.scheduled_start - NOW())) / 3600;
  v_reschedule_allowed := v_hours_until > 24;

  IF NOT v_reschedule_allowed THEN
    RETURN QUERY SELECT FALSE, 'Reschedule requires 24 hours notice. Please contact us for assistance.', 0;
    RETURN;
  END IF;

  -- Check availability
  SELECT * INTO v_availability
  FROM check_reschedule_availability(p_booking_id, p_new_start, p_new_end);

  IF NOT v_availability.is_available THEN
    RETURN QUERY SELECT
      FALSE,
      'Selected time slot is not available. Found ' || v_availability.conflict_count || ' conflicting booking(s).',
      v_availability.conflict_count;
    RETURN;
  END IF;

  -- Store original times if first reschedule
  IF v_booking.reschedule_count = 0 THEN
    UPDATE bookings SET
      original_scheduled_start = v_booking.scheduled_start,
      original_scheduled_end = v_booking.scheduled_end
    WHERE id = p_booking_id;
  END IF;

  -- Update booking with new schedule
  UPDATE bookings SET
    scheduled_start = p_new_start,
    scheduled_end = p_new_end,
    reschedule_count = reschedule_count + 1,
    last_rescheduled_at = NOW(),
    updated_at = NOW()
  WHERE id = p_booking_id;

  -- Create audit log entry
  INSERT INTO booking_audit_log (
    booking_id,
    action,
    performed_by_type,
    performed_by_id,
    old_values,
    new_values,
    reason,
    ip_address
  ) VALUES (
    p_booking_id,
    'rescheduled',
    'customer',
    p_customer_id,
    jsonb_build_object(
      'scheduled_start', v_booking.scheduled_start,
      'scheduled_end', v_booking.scheduled_end
    ),
    jsonb_build_object(
      'scheduled_start', p_new_start,
      'scheduled_end', p_new_end
    ),
    p_reason,
    p_ip_address
  );

  RETURN QUERY SELECT TRUE, 'Booking successfully rescheduled', 0;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION process_booking_reschedule IS 'Processes booking reschedule with availability checking and audit logging';

-- ============================================================================
-- VIEWS FOR REPORTING
-- ============================================================================

-- View: Recent Cancellations
CREATE OR REPLACE VIEW recent_cancellations AS
SELECT
    b.id,
    b.customer_id,
    c.email AS customer_email,
    b.service_category,
    b.scheduled_start,
    b.cancelled_at,
    b.cancellation_reason,
    b.refund_amount,
    b.refund_processed,
    c.first_name || ' ' || c.last_name AS customer_name,
    extract(EPOCH FROM (b.cancelled_at - b.created_at))
    / 3600 AS hours_before_cancellation
FROM bookings AS b
INNER JOIN customers AS c ON b.customer_id = c.id
WHERE
    b.status = 'cancelled'
    AND b.cancelled_at > now() - INTERVAL '30 days'
ORDER BY b.cancelled_at DESC;

COMMENT ON VIEW recent_cancellations IS 'Recent booking cancellations for analysis and refund processing';

-- View: Reschedule History
CREATE OR REPLACE VIEW reschedule_history AS
SELECT
    b.id AS booking_id,
    b.customer_id,
    b.service_category,
    b.original_scheduled_start,
    b.scheduled_start AS current_scheduled_start,
    b.reschedule_count,
    b.last_rescheduled_at,
    bal.reason AS last_reschedule_reason,
    c.first_name || ' ' || c.last_name AS customer_name
FROM bookings AS b
INNER JOIN customers AS c ON b.customer_id = c.id
LEFT JOIN LATERAL (
    SELECT
        booking_audit_log.reason,
        booking_audit_log.created_at
    FROM booking_audit_log
    WHERE
        booking_audit_log.booking_id = b.id
        AND booking_audit_log.action = 'rescheduled'
    ORDER BY booking_audit_log.created_at DESC
    LIMIT 1
) AS bal ON TRUE
WHERE b.reschedule_count > 0
ORDER BY b.last_rescheduled_at DESC;

COMMENT ON VIEW reschedule_history IS 'Tracks booking reschedule patterns for analysis';

-- ============================================================================
-- COMPLETION LOG
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Booking Reschedule/Cancel Migration Complete';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Added Features:';
  RAISE NOTICE '  ✓ Cancellation and refund tracking columns';
  RAISE NOTICE '  ✓ Reschedule tracking columns';
  RAISE NOTICE '  ✓ Booking audit log table';
  RAISE NOTICE '  ✓ Refund calculation function (24h policy)';
  RAISE NOTICE '  ✓ Availability checking for reschedules';
  RAISE NOTICE '  ✓ Alternate time slot suggestions';
  RAISE NOTICE '  ✓ Cancellation processing function';
  RAISE NOTICE '  ✓ Reschedule processing function';
  RAISE NOTICE '  ✓ Reporting views';
  RAISE NOTICE '========================================';
END $$;
