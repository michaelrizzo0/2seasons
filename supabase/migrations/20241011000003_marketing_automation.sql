-- =====================================================
-- Marketing Automation System
-- Version 6.0 Feature Addition
-- =====================================================

-- Marketing campaigns
CREATE TABLE IF NOT EXISTS marketing_campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_name TEXT NOT NULL,
    campaign_type TEXT NOT NULL CHECK (campaign_type IN (
        'email', 'sms', 'direct_mail', 'social_media', 'google_ads',
        'facebook_ads', 'seasonal_promo', 'referral', 'loyalty', 'reactivation'
    )),
    status TEXT DEFAULT 'draft' CHECK (status IN (
        'draft', 'scheduled', 'active', 'paused', 'completed', 'cancelled'
    )),
    target_audience TEXT CHECK (target_audience IN (
        'all_customers',
        'new_customers',
        'active_customers',
        'dormant_customers',
        'high_value',
        'at_risk',
        'custom_segment',
        'zip_codes',
        'equipment_owners'
    )),
    segment_filters JSONB, -- JSON criteria for custom segments
    start_date TIMESTAMPTZ,
    end_date TIMESTAMPTZ,
    budget DECIMAL(10, 2),
    actual_spent DECIMAL(10, 2) DEFAULT 0,
    goal_type TEXT CHECK (goal_type IN (
        'revenue', 'bookings', 'leads', 'awareness', 'retention'
    )),
    goal_value DECIMAL(10, 2),
    created_by UUID REFERENCES employees (id),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Email templates
CREATE TABLE IF NOT EXISTS marketing_email_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_name TEXT NOT NULL UNIQUE,
    template_type TEXT NOT NULL CHECK (template_type IN (
        'promotional', 'seasonal', 'maintenance_reminder', 'follow_up',
        'thank_you', 'review_request', 'referral', 'newsletter', 'transactional'
    )),
    subject_line TEXT NOT NULL,
    preview_text TEXT,
    html_content TEXT NOT NULL,
    plain_text_content TEXT,
    variables JSONB, -- {firstName}, {equipmentType}, etc
    is_active BOOLEAN DEFAULT true,
    created_by UUID REFERENCES employees (id),
    last_used_at TIMESTAMPTZ,
    usage_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- SMS templates
CREATE TABLE IF NOT EXISTS marketing_sms_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_name TEXT NOT NULL UNIQUE,
    template_type TEXT NOT NULL CHECK (template_type IN (
        'appointment_reminder', 'promotional', 'follow_up', 'emergency_alert',
        'seasonal', 'review_request', 'thank_you'
    )),
    message_content TEXT NOT NULL,
    character_count INTEGER,
    variables JSONB,
    is_active BOOLEAN DEFAULT true,
    created_by UUID REFERENCES employees (id),
    last_used_at TIMESTAMPTZ,
    usage_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Campaign messages (individual sends)
CREATE TABLE IF NOT EXISTS marketing_campaign_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES marketing_campaigns (
        id
    ) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    message_type TEXT NOT NULL CHECK (
        message_type IN ('email', 'sms', 'direct_mail', 'push')
    ),
    template_id UUID, -- references email or sms template
    subject TEXT,
    content TEXT NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN (
        'pending',
        'sent',
        'delivered',
        'opened',
        'clicked',
        'bounced',
        'failed',
        'unsubscribed'
    )),
    scheduled_send_at TIMESTAMPTZ,
    sent_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    opened_at TIMESTAMPTZ,
    clicked_at TIMESTAMPTZ,
    bounced_at TIMESTAMPTZ,
    bounce_reason TEXT,
    clicks_count INTEGER DEFAULT 0,
    opens_count INTEGER DEFAULT 0,
    external_message_id TEXT, -- from email/SMS provider
    cost DECIMAL(8, 4) DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Automated workflows
CREATE TABLE IF NOT EXISTS marketing_workflows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workflow_name TEXT NOT NULL,
    workflow_type TEXT NOT NULL CHECK (workflow_type IN (
        'welcome_series', 'abandoned_quote', 'post_service_follow_up',
        'maintenance_reminder', 'seasonal_checkup', 'reactivation',
        'review_request', 'referral_request', 'birthday', 'anniversary'
    )),
    trigger_event TEXT NOT NULL CHECK (trigger_event IN (
        'customer_created', 'booking_completed', 'invoice_paid',
        'equipment_installed', 'days_since_last_service', 'birthday',
        'seasonal_date', 'manual', 'abandoned_cart'
    )),
    trigger_conditions JSONB, -- conditions that must be met
    is_active BOOLEAN DEFAULT true,
    delay_days INTEGER DEFAULT 0, -- days to wait after trigger
    delay_hours INTEGER DEFAULT 0, -- additional hours
    created_by UUID REFERENCES employees (id),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Workflow steps (sequence of actions)
CREATE TABLE IF NOT EXISTS marketing_workflow_steps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workflow_id UUID NOT NULL REFERENCES marketing_workflows (
        id
    ) ON DELETE CASCADE,
    step_order INTEGER NOT NULL,
    step_type TEXT NOT NULL CHECK (step_type IN (
        'send_email',
        'send_sms',
        'wait',
        'condition_check',
        'add_tag',
        'update_segment'
    )),
    email_template_id UUID REFERENCES marketing_email_templates (id),
    sms_template_id UUID REFERENCES marketing_sms_templates (id),
    wait_duration_days INTEGER DEFAULT 0,
    wait_duration_hours INTEGER DEFAULT 0,
    condition_logic JSONB, -- for condition_check steps
    action_data JSONB, -- other action-specific data
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Workflow enrollments (customers in workflows)
CREATE TABLE IF NOT EXISTS marketing_workflow_enrollments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workflow_id UUID NOT NULL REFERENCES marketing_workflows (
        id
    ) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    status TEXT DEFAULT 'active' CHECK (status IN (
        'active', 'completed', 'paused', 'cancelled', 'failed'
    )),
    current_step_id UUID REFERENCES marketing_workflow_steps (id),
    enrolled_at TIMESTAMPTZ DEFAULT now(),
    next_action_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    steps_completed INTEGER DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Customer segments
CREATE TABLE IF NOT EXISTS marketing_segments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    segment_name TEXT NOT NULL UNIQUE,
    segment_type TEXT NOT NULL CHECK (segment_type IN (
        'static',
        'dynamic',
        'behavioral',
        'demographic',
        'geographic',
        'equipment_based'
    )),
    description TEXT,
    filter_criteria JSONB NOT NULL, -- JSON rules for segment membership
    is_active BOOLEAN DEFAULT true,
    customer_count INTEGER DEFAULT 0,
    last_calculated_at TIMESTAMPTZ,
    created_by UUID REFERENCES employees (id),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Customer segment membership
CREATE TABLE IF NOT EXISTS marketing_segment_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    segment_id UUID NOT NULL REFERENCES marketing_segments (
        id
    ) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    added_at TIMESTAMPTZ DEFAULT now(),
    added_by TEXT, -- 'manual' or 'automatic'
    UNIQUE (segment_id, customer_id)
);

-- Customer tags
CREATE TABLE IF NOT EXISTS marketing_customer_tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    tag TEXT NOT NULL,
    tag_category TEXT CHECK (tag_category IN (
        'interest', 'behavior', 'lifecycle', 'equipment', 'source', 'custom'
    )),
    added_by UUID REFERENCES employees (id),
    added_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (customer_id, tag)
);

-- Promotional offers/coupons
CREATE TABLE IF NOT EXISTS marketing_offers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    offer_code TEXT UNIQUE NOT NULL,
    offer_name TEXT NOT NULL,
    offer_type TEXT NOT NULL CHECK (offer_type IN (
        'percentage_discount',
        'fixed_amount',
        'free_service',
        'bundle_deal',
        'seasonal'
    )),
    discount_percentage DECIMAL(5, 2),
    discount_amount DECIMAL(10, 2),
    service_type TEXT, -- which services the offer applies to
    min_purchase_amount DECIMAL(10, 2),
    max_discount_amount DECIMAL(10, 2),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    max_redemptions INTEGER,
    redemptions_count INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    requires_approval BOOLEAN DEFAULT false,
    created_by UUID REFERENCES employees (id),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Offer redemptions
CREATE TABLE IF NOT EXISTS marketing_offer_redemptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    offer_id UUID NOT NULL REFERENCES marketing_offers (id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    booking_id UUID REFERENCES bookings (id),
    invoice_id UUID REFERENCES invoices (id),
    redemption_date TIMESTAMPTZ DEFAULT now(),
    discount_applied DECIMAL(10, 2) NOT NULL,
    original_amount DECIMAL(10, 2),
    final_amount DECIMAL(10, 2),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Lead tracking
CREATE TABLE IF NOT EXISTS marketing_leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lead_source TEXT NOT NULL CHECK (lead_source IN (
        'website', 'google_ads', 'facebook_ads', 'referral', 'direct_mail',
        'phone_call', 'walk_in', 'email', 'social_media', 'other'
    )),
    lead_status TEXT DEFAULT 'new' CHECK (lead_status IN (
        'new', 'contacted', 'qualified', 'quoted', 'won', 'lost', 'nurturing'
    )),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    address TEXT,
    city TEXT,
    state TEXT,
    zip_code TEXT,
    service_interest TEXT,
    equipment_interest TEXT,
    estimated_value DECIMAL(10, 2),
    priority TEXT DEFAULT 'medium' CHECK (
        priority IN ('low', 'medium', 'high', 'urgent')
    ),
    assigned_to UUID REFERENCES employees (id),
    converted_to_customer_id UUID REFERENCES customers (id),
    campaign_id UUID REFERENCES marketing_campaigns (id),
    notes TEXT,
    last_contact_date TIMESTAMPTZ,
    next_follow_up_date DATE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Lead activities log
CREATE TABLE IF NOT EXISTS marketing_lead_activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lead_id UUID NOT NULL REFERENCES marketing_leads (id) ON DELETE CASCADE,
    activity_type TEXT NOT NULL CHECK (activity_type IN (
        'phone_call', 'email_sent', 'email_opened', 'website_visit',
        'quote_sent', 'meeting_scheduled', 'note_added', 'status_changed'
    )),
    activity_description TEXT,
    performed_by UUID REFERENCES employees (id),
    activity_date TIMESTAMPTZ DEFAULT now()
);

-- Referral tracking
CREATE TABLE IF NOT EXISTS marketing_referrals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    referrer_customer_id UUID NOT NULL REFERENCES customers (
        id
    ) ON DELETE CASCADE,
    referred_customer_id UUID REFERENCES customers (id),
    referral_code TEXT UNIQUE,
    referred_name TEXT NOT NULL,
    referred_email TEXT,
    referred_phone TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN (
        'pending', 'contacted', 'converted', 'expired'
    )),
    reward_type TEXT CHECK (reward_type IN (
        'discount', 'credit', 'cash', 'gift_card', 'free_service'
    )),
    reward_value DECIMAL(10, 2),
    reward_issued BOOLEAN DEFAULT false,
    reward_issued_at TIMESTAMPTZ,
    -- booking made by referred customer
    booking_id UUID REFERENCES bookings (id),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Review requests and tracking
CREATE TABLE IF NOT EXISTS marketing_review_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    booking_id UUID REFERENCES bookings (id),
    work_order_id UUID REFERENCES work_history (id),
    request_type TEXT NOT NULL CHECK (request_type IN (
        'google', 'facebook', 'yelp', 'internal', 'multi_platform'
    )),
    status TEXT DEFAULT 'pending' CHECK (status IN (
        'pending', 'sent', 'opened', 'reviewed', 'declined', 'expired'
    )),
    sent_at TIMESTAMPTZ,
    opened_at TIMESTAMPTZ,
    reviewed_at TIMESTAMPTZ,
    review_id UUID REFERENCES customer_reviews (id), -- if they left a review
    reminder_sent_count INTEGER DEFAULT 0,
    last_reminder_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- A/B test campaigns
CREATE TABLE IF NOT EXISTS marketing_ab_tests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    test_name TEXT NOT NULL,
    campaign_id UUID REFERENCES marketing_campaigns (id),
    test_type TEXT NOT NULL CHECK (test_type IN (
        'subject_line', 'content', 'send_time', 'offer', 'cta'
    )),
    variant_a_name TEXT DEFAULT 'Control',
    variant_b_name TEXT DEFAULT 'Variant',
    variant_a_content JSONB,
    variant_b_content JSONB,
    split_percentage DECIMAL(3, 2) DEFAULT 0.5, -- 0.5 = 50/50 split
    status TEXT DEFAULT 'draft' CHECK (status IN (
        'draft', 'running', 'completed', 'paused', 'cancelled'
    )),
    variant_a_sends INTEGER DEFAULT 0,
    variant_b_sends INTEGER DEFAULT 0,
    variant_a_opens INTEGER DEFAULT 0,
    variant_b_opens INTEGER DEFAULT 0,
    variant_a_clicks INTEGER DEFAULT 0,
    variant_b_clicks INTEGER DEFAULT 0,
    variant_a_conversions INTEGER DEFAULT 0,
    variant_b_conversions INTEGER DEFAULT 0,
    winner TEXT CHECK (winner IN ('variant_a', 'variant_b', 'inconclusive')),
    confidence_level DECIMAL(5, 2), -- statistical confidence %
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_by UUID REFERENCES employees (id),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Marketing calendar/schedule
CREATE TABLE IF NOT EXISTS marketing_calendar (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_name TEXT NOT NULL,
    event_type TEXT NOT NULL CHECK (event_type IN (
        'campaign_launch', 'email_send', 'seasonal_promo', 'sale_event',
        'content_publish', 'ad_campaign', 'reminder'
    )),
    event_date DATE NOT NULL,
    event_time TIME,
    campaign_id UUID REFERENCES marketing_campaigns (id),
    status TEXT DEFAULT 'scheduled' CHECK (status IN (
        'scheduled', 'in_progress', 'completed', 'cancelled'
    )),
    assigned_to UUID REFERENCES employees (id),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON marketing_campaigns (status);
CREATE INDEX IF NOT EXISTS idx_campaigns_type ON marketing_campaigns (
    campaign_type
);
CREATE INDEX IF NOT EXISTS idx_campaigns_dates ON marketing_campaigns (
    start_date, end_date
);
CREATE INDEX IF NOT EXISTS idx_email_templates_type ON marketing_email_templates (
    template_type
);
CREATE INDEX IF NOT EXISTS idx_email_templates_active ON marketing_email_templates (
    is_active
);
CREATE INDEX IF NOT EXISTS idx_sms_templates_type ON marketing_sms_templates (
    template_type
);
CREATE INDEX IF NOT EXISTS idx_sms_templates_active ON marketing_sms_templates (
    is_active
);
CREATE INDEX IF NOT EXISTS idx_campaign_messages_campaign_id ON marketing_campaign_messages (
    campaign_id
);
CREATE INDEX IF NOT EXISTS idx_campaign_messages_customer_id ON marketing_campaign_messages (
    customer_id
);
CREATE INDEX IF NOT EXISTS idx_campaign_messages_status ON marketing_campaign_messages (
    status
);
CREATE INDEX IF NOT EXISTS idx_workflows_type ON marketing_workflows (
    workflow_type
);
CREATE INDEX IF NOT EXISTS idx_workflows_active ON marketing_workflows (
    is_active
);
CREATE INDEX IF NOT EXISTS idx_workflow_steps_workflow_id ON marketing_workflow_steps (
    workflow_id
);
CREATE INDEX IF NOT EXISTS idx_workflow_enrollments_workflow_id ON marketing_workflow_enrollments (
    workflow_id
);
CREATE INDEX IF NOT EXISTS idx_workflow_enrollments_customer_id ON marketing_workflow_enrollments (
    customer_id
);
CREATE INDEX IF NOT EXISTS idx_workflow_enrollments_status ON marketing_workflow_enrollments (
    status
);
CREATE INDEX IF NOT EXISTS idx_segments_type ON marketing_segments (
    segment_type
);
CREATE INDEX IF NOT EXISTS idx_segments_active ON marketing_segments (
    is_active
);
CREATE INDEX IF NOT EXISTS idx_segment_members_segment_id ON marketing_segment_members (
    segment_id
);
CREATE INDEX IF NOT EXISTS idx_segment_members_customer_id ON marketing_segment_members (
    customer_id
);
CREATE INDEX IF NOT EXISTS idx_customer_tags_customer_id ON marketing_customer_tags (
    customer_id
);
CREATE INDEX IF NOT EXISTS idx_customer_tags_tag ON marketing_customer_tags (
    tag
);
CREATE INDEX IF NOT EXISTS idx_offers_code ON marketing_offers (offer_code);
CREATE INDEX IF NOT EXISTS idx_offers_active ON marketing_offers (is_active);
CREATE INDEX IF NOT EXISTS idx_offers_dates ON marketing_offers (
    start_date, end_date
);
CREATE INDEX IF NOT EXISTS idx_offer_redemptions_offer_id ON marketing_offer_redemptions (
    offer_id
);
CREATE INDEX IF NOT EXISTS idx_offer_redemptions_customer_id ON marketing_offer_redemptions (
    customer_id
);
CREATE INDEX IF NOT EXISTS idx_leads_status ON marketing_leads (lead_status);
CREATE INDEX IF NOT EXISTS idx_leads_source ON marketing_leads (lead_source);
CREATE INDEX IF NOT EXISTS idx_leads_assigned_to ON marketing_leads (
    assigned_to
);
CREATE INDEX IF NOT EXISTS idx_leads_created ON marketing_leads (
    created_at DESC
);
CREATE INDEX IF NOT EXISTS idx_lead_activities_lead_id ON marketing_lead_activities (
    lead_id
);
CREATE INDEX IF NOT EXISTS idx_referrals_referrer ON marketing_referrals (
    referrer_customer_id
);
CREATE INDEX IF NOT EXISTS idx_referrals_status ON marketing_referrals (status);
CREATE INDEX IF NOT EXISTS idx_review_requests_customer_id ON marketing_review_requests (
    customer_id
);
CREATE INDEX IF NOT EXISTS idx_review_requests_status ON marketing_review_requests (
    status
);
CREATE INDEX IF NOT EXISTS idx_ab_tests_campaign_id ON marketing_ab_tests (
    campaign_id
);
CREATE INDEX IF NOT EXISTS idx_ab_tests_status ON marketing_ab_tests (status);
CREATE INDEX IF NOT EXISTS idx_calendar_date ON marketing_calendar (event_date);

-- Triggers
CREATE TRIGGER update_campaigns_updated_at
BEFORE UPDATE ON marketing_campaigns
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_email_templates_updated_at
BEFORE UPDATE ON marketing_email_templates
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_sms_templates_updated_at
BEFORE UPDATE ON marketing_sms_templates
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_workflows_updated_at
BEFORE UPDATE ON marketing_workflows
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_workflow_enrollments_updated_at
BEFORE UPDATE ON marketing_workflow_enrollments
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_segments_updated_at
BEFORE UPDATE ON marketing_segments
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_offers_updated_at
BEFORE UPDATE ON marketing_offers
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_leads_updated_at
BEFORE UPDATE ON marketing_leads
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_referrals_updated_at
BEFORE UPDATE ON marketing_referrals
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_ab_tests_updated_at
BEFORE UPDATE ON marketing_ab_tests
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_calendar_updated_at
BEFORE UPDATE ON marketing_calendar
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

-- Function to process workflow enrollments
CREATE OR REPLACE FUNCTION process_workflow_enrollments()
RETURNS INTEGER AS $$
DECLARE
  enrollment_record RECORD;
  processed_count INTEGER := 0;
BEGIN
  -- Find enrollments ready for next action
  FOR enrollment_record IN
    SELECT e.*, ws.*
    FROM marketing_workflow_enrollments e
    JOIN marketing_workflow_steps ws ON e.current_step_id = ws.id
    WHERE e.status = 'active'
      AND e.next_action_at <= NOW()
    LIMIT 100 -- Process in batches
  LOOP
    -- Execute the step based on type
    IF enrollment_record.step_type = 'send_email' THEN
      -- Create email send record (actual sending handled by background job)
      INSERT INTO marketing_campaign_messages (
        campaign_id, customer_id, message_type, template_id,
        status, scheduled_send_at
      ) VALUES (
        NULL, enrollment_record.customer_id, 'email',
        enrollment_record.email_template_id, 'pending', NOW()
      );
    ELSIF enrollment_record.step_type = 'send_sms' THEN
      -- Create SMS send record
      INSERT INTO marketing_campaign_messages (
        campaign_id, customer_id, message_type, template_id,
        status, scheduled_send_at
      ) VALUES (
        NULL, enrollment_record.customer_id, 'sms',
        enrollment_record.sms_template_id, 'pending', NOW()
      );
    END IF;

    -- Move to next step or complete
    UPDATE marketing_workflow_enrollments
    SET
      steps_completed = steps_completed + 1,
      current_step_id = (
        SELECT id FROM marketing_workflow_steps
        WHERE workflow_id = enrollment_record.workflow_id
          AND step_order = enrollment_record.step_order + 1
        LIMIT 1
      ),
      next_action_at = NOW() +
        (enrollment_record.wait_duration_days || ' days')::INTERVAL +
        (enrollment_record.wait_duration_hours || ' hours')::INTERVAL,
      status = CASE
        WHEN NOT EXISTS (
          SELECT 1 FROM marketing_workflow_steps
          WHERE workflow_id = enrollment_record.workflow_id
            AND step_order = enrollment_record.step_order + 1
        ) THEN 'completed'
        ELSE 'active'
      END,
      completed_at = CASE
        WHEN NOT EXISTS (
          SELECT 1 FROM marketing_workflow_steps
          WHERE workflow_id = enrollment_record.workflow_id
            AND step_order = enrollment_record.step_order + 1
        ) THEN NOW()
        ELSE completed_at
      END
    WHERE id = enrollment_record.id;

    processed_count := processed_count + 1;
  END LOOP;

  RETURN processed_count;
END;
$$ LANGUAGE plpgsql;

-- Function to generate referral code
CREATE OR REPLACE FUNCTION generate_referral_code(p_customer_id UUID)
RETURNS TEXT AS $$
DECLARE
  v_code TEXT;
  v_exists BOOLEAN;
BEGIN
  LOOP
    -- Generate 8-character alphanumeric code
    v_code := UPPER(SUBSTRING(MD5(RANDOM()::TEXT || p_customer_id::TEXT) FROM 1 FOR 8));

    -- Check if code already exists
    SELECT EXISTS(SELECT 1 FROM marketing_referrals WHERE referral_code = v_code)
    INTO v_exists;

    EXIT WHEN NOT v_exists;
  END LOOP;

  RETURN v_code;
END;
$$ LANGUAGE plpgsql;

-- Comments
COMMENT ON TABLE marketing_campaigns IS 'Marketing campaigns for email, SMS, ads, etc';
COMMENT ON TABLE marketing_email_templates IS 'Reusable email templates';
COMMENT ON TABLE marketing_sms_templates IS 'Reusable SMS templates';
COMMENT ON TABLE marketing_campaign_messages IS 'Individual message sends with tracking';
COMMENT ON TABLE marketing_workflows IS 'Automated marketing workflows';
COMMENT ON TABLE marketing_workflow_steps IS 'Individual steps in a workflow';
COMMENT ON TABLE marketing_workflow_enrollments IS 'Customers enrolled in workflows';
COMMENT ON TABLE marketing_segments IS 'Customer segments for targeting';
COMMENT ON TABLE marketing_customer_tags IS 'Customer tags for organization';
COMMENT ON TABLE marketing_offers IS 'Promotional offers and coupons';
COMMENT ON TABLE marketing_leads IS 'Lead tracking and management';
COMMENT ON TABLE marketing_referrals IS 'Referral program tracking';
COMMENT ON TABLE marketing_review_requests IS 'Review request tracking';
COMMENT ON TABLE marketing_ab_tests IS 'A/B testing for campaigns';
