-- Customer Portal Database Migration
-- Created: 2025-10-13
-- Purpose: Create tables and relationships for customer-facing portal

-- =====================================================
-- 1. CUSTOMER ACCOUNTS (Authentication and profile)
-- =====================================================
CREATE TABLE IF NOT EXISTS customer_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES clients (id) ON DELETE CASCADE,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    email_verified BOOLEAN DEFAULT FALSE,
    email_verification_token VARCHAR(255),
    email_verification_expires TIMESTAMP,
    reset_password_token VARCHAR(255),
    reset_password_expires TIMESTAMP,
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_customer_accounts_client_id ON customer_accounts (
    client_id
);
CREATE INDEX IF NOT EXISTS idx_customer_accounts_email ON customer_accounts (
    email
);
CREATE INDEX IF NOT EXISTS idx_customer_accounts_verification_token ON customer_accounts (
    email_verification_token
) WHERE email_verification_token IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_customer_accounts_reset_token ON customer_accounts (
    reset_password_token
) WHERE reset_password_token IS NOT NULL;

COMMENT ON TABLE customer_accounts IS 'Customer authentication accounts linked to client records';

-- =====================================================
-- 2. SERVICE REQUESTS (Service booking requests)
-- =====================================================
CREATE TABLE IF NOT EXISTS service_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customer_accounts (
        id
    ) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES clients (id),
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    priority VARCHAR(20) CHECK (
        priority IN ('low', 'medium', 'high', 'emergency')
    ) NOT NULL,
    status VARCHAR(30) CHECK (
        status IN (
            'submitted',
            'assigned',
            'scheduled',
            'in-progress',
            'completed',
            'cancelled'
        )
    ) DEFAULT 'submitted',
    category VARCHAR(30) CHECK (
        category IN (
            'heating',
            'cooling',
            'maintenance',
            'repair',
            'installation',
            'emergency',
            'other'
        )
    ),
    preferred_date DATE,
    preferred_time VARCHAR(20),
    assigned_to UUID REFERENCES employees (id),
    scheduled_appointment_id UUID REFERENCES appointments (id),
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now(),
    completed_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_service_requests_customer_id ON service_requests (
    customer_id
);
CREATE INDEX IF NOT EXISTS idx_service_requests_client_id ON service_requests (
    client_id
);
CREATE INDEX IF NOT EXISTS idx_service_requests_status ON service_requests (
    status
);
CREATE INDEX IF NOT EXISTS idx_service_requests_assigned_to ON service_requests (
    assigned_to
) WHERE assigned_to IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_service_requests_created_at ON service_requests (
    created_at DESC
);
CREATE INDEX IF NOT EXISTS idx_service_requests_priority ON service_requests (
    priority
);

COMMENT ON TABLE service_requests IS 'Customer-submitted service requests from the portal';

-- =====================================================
-- 3. SERVICE REQUEST MESSAGES (Communication thread)
-- =====================================================
CREATE TABLE IF NOT EXISTS service_request_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID NOT NULL REFERENCES service_requests (id) ON DELETE CASCADE,
    sender_type VARCHAR(20) CHECK (
        sender_type IN ('customer', 'employee')
    ) NOT NULL,
    sender_id UUID NOT NULL,
    sender_name VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_service_request_messages_request_id ON service_request_messages (
    request_id
);
CREATE INDEX IF NOT EXISTS idx_service_request_messages_created_at ON service_request_messages (
    created_at
);

COMMENT ON TABLE service_request_messages IS 'Message threads between customers and staff on service requests';

-- =====================================================
-- 4. SERVICE REQUEST ATTACHMENTS (Photo uploads)
-- =====================================================
CREATE TABLE IF NOT EXISTS service_request_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID NOT NULL REFERENCES service_requests (id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    file_url TEXT NOT NULL,
    file_type VARCHAR(100),
    file_size BIGINT,
    uploaded_by UUID NOT NULL REFERENCES customer_accounts (id),
    created_at TIMESTAMP DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_service_request_attachments_request_id ON service_request_attachments (
    request_id
);

COMMENT ON TABLE service_request_attachments IS 'Photos and files attached to service requests';

-- =====================================================
-- 5. CUSTOMER NOTIFICATIONS (In-app notifications)
-- =====================================================
CREATE TABLE IF NOT EXISTS customer_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customer_accounts (
        id
    ) ON DELETE CASCADE,
    type VARCHAR(30) CHECK (
        type IN (
            'appointment',
            'invoice',
            'payment',
            'service_request',
            'system',
            'review_request'
        )
    ),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    action_url TEXT,
    created_at TIMESTAMP DEFAULT now(),
    read_at TIMESTAMP
);

-- Add missing columns if table exists
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'customer_notifications') THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customer_notifications' AND column_name = 'is_read') THEN
      ALTER TABLE customer_notifications ADD COLUMN is_read BOOLEAN DEFAULT FALSE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customer_notifications' AND column_name = 'type') THEN
      ALTER TABLE customer_notifications ADD COLUMN type VARCHAR(30) CHECK (type IN ('appointment', 'invoice', 'payment', 'service_request', 'system', 'review_request'));
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customer_notifications' AND column_name = 'action_url') THEN
      ALTER TABLE customer_notifications ADD COLUMN action_url TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customer_notifications' AND column_name = 'read_at') THEN
      ALTER TABLE customer_notifications ADD COLUMN read_at TIMESTAMP;
    END IF;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_customer_notifications_customer_id ON customer_notifications (
    customer_id
);
CREATE INDEX IF NOT EXISTS idx_customer_notifications_is_read ON customer_notifications (
    is_read
);
CREATE INDEX IF NOT EXISTS idx_customer_notifications_created_at ON customer_notifications (
    created_at DESC
);
CREATE INDEX IF NOT EXISTS idx_customer_notifications_type ON customer_notifications (
    type
);

COMMENT ON TABLE customer_notifications IS 'In-app notifications for customers';

-- =====================================================
-- 6. NOTIFICATION PREFERENCES (Email/SMS settings)
-- =====================================================
CREATE TABLE IF NOT EXISTS notification_preferences (
    customer_id UUID PRIMARY KEY REFERENCES customer_accounts (
        id
    ) ON DELETE CASCADE,
    email_notifications BOOLEAN DEFAULT TRUE,
    sms_notifications BOOLEAN DEFAULT TRUE,
    appointment_reminders BOOLEAN DEFAULT TRUE,
    payment_reminders BOOLEAN DEFAULT TRUE,
    service_updates BOOLEAN DEFAULT TRUE,
    marketing_emails BOOLEAN DEFAULT FALSE,
    updated_at TIMESTAMP DEFAULT now()
);

COMMENT ON TABLE notification_preferences IS 'Customer notification preferences';

-- =====================================================
-- 7. CUSTOMER REVIEWS (Service reviews)
-- =====================================================
CREATE TABLE IF NOT EXISTS customer_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customer_accounts (
        id
    ) ON DELETE CASCADE,
    appointment_id UUID NOT NULL REFERENCES appointments (id),
    technician_id UUID REFERENCES employees (id),
    rating INTEGER CHECK (rating BETWEEN 1 AND 5) NOT NULL,
    title VARCHAR(255),
    comment TEXT,
    would_recommend BOOLEAN,
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now(),
    published BOOLEAN DEFAULT FALSE
);

-- Add missing columns to customer_reviews if table exists
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'customer_reviews') THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customer_reviews' AND column_name = 'appointment_id') THEN
      ALTER TABLE customer_reviews ADD COLUMN appointment_id UUID REFERENCES appointments(id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customer_reviews' AND column_name = 'technician_id') THEN
      ALTER TABLE customer_reviews ADD COLUMN technician_id UUID REFERENCES employees(id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customer_reviews' AND column_name = 'title') THEN
      ALTER TABLE customer_reviews ADD COLUMN title VARCHAR(255);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customer_reviews' AND column_name = 'comment') THEN
      ALTER TABLE customer_reviews ADD COLUMN comment TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customer_reviews' AND column_name = 'would_recommend') THEN
      ALTER TABLE customer_reviews ADD COLUMN would_recommend BOOLEAN;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customer_reviews' AND column_name = 'published') THEN
      ALTER TABLE customer_reviews ADD COLUMN published BOOLEAN DEFAULT FALSE;
    END IF;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_customer_reviews_customer_id ON customer_reviews (
    customer_id
);
CREATE INDEX IF NOT EXISTS idx_customer_reviews_appointment_id ON customer_reviews (
    appointment_id
);
CREATE INDEX IF NOT EXISTS idx_customer_reviews_technician_id ON customer_reviews (
    technician_id
) WHERE technician_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_customer_reviews_published ON customer_reviews (
    published
);
CREATE INDEX IF NOT EXISTS idx_customer_reviews_rating ON customer_reviews (
    rating
);

COMMENT ON TABLE customer_reviews IS 'Customer reviews and ratings for completed services';

-- =====================================================
-- 8. PAYMENT METHODS (Saved cards - Stripe tokens)
-- =====================================================
CREATE TABLE IF NOT EXISTS payment_methods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customer_accounts (
        id
    ) ON DELETE CASCADE,
    stripe_payment_method_id VARCHAR(255) NOT NULL,
    type VARCHAR(20) CHECK (type IN ('card', 'bank_account')) NOT NULL,
    last_four VARCHAR(4),
    brand VARCHAR(50),
    exp_month INTEGER,
    exp_year INTEGER,
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payment_methods_customer_id ON payment_methods (
    customer_id
);
CREATE INDEX IF NOT EXISTS idx_payment_methods_stripe_id ON payment_methods (
    stripe_payment_method_id
);
CREATE INDEX IF NOT EXISTS idx_payment_methods_is_default ON payment_methods (
    is_default
) WHERE is_default
= TRUE;

COMMENT ON TABLE payment_methods IS 'Customer saved payment methods (Stripe tokens)';

-- =====================================================
-- 9. DOCUMENTS (File storage metadata)
-- =====================================================
CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customer_accounts (
        id
    ) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES clients (id),
    type VARCHAR(30) CHECK (
        type IN (
            'invoice',
            'estimate',
            'report',
            'warranty',
            'manual',
            'photo',
            'other'
        )
    ) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    file_name VARCHAR(255) NOT NULL,
    file_url TEXT NOT NULL,
    file_size BIGINT,
    mime_type VARCHAR(100),
    equipment_id UUID REFERENCES equipment (id),
    appointment_id UUID REFERENCES appointments (id),
    invoice_id UUID REFERENCES invoices (id),
    uploaded_by UUID NOT NULL,
    created_at TIMESTAMP DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_documents_customer_id ON documents (customer_id);
CREATE INDEX IF NOT EXISTS idx_documents_client_id ON documents (client_id);
CREATE INDEX IF NOT EXISTS idx_documents_type ON documents (type);
CREATE INDEX IF NOT EXISTS idx_documents_equipment_id ON documents (
    equipment_id
) WHERE equipment_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_documents_appointment_id ON documents (
    appointment_id
) WHERE appointment_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_documents_invoice_id ON documents (
    invoice_id
) WHERE invoice_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_documents_created_at ON documents (
    created_at DESC
);

COMMENT ON TABLE documents IS 'Document metadata for customer files (invoices, reports, warranties, etc.)';

-- =====================================================
-- MODIFY EXISTING TABLES
-- =====================================================

-- Add customer_id to appointments if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'appointments' AND column_name = 'customer_id'
  ) THEN
    ALTER TABLE appointments ADD COLUMN customer_id UUID REFERENCES customer_accounts(id);
    CREATE INDEX IF NOT EXISTS idx_appointments_customer_id ON appointments(customer_id);
  END IF;
END $$;

-- Add service_request_id to appointments if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'appointments' AND column_name = 'service_request_id'
  ) THEN
    ALTER TABLE appointments ADD COLUMN service_request_id UUID REFERENCES service_requests(id);
    CREATE INDEX IF NOT EXISTS idx_appointments_service_request_id ON appointments(service_request_id);
  END IF;
END $$;

-- Add customer_id to invoices if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'customer_id'
  ) THEN
    ALTER TABLE invoices ADD COLUMN customer_id UUID REFERENCES customer_accounts(id);
    CREATE INDEX IF NOT EXISTS idx_invoices_customer_id ON invoices(customer_id);
  END IF;
END $$;

-- =====================================================
-- FUNCTIONS AND TRIGGERS
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
DROP TRIGGER IF EXISTS update_customer_accounts_updated_at ON customer_accounts;
CREATE TRIGGER update_customer_accounts_updated_at
BEFORE UPDATE ON customer_accounts
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_service_requests_updated_at ON service_requests;
CREATE TRIGGER update_service_requests_updated_at
BEFORE UPDATE ON service_requests
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_customer_reviews_updated_at ON customer_reviews;
CREATE TRIGGER update_customer_reviews_updated_at
BEFORE UPDATE ON customer_reviews
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_notification_preferences_updated_at ON notification_preferences;
CREATE TRIGGER update_notification_preferences_updated_at
BEFORE UPDATE ON notification_preferences
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Function to create default notification preferences when customer account is created
CREATE OR REPLACE FUNCTION create_default_notification_preferences()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO notification_preferences (customer_id)
    VALUES (NEW.id)
    ON CONFLICT (customer_id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS create_notification_preferences_trigger ON customer_accounts;
CREATE TRIGGER create_notification_preferences_trigger
AFTER INSERT ON customer_accounts
FOR EACH ROW
EXECUTE FUNCTION create_default_notification_preferences();

-- =====================================================
-- GRANTS (Row Level Security will be configured separately)
-- =====================================================

-- Grant permissions to authenticated role (adjust as needed for your setup)
GRANT ALL ON customer_accounts TO authenticated;
GRANT ALL ON service_requests TO authenticated;
GRANT ALL ON service_request_messages TO authenticated;
GRANT ALL ON service_request_attachments TO authenticated;
GRANT ALL ON customer_notifications TO authenticated;
GRANT ALL ON notification_preferences TO authenticated;
GRANT ALL ON customer_reviews TO authenticated;
GRANT ALL ON payment_methods TO authenticated;
GRANT ALL ON documents TO authenticated;

-- =====================================================
-- VERIFICATION
-- =====================================================

-- Verify all tables were created
DO $$
DECLARE
    table_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO table_count
    FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_name IN (
        'customer_accounts',
        'service_requests',
        'service_request_messages',
        'service_request_attachments',
        'customer_notifications',
        'notification_preferences',
        'customer_reviews',
        'payment_methods',
        'documents'
    );

    IF table_count = 9 THEN
        RAISE NOTICE '✅ All 9 customer portal tables created successfully';
    ELSE
        RAISE WARNING '⚠️  Only % of 9 tables were created', table_count;
    END IF;
END $$;
