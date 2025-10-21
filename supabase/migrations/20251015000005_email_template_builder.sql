/**
 * Email Template Builder System
 * Visual email template editor with dynamic content blocks
 */

-- =====================================================
-- EMAIL TEMPLATES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS email_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    subject TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN (
        'booking',
        'invoice',
        'marketing',
        'notification',
        'subscription',
        'system'
    )),

    -- Template content
    html_content TEXT,
    json_content JSONB, -- Store visual blocks/structure
    text_content TEXT,

    -- Template variables
    variables JSONB DEFAULT '[]', -- Available variables like {{customer_name}}
    sample_data JSONB DEFAULT '{}', -- Sample data for preview

    -- Template settings
    from_name TEXT DEFAULT '2 Seasons Heating & Cooling',
    from_email TEXT DEFAULT 'noreply@2seasons.com',
    reply_to TEXT,

    -- Status and usage
    status TEXT NOT NULL DEFAULT 'draft' CHECK (
        status IN ('draft', 'active', 'archived')
    ),
    is_system BOOLEAN DEFAULT false, -- System templates can't be deleted
    use_count INTEGER DEFAULT 0,
    last_used_at TIMESTAMPTZ,

    -- Versioning
    version INTEGER DEFAULT 1,
    parent_template_id UUID REFERENCES email_templates (id),

    -- Metadata
    created_by UUID REFERENCES employees (id),
    updated_by UUID REFERENCES employees (id),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_email_templates_category ON email_templates (category);
CREATE INDEX idx_email_templates_status ON email_templates (status);
CREATE INDEX idx_email_templates_created_by ON email_templates (created_by);
CREATE INDEX idx_email_templates_json_content ON email_templates USING gin (
    json_content
);

-- =====================================================
-- EMAIL TEMPLATE BLOCKS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS email_template_blocks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    block_type TEXT NOT NULL CHECK (block_type IN (
        'header', 'footer', 'text', 'button', 'image', 'divider',
        'spacer', 'columns', 'list', 'table', 'social', 'custom'
    )),

    -- Block content
    html_template TEXT NOT NULL,
    json_config JSONB DEFAULT '{}', -- Configuration schema
    preview_image TEXT, -- URL to preview image

    -- Settings
    is_system BOOLEAN DEFAULT false,
    is_reusable BOOLEAN DEFAULT true,
    category TEXT,

    -- Usage tracking
    use_count INTEGER DEFAULT 0,

    created_by UUID REFERENCES employees (id),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_email_template_blocks_type ON email_template_blocks (
    block_type
);
CREATE INDEX idx_email_template_blocks_category ON email_template_blocks (
    category
);

-- =====================================================
-- EMAIL SENDS TABLE (Tracking)
-- =====================================================
CREATE TABLE IF NOT EXISTS email_sends (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_id UUID REFERENCES email_templates (id),

    -- Recipient info
    recipient_email TEXT NOT NULL,
    recipient_name TEXT,
    recipient_id UUID, -- Customer or employee ID

    -- Email content (as sent)
    subject TEXT NOT NULL,
    html_body TEXT,
    text_body TEXT,

    -- Metadata
    variables_used JSONB DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
        'pending', 'sent', 'delivered', 'bounced', 'failed', 'opened', 'clicked'
    )),

    -- External service tracking
    external_id TEXT, -- Resend/SendGrid message ID
    error_message TEXT,

    -- Timestamps
    sent_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    opened_at TIMESTAMPTZ,
    clicked_at TIMESTAMPTZ,
    bounced_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_email_sends_template ON email_sends (template_id);
CREATE INDEX idx_email_sends_recipient ON email_sends (recipient_email);
CREATE INDEX idx_email_sends_status ON email_sends (status);
CREATE INDEX idx_email_sends_created ON email_sends (created_at);

-- =====================================================
-- AUTO-UPDATE TRIGGERS
-- =====================================================
CREATE OR REPLACE FUNCTION update_email_templates_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_email_templates_updated_at
BEFORE UPDATE ON email_templates
FOR EACH ROW
EXECUTE FUNCTION update_email_templates_updated_at();

CREATE OR REPLACE FUNCTION update_email_template_blocks_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_email_template_blocks_updated_at
BEFORE UPDATE ON email_template_blocks
FOR EACH ROW
EXECUTE FUNCTION update_email_template_blocks_updated_at();

-- =====================================================
-- USAGE TRACKING TRIGGERS
-- =====================================================
CREATE OR REPLACE FUNCTION increment_template_usage()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'sent' AND (OLD.status IS NULL OR OLD.status != 'sent') THEN
    UPDATE email_templates
    SET use_count = use_count + 1,
        last_used_at = NOW()
    WHERE id = NEW.template_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_increment_template_usage
AFTER INSERT OR UPDATE ON email_sends
FOR EACH ROW
EXECUTE FUNCTION increment_template_usage();

-- =====================================================
-- DATABASE FUNCTIONS
-- =====================================================

-- Function: Render template with variables
CREATE OR REPLACE FUNCTION render_email_template(
    p_template_id UUID,
    p_variables JSONB
) RETURNS JSONB AS $$
DECLARE
  v_template RECORD;
  v_html_content TEXT;
  v_text_content TEXT;
  v_subject TEXT;
  v_key TEXT;
  v_value TEXT;
BEGIN
  -- Get template
  SELECT * INTO v_template
  FROM email_templates
  WHERE id = p_template_id AND status = 'active';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Template not found or inactive';
  END IF;

  -- Initialize with template content
  v_html_content := v_template.html_content;
  v_text_content := v_template.text_content;
  v_subject := v_template.subject;

  -- Replace variables
  FOR v_key, v_value IN SELECT * FROM jsonb_each_text(p_variables)
  LOOP
    v_html_content := REPLACE(v_html_content, '{{' || v_key || '}}', v_value);
    v_text_content := REPLACE(v_text_content, '{{' || v_key || '}}', v_value);
    v_subject := REPLACE(v_subject, '{{' || v_key || '}}', v_value);
  END LOOP;

  RETURN jsonb_build_object(
    'subject', v_subject,
    'html', v_html_content,
    'text', v_text_content,
    'from_name', v_template.from_name,
    'from_email', v_template.from_email,
    'reply_to', v_template.reply_to
  );
END;
$$ LANGUAGE plpgsql;

-- Function: Create new template version
CREATE OR REPLACE FUNCTION create_template_version(
    p_template_id UUID,
    p_updated_by UUID
) RETURNS UUID AS $$
DECLARE
  v_new_template_id UUID;
  v_old_template RECORD;
  v_new_version INTEGER;
BEGIN
  -- Get existing template
  SELECT * INTO v_old_template
  FROM email_templates
  WHERE id = p_template_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Template not found';
  END IF;

  -- Calculate new version
  v_new_version := v_old_template.version + 1;

  -- Create new version
  INSERT INTO email_templates (
    name,
    description,
    subject,
    category,
    html_content,
    json_content,
    text_content,
    variables,
    sample_data,
    from_name,
    from_email,
    reply_to,
    status,
    is_system,
    version,
    parent_template_id,
    created_by,
    updated_by,
    metadata
  ) SELECT
    name,
    description,
    subject,
    category,
    html_content,
    json_content,
    text_content,
    variables,
    sample_data,
    from_name,
    from_email,
    reply_to,
    status,
    is_system,
    v_new_version,
    COALESCE(parent_template_id, p_template_id),
    created_by,
    p_updated_by,
    metadata
  FROM email_templates
  WHERE id = p_template_id
  RETURNING id INTO v_new_template_id;

  RETURN v_new_template_id;
END;
$$ LANGUAGE plpgsql;

-- Function: Log email send
CREATE OR REPLACE FUNCTION log_email_send(
    p_template_id UUID,
    p_recipient_email TEXT,
    p_recipient_name TEXT DEFAULT null,
    p_recipient_id UUID DEFAULT null,
    p_subject TEXT DEFAULT null,
    p_html_body TEXT DEFAULT null,
    p_text_body TEXT DEFAULT null,
    p_variables JSONB DEFAULT '{}',
    p_external_id TEXT DEFAULT null
) RETURNS UUID AS $$
DECLARE
  v_send_id UUID;
BEGIN
  INSERT INTO email_sends (
    template_id,
    recipient_email,
    recipient_name,
    recipient_id,
    subject,
    html_body,
    text_body,
    variables_used,
    external_id,
    status,
    sent_at
  ) VALUES (
    p_template_id,
    p_recipient_email,
    p_recipient_name,
    p_recipient_id,
    p_subject,
    p_html_body,
    p_text_body,
    p_variables,
    p_external_id,
    'sent',
    NOW()
  )
  RETURNING id INTO v_send_id;

  RETURN v_send_id;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- ROW LEVEL SECURITY POLICIES
-- =====================================================

-- Enable RLS
ALTER TABLE email_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_template_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_sends ENABLE ROW LEVEL SECURITY;

-- Email Templates: Service role only
CREATE POLICY "Service role can manage templates"
ON email_templates FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role')
WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

-- Email Template Blocks: Service role only
CREATE POLICY "Service role can manage blocks"
ON email_template_blocks FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role')
WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

-- Email Sends: Service role only
CREATE POLICY "Service role can manage sends"
ON email_sends FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role')
WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

-- =====================================================
-- SEED DATA: Default Blocks
-- =====================================================
INSERT INTO email_template_blocks (
    name, description, block_type, html_template, json_config, is_system
)
VALUES
(
    'Simple Header',
    'Basic header with logo and text',
    'header',
    '<div style="background: #1E40AF; padding: 24px; text-align: center;"><h1 style="color: white; margin: 0;">{{company_name}}</h1></div>',
    '{"fields": [{"name": "company_name", "type": "text", "default": "2 Seasons Heating & Cooling"}]}'::JSONB,
    true
),
(
    'Simple Footer',
    'Basic footer with contact info',
    'footer',
    '<div style="background: #F3F4F6; padding: 24px; text-align: center; font-size: 12px; color: #6B7280;"><p>{{company_name}}<br/>{{address}}<br/>{{phone}} | {{email}}</p></div>',
    '{"fields": [{"name": "company_name", "type": "text"}, {"name": "address", "type": "text"}, {"name": "phone", "type": "text"}, {"name": "email", "type": "email"}]}'::JSONB,
    true
),
(
    'Call-to-Action Button',
    'Prominent action button',
    'button',
    '<div style="text-align: center; padding: 24px;"><a href="{{button_url}}" style="display: inline-block; background: #1E40AF; color: white; padding: 12px 32px; text-decoration: none; border-radius: 6px; font-weight: bold;">{{button_text}}</a></div>',
    '{"fields": [{"name": "button_text", "type": "text", "default": "Click Here"}, {"name": "button_url", "type": "url"}]}'::JSONB,
    true
),
(
    'Text Block',
    'Simple text content block',
    'text',
    '<div style="padding: 16px; font-size: 16px; line-height: 1.5; color: #374151;">{{content}}</div>',
    '{"fields": [{"name": "content", "type": "textarea"}]}'::JSONB,
    true
);

-- =====================================================
-- SEED DATA: System Templates
-- =====================================================
INSERT INTO email_templates (
    name, description, subject, category, html_content, text_content,
    variables, status, is_system
)
VALUES
(
    'Booking Confirmation',
    'Sent when a booking is confirmed',
    'Booking Confirmation - {{booking_date}}',
    'booking',
    '<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;"><div style="background: #1E40AF; padding: 24px; text-align: center;"><h1 style="color: white; margin: 0;">Booking Confirmed</h1></div><div style="padding: 24px;"><p>Hi {{customer_name}},</p><p>Your booking has been confirmed for <strong>{{booking_date}}</strong> at <strong>{{booking_time}}</strong>.</p><p><strong>Service:</strong> {{service_type}}</p><p><strong>Technician:</strong> {{technician_name}}</p><p>We look forward to serving you!</p></div><div style="background: #F3F4F6; padding: 16px; text-align: center; font-size: 12px;"><p>2 Seasons Heating & Cooling</p></div></div>',
    'Hi {{customer_name}}, Your booking is confirmed for {{booking_date}} at {{booking_time}}. Service: {{service_type}}. Technician: {{technician_name}}.',
    '["customer_name", "booking_date", "booking_time", "service_type", "technician_name"]'::JSONB,
    'active',
    true
),
(
    'Invoice Created',
    'Sent when an invoice is generated',
    'Invoice {{invoice_number}} - ${{invoice_total}}',
    'invoice',
    '<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;"><div style="background: #1E40AF; padding: 24px; text-align: center;"><h1 style="color: white; margin: 0;">Invoice Ready</h1></div><div style="padding: 24px;"><p>Hi {{customer_name}},</p><p>Your invoice is ready for review.</p><p><strong>Invoice Number:</strong> {{invoice_number}}<br/><strong>Amount Due:</strong> ${{invoice_total}}<br/><strong>Due Date:</strong> {{due_date}}</p><div style="text-align: center; padding: 24px;"><a href="{{invoice_url}}" style="display: inline-block; background: #1E40AF; color: white; padding: 12px 32px; text-decoration: none; border-radius: 6px; font-weight: bold;">View Invoice</a></div></div></div>',
    'Invoice {{invoice_number}} for ${{invoice_total}} is ready. Due date: {{due_date}}. View: {{invoice_url}}',
    '["customer_name", "invoice_number", "invoice_total", "due_date", "invoice_url"]'::JSONB,
    'active',
    true
);

COMMENT ON TABLE email_templates IS 'Email templates with visual builder support';
COMMENT ON TABLE email_template_blocks IS 'Reusable email content blocks';
COMMENT ON TABLE email_sends IS 'Email sending history and tracking';
