-- =====================================================
-- Customer Portal System
-- Version 6.0 Feature Addition
-- =====================================================

-- Customer authentication and sessions
CREATE TABLE IF NOT EXISTS customer_portal_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    is_email_verified BOOLEAN DEFAULT false,
    verification_token TEXT,
    reset_token TEXT,
    reset_token_expires_at TIMESTAMPTZ,
    last_login_at TIMESTAMPTZ,
    login_count INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Customer portal sessions
CREATE TABLE IF NOT EXISTS customer_portal_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES customer_portal_users (
        id
    ) ON DELETE CASCADE,
    session_token TEXT NOT NULL UNIQUE,
    ip_address INET,
    user_agent TEXT,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Customer service requests (from portal)
CREATE TABLE IF NOT EXISTS customer_service_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    portal_user_id UUID REFERENCES customer_portal_users (id),
    request_type TEXT NOT NULL CHECK (request_type IN (
        'maintenance',
        'repair',
        'installation',
        'emergency',
        'quote',
        'question'
    )),
    priority TEXT DEFAULT 'normal' CHECK (
        priority IN ('low', 'normal', 'high', 'emergency')
    ),
    status TEXT DEFAULT 'pending' CHECK (status IN (
        'pending',
        'reviewing',
        'scheduled',
        'in_progress',
        'completed',
        'cancelled'
    )),
    title TEXT NOT NULL,
    description TEXT,
    equipment_id UUID REFERENCES customer_equipment (id),
    address_id UUID REFERENCES addresses (id),
    preferred_date DATE,
    preferred_time_slot TEXT, -- morning, afternoon, evening
    assigned_to UUID REFERENCES employees (id),
    scheduled_booking_id UUID REFERENCES bookings (id),
    internal_notes TEXT, -- staff notes, not visible to customer
    customer_visible_notes TEXT, -- updates visible to customer
    photos JSONB DEFAULT '[]'::JSONB, -- array of photo URLs
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    completed_at TIMESTAMPTZ
);

-- Customer service request messages (chat/thread)
CREATE TABLE IF NOT EXISTS customer_service_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID NOT NULL REFERENCES customer_service_requests (
        id
    ) ON DELETE CASCADE,
    sender_type TEXT NOT NULL CHECK (sender_type IN ('customer', 'employee')),
    sender_id UUID NOT NULL, -- portal_user_id or employee_id
    message TEXT NOT NULL,
    attachments JSONB DEFAULT '[]'::JSONB,
    is_internal BOOLEAN DEFAULT false, -- internal staff messages
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Customer document storage
CREATE TABLE IF NOT EXISTS customer_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    document_type TEXT NOT NULL CHECK (document_type IN (
        'invoice',
        'estimate',
        'contract',
        'warranty',
        'manual',
        'report',
        'photo',
        'other'
    )),
    title TEXT NOT NULL,
    description TEXT,
    file_url TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_size INTEGER, -- bytes
    mime_type TEXT,
    related_booking_id UUID REFERENCES bookings (id),
    related_invoice_id UUID REFERENCES invoices (id),
    related_equipment_id UUID REFERENCES customer_equipment (id),
    uploaded_by UUID REFERENCES employees (id),
    is_visible_to_customer BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Customer notifications/alerts
CREATE TABLE IF NOT EXISTS customer_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    portal_user_id UUID REFERENCES customer_portal_users (id),
    notification_type TEXT NOT NULL CHECK (notification_type IN (
        'appointment_reminder',
        'appointment_confirmed',
        'appointment_rescheduled',
        'technician_on_way',
        'service_completed',
        'invoice_ready',
        'payment_received',
        'maintenance_due',
        'warranty_expiring',
        'quote_ready',
        'message_received',
        'request_update', 'system'
    )),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    link_url TEXT, -- deep link to specific page
    related_booking_id UUID REFERENCES bookings (id),
    related_invoice_id UUID REFERENCES invoices (id),
    related_request_id UUID REFERENCES customer_service_requests (id),
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMPTZ,
    sent_via_email BOOLEAN DEFAULT false,
    sent_via_sms BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Customer payment methods (tokenized)
CREATE TABLE IF NOT EXISTS customer_payment_methods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    portal_user_id UUID REFERENCES customer_portal_users (id),
    payment_type TEXT NOT NULL CHECK (payment_type IN ('card', 'bank_account')),
    stripe_payment_method_id TEXT, -- Stripe token
    last_four TEXT,
    brand TEXT, -- Visa, Mastercard, etc
    exp_month INTEGER,
    exp_year INTEGER,
    is_default BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Customer preferences
CREATE TABLE IF NOT EXISTS customer_portal_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    portal_user_id UUID NOT NULL UNIQUE REFERENCES customer_portal_users (
        id
    ) ON DELETE CASCADE,
    email_notifications BOOLEAN DEFAULT true,
    sms_notifications BOOLEAN DEFAULT true,
    marketing_emails BOOLEAN DEFAULT false,
    appointment_reminders BOOLEAN DEFAULT true,
    maintenance_reminders BOOLEAN DEFAULT true,
    invoice_notifications BOOLEAN DEFAULT true,
    payment_confirmations BOOLEAN DEFAULT true,
    preferred_contact_method TEXT DEFAULT 'email' CHECK (
        preferred_contact_method IN ('email', 'sms', 'phone', 'portal')
    ),
    theme TEXT DEFAULT 'light' CHECK (theme IN ('light', 'dark', 'system')),
    language TEXT DEFAULT 'en',
    timezone TEXT DEFAULT 'America/New_York',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Customer equipment maintenance schedules
CREATE TABLE IF NOT EXISTS customer_maintenance_schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    equipment_id UUID NOT NULL REFERENCES customer_equipment (
        id
    ) ON DELETE CASCADE,
    maintenance_type TEXT NOT NULL CHECK (maintenance_type IN (
        'seasonal_tune_up',
        'filter_change',
        'inspection',
        'cleaning',
        'safety_check'
    )),
    frequency_months INTEGER NOT NULL DEFAULT 6, -- 6=semi-annual, 12=annual
    last_service_date DATE,
    next_service_date DATE NOT NULL,
    is_active BOOLEAN DEFAULT true,
    auto_schedule BOOLEAN DEFAULT false, -- automatically create bookings
    reminder_days_before INTEGER DEFAULT 14,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Customer reviews and feedback
CREATE TABLE IF NOT EXISTS customer_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    portal_user_id UUID REFERENCES customer_portal_users (id),
    booking_id UUID REFERENCES bookings (id),
    work_order_id UUID REFERENCES work_history (id),
    technician_id UUID REFERENCES employees (id),
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    title TEXT,
    comment TEXT,
    would_recommend BOOLEAN,
    service_quality_rating INTEGER CHECK (
        service_quality_rating >= 1 AND service_quality_rating <= 5
    ),
    communication_rating INTEGER CHECK (
        communication_rating >= 1 AND communication_rating <= 5
    ),
    timeliness_rating INTEGER CHECK (
        timeliness_rating >= 1 AND timeliness_rating <= 5
    ),
    is_published BOOLEAN DEFAULT false, -- for public testimonials
    is_verified BOOLEAN DEFAULT false, -- verified customer
    response_from_company TEXT,
    response_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_customer_portal_users_customer_id ON customer_portal_users (
    customer_id
);
CREATE INDEX IF NOT EXISTS idx_customer_portal_users_email ON customer_portal_users (
    email
);
CREATE INDEX IF NOT EXISTS idx_customer_portal_sessions_user_id ON customer_portal_sessions (
    user_id
);
CREATE INDEX IF NOT EXISTS idx_customer_portal_sessions_token ON customer_portal_sessions (
    session_token
);
CREATE INDEX IF NOT EXISTS idx_customer_portal_sessions_expires ON customer_portal_sessions (
    expires_at
);
CREATE INDEX IF NOT EXISTS idx_service_requests_customer_id ON customer_service_requests (
    customer_id
);
CREATE INDEX IF NOT EXISTS idx_service_requests_status ON customer_service_requests (
    status
);
CREATE INDEX IF NOT EXISTS idx_service_requests_assigned_to ON customer_service_requests (
    assigned_to
);
CREATE INDEX IF NOT EXISTS idx_service_messages_request_id ON customer_service_messages (
    request_id
);
CREATE INDEX IF NOT EXISTS idx_customer_documents_customer_id ON customer_documents (
    customer_id
);
CREATE INDEX IF NOT EXISTS idx_customer_notifications_customer_id ON customer_notifications (
    customer_id
);
CREATE INDEX IF NOT EXISTS idx_customer_notifications_portal_user_id ON customer_notifications (
    portal_user_id
);
CREATE INDEX IF NOT EXISTS idx_customer_notifications_is_read ON customer_notifications (
    is_read
);
CREATE INDEX IF NOT EXISTS idx_payment_methods_customer_id ON customer_payment_methods (
    customer_id
);
CREATE INDEX IF NOT EXISTS idx_maintenance_schedules_customer_id ON customer_maintenance_schedules (
    customer_id
);
CREATE INDEX IF NOT EXISTS idx_maintenance_schedules_next_service ON customer_maintenance_schedules (
    next_service_date
);
CREATE INDEX IF NOT EXISTS idx_customer_reviews_customer_id ON customer_reviews (
    customer_id
);
CREATE INDEX IF NOT EXISTS idx_customer_reviews_technician_id ON customer_reviews (
    technician_id
);
CREATE INDEX IF NOT EXISTS idx_customer_reviews_is_published ON customer_reviews (
    is_published
);

-- Triggers for updated_at
CREATE OR REPLACE FUNCTION update_customer_portal_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_customer_portal_users_updated_at
BEFORE UPDATE ON customer_portal_users
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_customer_service_requests_updated_at
BEFORE UPDATE ON customer_service_requests
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_customer_documents_updated_at
BEFORE UPDATE ON customer_documents
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_customer_payment_methods_updated_at
BEFORE UPDATE ON customer_payment_methods
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_customer_portal_preferences_updated_at
BEFORE UPDATE ON customer_portal_preferences
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_customer_maintenance_schedules_updated_at
BEFORE UPDATE ON customer_maintenance_schedules
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_customer_reviews_updated_at
BEFORE UPDATE ON customer_reviews
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

-- Auto-create preferences when portal user is created
CREATE OR REPLACE FUNCTION create_customer_portal_preferences()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO customer_portal_preferences (portal_user_id)
  VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER auto_create_customer_portal_preferences
AFTER INSERT ON customer_portal_users
FOR EACH ROW EXECUTE FUNCTION create_customer_portal_preferences();

-- Function to check for upcoming maintenance
CREATE OR REPLACE FUNCTION get_upcoming_maintenance(
    p_customer_id UUID, p_days_ahead INTEGER DEFAULT 30
)
RETURNS TABLE (
    equipment_id UUID,
    equipment_type TEXT,
    maintenance_type TEXT,
    next_service_date DATE,
    days_until_service INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    cms.equipment_id,
    ce.equipment_type,
    cms.maintenance_type,
    cms.next_service_date,
    (cms.next_service_date - CURRENT_DATE) as days_until_service
  FROM customer_maintenance_schedules cms
  JOIN customer_equipment ce ON cms.equipment_id = ce.id
  WHERE cms.customer_id = p_customer_id
    AND cms.is_active = true
    AND cms.next_service_date <= (CURRENT_DATE + p_days_ahead)
  ORDER BY cms.next_service_date ASC;
END;
$$ LANGUAGE plpgsql;

-- Function to get customer portal dashboard stats
CREATE OR REPLACE FUNCTION get_customer_dashboard_stats(p_customer_id UUID)
RETURNS JSON AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'upcoming_appointments', (
      SELECT COUNT(*) FROM bookings
      WHERE customer_id = p_customer_id
        AND status != 'cancelled'
        AND scheduled_at > NOW()
    ),
    'pending_requests', (
      SELECT COUNT(*) FROM customer_service_requests
      WHERE customer_id = p_customer_id
        AND status IN ('pending', 'reviewing', 'scheduled')
    ),
    'unread_notifications', (
      SELECT COUNT(*) FROM customer_notifications
      WHERE customer_id = p_customer_id
        AND is_read = false
    ),
    'equipment_count', (
      SELECT COUNT(*) FROM customer_equipment
      WHERE customer_id = p_customer_id
    ),
    'upcoming_maintenance', (
      SELECT COUNT(*) FROM customer_maintenance_schedules
      WHERE customer_id = p_customer_id
        AND is_active = true
        AND next_service_date <= (CURRENT_DATE + 30)
    ),
    'unpaid_invoices', (
      SELECT COUNT(*) FROM invoices
      WHERE customer_id = p_customer_id
        AND status IN ('unpaid', 'partial', 'overdue')
    ),
    'total_owed', (
      SELECT COALESCE(SUM(total - amount_paid), 0) FROM invoices
      WHERE customer_id = p_customer_id
        AND status IN ('unpaid', 'partial', 'overdue')
    )
  ) INTO result;

  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Comments for documentation
COMMENT ON TABLE customer_portal_users IS 'Customer authentication for self-service portal';
COMMENT ON TABLE customer_service_requests IS 'Service requests submitted through customer portal';
COMMENT ON TABLE customer_service_messages IS 'Chat/message thread for service requests';
COMMENT ON TABLE customer_documents IS 'Customer documents (invoices, warranties, manuals, etc)';
COMMENT ON TABLE customer_notifications IS 'In-app notifications for customers';
COMMENT ON TABLE customer_payment_methods IS 'Saved payment methods (tokenized via Stripe)';
COMMENT ON TABLE customer_portal_preferences IS 'Customer notification and UI preferences';
COMMENT ON TABLE customer_maintenance_schedules IS 'Automated maintenance scheduling';
COMMENT ON TABLE customer_reviews IS 'Customer feedback and reviews';
