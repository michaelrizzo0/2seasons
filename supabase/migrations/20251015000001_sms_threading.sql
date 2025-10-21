-- SMS Threading and Two-way Messaging System
-- Stores SMS messages for two-way conversations between customers and company

-- Create SMS messages table
CREATE TABLE IF NOT EXISTS sms_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Message identification
    twilio_sid TEXT UNIQUE,
    conversation_id UUID, -- Groups messages into conversations

    -- Participants
    from_number TEXT NOT NULL,
    to_number TEXT NOT NULL,
    customer_id UUID REFERENCES customers (id) ON DELETE SET NULL,
    employee_id UUID REFERENCES employees (id) ON DELETE SET NULL,

    -- Message content
    body TEXT NOT NULL,
    media_url TEXT [], -- MMS attachments

    -- Direction and status
    direction TEXT NOT NULL CHECK (direction IN ('inbound', 'outbound')),
    status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN (
        'queued',
        'sending',
        'sent',
        'delivered',
        'undelivered',
        'failed',
        'received'
    )),
    error_code TEXT,
    error_message TEXT,

    -- Context
    booking_id UUID REFERENCES bookings (id) ON DELETE SET NULL,
    invoice_id UUID REFERENCES invoices (id) ON DELETE SET NULL,

    -- Message type/category
    message_type TEXT CHECK (message_type IN (
        'booking_confirmation',
        'booking_reminder',
        'reschedule_notification',
        'cancellation_notification',
        'payment_reminder',
        'dunning',
        'general',
        'customer_reply',
        'automated'
    )),

    -- Delivery tracking
    sent_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    read_at TIMESTAMPTZ,

    -- Cost tracking
    cost DECIMAL(10, 4),
    cost_currency TEXT DEFAULT 'USD',

    -- Automation flags
    is_automated BOOLEAN DEFAULT false,
    requires_response BOOLEAN DEFAULT false,
    response_received BOOLEAN DEFAULT false,

    -- Metadata
    metadata JSONB DEFAULT '{}',

    -- Audit
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Create indexes
CREATE INDEX idx_sms_messages_conversation_id ON sms_messages (conversation_id);
CREATE INDEX idx_sms_messages_customer_id ON sms_messages (customer_id);
CREATE INDEX idx_sms_messages_employee_id ON sms_messages (employee_id);
CREATE INDEX idx_sms_messages_booking_id ON sms_messages (booking_id);
CREATE INDEX idx_sms_messages_invoice_id ON sms_messages (invoice_id);
CREATE INDEX idx_sms_messages_direction ON sms_messages (direction);
CREATE INDEX idx_sms_messages_status ON sms_messages (status);
CREATE INDEX idx_sms_messages_from_to ON sms_messages (from_number, to_number);
CREATE INDEX idx_sms_messages_created_at ON sms_messages (created_at DESC);
CREATE INDEX idx_sms_messages_requires_response ON sms_messages (
    requires_response, response_received
)
WHERE requires_response = true AND response_received = false;

-- Create conversations table (groups related SMS messages)
CREATE TABLE IF NOT EXISTS sms_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Participants
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    customer_phone TEXT NOT NULL,
    company_phone TEXT NOT NULL,

    -- Status
    status TEXT NOT NULL DEFAULT 'active' CHECK (
        status IN ('active', 'closed', 'archived')
    ),

    -- Last activity
    last_message_at TIMESTAMPTZ,
    last_message_direction TEXT CHECK (
        last_message_direction IN ('inbound', 'outbound')
    ),
    last_message_preview TEXT,

    -- Response tracking
    awaiting_response BOOLEAN DEFAULT false,
    assigned_to UUID REFERENCES employees (id) ON DELETE SET NULL,

    -- Context
    booking_id UUID REFERENCES bookings (id) ON DELETE SET NULL,
    invoice_id UUID REFERENCES invoices (id) ON DELETE SET NULL,

    -- Statistics
    message_count INTEGER DEFAULT 0,
    unread_count INTEGER DEFAULT 0,

    -- Metadata
    metadata JSONB DEFAULT '{}',

    -- Audit
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    closed_at TIMESTAMPTZ,

    -- Constraints
    UNIQUE (customer_id, company_phone, status)
);

-- Create indexes for conversations
CREATE INDEX idx_sms_conversations_customer_id ON sms_conversations (
    customer_id
);
CREATE INDEX idx_sms_conversations_status ON sms_conversations (status);
CREATE INDEX idx_sms_conversations_last_message_at ON sms_conversations (
    last_message_at DESC
);
CREATE INDEX idx_sms_conversations_awaiting_response ON sms_conversations (
    awaiting_response
)
WHERE awaiting_response = true;
CREATE INDEX idx_sms_conversations_assigned_to ON sms_conversations (
    assigned_to
);
CREATE INDEX idx_sms_conversations_unread_count ON sms_conversations (
    unread_count
) WHERE unread_count
> 0;

-- Function: Get or create conversation
CREATE OR REPLACE FUNCTION get_or_create_conversation(
    p_customer_id UUID,
    p_customer_phone TEXT,
    p_company_phone TEXT,
    p_booking_id UUID DEFAULT null,
    p_invoice_id UUID DEFAULT null
)
RETURNS UUID AS $$
DECLARE
  v_conversation_id UUID;
BEGIN
  -- Try to find existing active conversation
  SELECT id INTO v_conversation_id
  FROM sms_conversations
  WHERE customer_id = p_customer_id
    AND company_phone = p_company_phone
    AND status = 'active'
  LIMIT 1;

  -- Create new conversation if none exists
  IF v_conversation_id IS NULL THEN
    INSERT INTO sms_conversations (
      customer_id,
      customer_phone,
      company_phone,
      booking_id,
      invoice_id,
      status
    ) VALUES (
      p_customer_id,
      p_customer_phone,
      p_company_phone,
      p_booking_id,
      p_invoice_id,
      'active'
    )
    RETURNING id INTO v_conversation_id;
  END IF;

  RETURN v_conversation_id;
END;
$$ LANGUAGE plpgsql;

-- Function: Update conversation after message
CREATE OR REPLACE FUNCTION update_conversation_after_message()
RETURNS TRIGGER AS $$
BEGIN
  -- Update conversation stats
  UPDATE sms_conversations
  SET
    last_message_at = NEW.created_at,
    last_message_direction = NEW.direction,
    last_message_preview = LEFT(NEW.body, 100),
    message_count = message_count + 1,
    unread_count = CASE
      WHEN NEW.direction = 'inbound' THEN unread_count + 1
      ELSE unread_count
    END,
    awaiting_response = CASE
      WHEN NEW.direction = 'inbound' THEN true
      WHEN NEW.direction = 'outbound' AND NEW.requires_response THEN true
      ELSE false
    END,
    updated_at = NOW()
  WHERE id = NEW.conversation_id;

  -- Mark previous message as responded if this is inbound and previous was outbound with requires_response
  IF NEW.direction = 'inbound' THEN
    UPDATE sms_messages
    SET response_received = true
    WHERE conversation_id = NEW.conversation_id
      AND direction = 'outbound'
      AND requires_response = true
      AND response_received = false
      AND created_at < NEW.created_at;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_conversation_after_message
AFTER INSERT ON sms_messages
FOR EACH ROW
WHEN (new.conversation_id IS NOT null)
EXECUTE FUNCTION update_conversation_after_message();

-- Function: Mark messages as read
CREATE OR REPLACE FUNCTION mark_conversation_read(
    p_conversation_id UUID,
    p_employee_id UUID
)
RETURNS BOOLEAN AS $$
BEGIN
  -- Mark all unread inbound messages as read
  UPDATE sms_messages
  SET
    read_at = NOW(),
    updated_at = NOW()
  WHERE conversation_id = p_conversation_id
    AND direction = 'inbound'
    AND read_at IS NULL;

  -- Reset unread count
  UPDATE sms_conversations
  SET
    unread_count = 0,
    awaiting_response = false,
    updated_at = NOW()
  WHERE id = p_conversation_id;

  RETURN true;
END;
$$ LANGUAGE plpgsql;

-- Function: Close conversation
CREATE OR REPLACE FUNCTION close_conversation(
    p_conversation_id UUID,
    p_employee_id UUID
)
RETURNS BOOLEAN AS $$
BEGIN
  UPDATE sms_conversations
  SET
    status = 'closed',
    closed_at = NOW(),
    awaiting_response = false,
    updated_at = NOW()
  WHERE id = p_conversation_id;

  RETURN true;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_sms_messages_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_sms_messages_timestamp
BEFORE UPDATE ON sms_messages
FOR EACH ROW
EXECUTE FUNCTION update_sms_messages_timestamp();

CREATE TRIGGER trigger_update_sms_conversations_timestamp
BEFORE UPDATE ON sms_conversations
FOR EACH ROW
EXECUTE FUNCTION update_sms_messages_timestamp();

-- RLS Policies for sms_messages
ALTER TABLE sms_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Employees can view all SMS messages"
ON sms_messages FOR SELECT
USING (
    auth.uid() IN (
        SELECT id FROM employees
        WHERE status = 'active'
    )
);

CREATE POLICY "Employees can insert SMS messages"
ON sms_messages FOR INSERT
WITH CHECK (
    auth.uid() IN (
        SELECT id FROM employees
        WHERE status = 'active'
    )
);

CREATE POLICY "Service role can manage all SMS messages"
ON sms_messages FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role');

-- RLS Policies for sms_conversations
ALTER TABLE sms_conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Employees can view all conversations"
ON sms_conversations FOR SELECT
USING (
    auth.uid() IN (
        SELECT id FROM employees
        WHERE status = 'active'
    )
);

CREATE POLICY "Employees can update conversations"
ON sms_conversations FOR UPDATE
USING (
    auth.uid() IN (
        SELECT id FROM employees
        WHERE status = 'active'
    )
);

CREATE POLICY "Service role can manage all conversations"
ON sms_conversations FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role');

-- Create view for conversation list with customer info
CREATE OR REPLACE VIEW sms_conversation_list AS
SELECT
    c.id,
    c.customer_id,
    c.customer_phone,
    c.company_phone,
    c.status,
    c.last_message_at,
    c.last_message_direction,
    c.last_message_preview,
    c.awaiting_response,
    c.assigned_to,
    c.message_count,
    c.unread_count,
    c.booking_id,
    c.invoice_id,
    c.created_at,
    c.updated_at,
    cust.email AS customer_email,
    cust.first_name || ' ' || cust.last_name AS customer_name,
    emp.first_name || ' ' || emp.last_name AS assigned_to_name
FROM sms_conversations AS c
INNER JOIN customers AS cust ON c.customer_id = cust.id
LEFT JOIN employees AS emp ON c.assigned_to = emp.id
ORDER BY c.last_message_at DESC NULLS LAST;

COMMENT ON VIEW sms_conversation_list IS 'Convenient view of SMS conversations with customer details';

-- Comments
COMMENT ON TABLE sms_messages IS 'Stores all SMS messages for two-way conversations';
COMMENT ON TABLE sms_conversations IS 'Groups related SMS messages into conversations';
COMMENT ON FUNCTION get_or_create_conversation IS 'Gets existing or creates new conversation for customer';
COMMENT ON FUNCTION update_conversation_after_message IS 'Updates conversation metadata after new message';
COMMENT ON FUNCTION mark_conversation_read IS 'Marks all messages in conversation as read';
COMMENT ON FUNCTION close_conversation IS 'Closes an active conversation';
