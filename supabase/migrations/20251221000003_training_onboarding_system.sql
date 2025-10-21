-- =====================================================
-- TRAINING & ONBOARDING SYSTEM
-- Complete implementation for employee training
-- =====================================================

-- =====================================================
-- TRAINING MATERIALS
-- =====================================================

-- Training categories
CREATE TABLE IF NOT EXISTS training_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Category info
    name TEXT NOT NULL,
    description TEXT,
    icon TEXT, -- Icon name or emoji
    color TEXT, -- Hex color for UI

    -- Hierarchy
    parent_category_id UUID REFERENCES training_categories (
        id
    ) ON DELETE CASCADE,
    display_order INTEGER DEFAULT 0,

    -- Status
    is_active BOOLEAN DEFAULT true,

    -- Metadata
    created_by UUID REFERENCES employees (id),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Training materials (videos, documents, etc.)
CREATE TABLE IF NOT EXISTS training_materials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID REFERENCES training_categories (id) ON DELETE SET NULL,

    -- Material info
    title TEXT NOT NULL,
    description TEXT,
    content_type TEXT NOT NULL CHECK (
        content_type IN (
            'video', 'document', 'pdf', 'quiz', 'interactive', 'external_link'
        )
    ),

    -- Content
    video_url TEXT, -- YouTube, Vimeo, or uploaded video
    video_duration_seconds INTEGER,
    document_url TEXT,
    pdf_url TEXT,
    external_link TEXT,
    content_html TEXT, -- For interactive content

    -- Thumbnail
    thumbnail_url TEXT,

    -- Difficulty
    difficulty_level TEXT CHECK (
        difficulty_level IN ('beginner', 'intermediate', 'advanced')
    ),

    -- Tags
    tags TEXT [],

    -- Requirements
    required_for_roles TEXT [], -- ['technician', 'dispatcher', 'manager']
    is_mandatory BOOLEAN DEFAULT false,
    prerequisites UUID [], -- Other material IDs that must be completed first

    -- Visibility
    is_published BOOLEAN DEFAULT false,
    published_at TIMESTAMPTZ,

    -- Display
    display_order INTEGER DEFAULT 0,

    -- Engagement
    view_count INTEGER DEFAULT 0,
    completion_count INTEGER DEFAULT 0,
    avg_completion_time_seconds INTEGER,
    avg_rating DECIMAL(3, 2),

    -- Metadata
    created_by UUID REFERENCES employees (id),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Employee training progress
CREATE TABLE IF NOT EXISTS employee_training_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,
    material_id UUID NOT NULL REFERENCES training_materials (
        id
    ) ON DELETE CASCADE,
    -- Progress
    status TEXT NOT NULL CHECK (
        status IN ('not_started', 'in_progress', 'completed', 'skipped')
    ) DEFAULT 'not_started',
    progress_percentage INTEGER DEFAULT 0 CHECK (
        progress_percentage >= 0 AND progress_percentage <= 100
    ),

    -- Timing
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    time_spent_seconds INTEGER DEFAULT 0,

    -- For videos
    last_position_seconds INTEGER DEFAULT 0,

    -- For quizzes
    quiz_score DECIMAL(5, 2),
    quiz_attempts INTEGER DEFAULT 0,
    quiz_passed BOOLEAN,

    -- Feedback
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    feedback_text TEXT,
    is_helpful BOOLEAN,

    -- Metadata
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    UNIQUE (employee_id, material_id)
);

-- Quiz questions for training materials
CREATE TABLE IF NOT EXISTS training_quiz_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    material_id UUID NOT NULL REFERENCES training_materials (
        id
    ) ON DELETE CASCADE,

    -- Question
    question_text TEXT NOT NULL,
    question_type TEXT NOT NULL CHECK (
        question_type IN (
            'multiple_choice', 'true_false', 'multiple_select', 'fill_blank'
        )
    ),

    -- Options (for multiple choice)
    -- [{"id": "a", "text": "Option A"}, {"id": "b", "text": "Option B"}]
    options JSONB,
    correct_answers TEXT [], -- ["a"] or ["a", "c"] for multiple select

    -- Explanation
    explanation TEXT, -- Shown after answering

    -- Display
    display_order INTEGER DEFAULT 0,

    created_at TIMESTAMPTZ DEFAULT now()
);

-- Quiz attempt records
CREATE TABLE IF NOT EXISTS training_quiz_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,
    material_id UUID NOT NULL REFERENCES training_materials (
        id
    ) ON DELETE CASCADE,
    progress_id UUID REFERENCES employee_training_progress (
        id
    ) ON DELETE CASCADE,

    -- Attempt
    attempt_number INTEGER NOT NULL,

    -- Answers
    -- [{"question_id": "uuid", "answer": "a", "correct": true}]
    answers JSONB NOT NULL,

    -- Score
    total_questions INTEGER NOT NULL,
    correct_answers INTEGER NOT NULL,
    score_percentage DECIMAL(5, 2) NOT NULL,
    passed BOOLEAN NOT NULL,

    -- Timing
    started_at TIMESTAMPTZ NOT NULL,
    completed_at TIMESTAMPTZ NOT NULL,
    time_taken_seconds INTEGER,

    created_at TIMESTAMPTZ DEFAULT now()
);

-- =====================================================
-- ONBOARDING FLOWS
-- =====================================================

-- Onboarding flow definitions
CREATE TABLE IF NOT EXISTS onboarding_flows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Flow info
    name TEXT NOT NULL,
    description TEXT,

    -- Target
    target_roles TEXT [] NOT NULL, -- ['technician', 'dispatcher']
    is_default BOOLEAN DEFAULT false,

    -- Status
    is_active BOOLEAN DEFAULT true,

    -- Steps count (calculated)
    total_steps INTEGER DEFAULT 0,

    -- Metadata
    created_by UUID REFERENCES employees (id),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Onboarding flow steps
CREATE TABLE IF NOT EXISTS onboarding_flow_steps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    flow_id UUID NOT NULL REFERENCES onboarding_flows (id) ON DELETE CASCADE,

    -- Step info
    title TEXT NOT NULL,
    description TEXT,
    step_type TEXT NOT NULL CHECK (
        step_type IN (
            'welcome', 'video', 'document', 'quiz', 'task', 'tour', 'completion'
        )
    ),

    -- Content
    content JSONB, -- Flexible content based on step_type
    /*
    For 'video': {"material_id": "uuid", "auto_play": true}
    For 'document': {"material_id": "uuid"}
    For 'quiz': {"material_id": "uuid", "passing_score": 80}
    For 'task': {"task_description": "...", "verification_type": "manual"}
    For 'tour': {"tour_id": "uuid", "steps": [...]}
    */

    -- Requirements
    is_required BOOLEAN DEFAULT true,
    can_skip BOOLEAN DEFAULT false,

    -- Display
    display_order INTEGER NOT NULL,
    icon TEXT,
    estimated_minutes INTEGER,

    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Employee onboarding progress
CREATE TABLE IF NOT EXISTS employee_onboarding_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,
    flow_id UUID NOT NULL REFERENCES onboarding_flows (id) ON DELETE CASCADE,
    -- Progress
    status TEXT NOT NULL CHECK (
        status IN ('not_started', 'in_progress', 'completed', 'abandoned')
    ) DEFAULT 'not_started',
    current_step_id UUID REFERENCES onboarding_flow_steps (id),
    current_step_order INTEGER DEFAULT 0,

    -- Completion
    steps_completed INTEGER DEFAULT 0,
    steps_total INTEGER,
    progress_percentage INTEGER DEFAULT 0,

    -- Timing
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    last_active_at TIMESTAMPTZ,

    -- Metadata
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    UNIQUE (employee_id, flow_id)
);

-- Employee step completion
CREATE TABLE IF NOT EXISTS employee_onboarding_step_completions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    progress_id UUID NOT NULL REFERENCES employee_onboarding_progress (
        id
    ) ON DELETE CASCADE,
    step_id UUID NOT NULL REFERENCES onboarding_flow_steps (
        id
    ) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,

    -- Completion
    status TEXT NOT NULL CHECK (
        status IN ('not_started', 'in_progress', 'completed', 'skipped')
    ) DEFAULT 'not_started',
    completed_at TIMESTAMPTZ,
    skipped_at TIMESTAMPTZ,
    skip_reason TEXT,

    -- Timing
    time_spent_seconds INTEGER DEFAULT 0,

    -- Verification (for tasks)
    verified_by UUID REFERENCES employees (id),
    verified_at TIMESTAMPTZ,
    verification_notes TEXT,

    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    UNIQUE (progress_id, step_id)
);

-- =====================================================
-- CONTEXTUAL HELP & TOOLTIPS
-- =====================================================

-- Help articles
CREATE TABLE IF NOT EXISTS help_articles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- NULL for system-wide
    -- DISABLED (single-tenant): company_id UUID REFERENCES companies (id) ON DELETE CASCADE,

    -- Article info
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    content_html TEXT,
    summary TEXT,

    -- Categorization
    -- 'getting_started', 'bookings', 'invoicing', 'reports', etc.
    category TEXT NOT NULL,
    tags TEXT [],

    -- Target
    target_roles TEXT [], -- Empty = all roles
    target_pages TEXT [], -- Page paths this helps with

    -- Visibility
    is_published BOOLEAN DEFAULT true,

    -- Engagement
    view_count INTEGER DEFAULT 0,
    helpful_count INTEGER DEFAULT 0,
    not_helpful_count INTEGER DEFAULT 0,
    helpfulness_score DECIMAL(5, 4), -- helpful / (helpful + not_helpful)

    -- SEO
    slug TEXT UNIQUE,
    meta_description TEXT,

    -- Display
    display_order INTEGER DEFAULT 0,

    -- Metadata
    created_by UUID REFERENCES employees (id),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- UI tooltips
CREATE TABLE IF NOT EXISTS ui_tooltips (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- NULL for system-wide
    -- DISABLED (single-tenant): company_id UUID REFERENCES companies (id) ON DELETE CASCADE,

    -- Location
    page_path TEXT NOT NULL, -- '/employee/bookings/create'
    element_id TEXT NOT NULL, -- 'customer-select', 'service-type-dropdown'

    -- Tooltip content
    title TEXT,
    content TEXT NOT NULL,
    placement TEXT CHECK (
        placement IN ('top', 'bottom', 'left', 'right', 'auto')
    ) DEFAULT 'auto',

    -- Type
    tooltip_type TEXT CHECK (
        tooltip_type IN ('info', 'help', 'warning', 'feature')
    ) DEFAULT 'help',

    -- Display conditions
    show_on_first_visit BOOLEAN DEFAULT true,
    show_always BOOLEAN DEFAULT false,
    show_for_roles TEXT [], -- Empty = all roles

    -- Interactive
    has_dismiss BOOLEAN DEFAULT true,
    can_snooze BOOLEAN DEFAULT false,
    snooze_days INTEGER DEFAULT 7,

    -- Priority
    display_order INTEGER DEFAULT 0,

    -- Status
    is_active BOOLEAN DEFAULT true,

    -- Metadata
    created_by UUID REFERENCES employees (id),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Employee tooltip interactions
CREATE TABLE IF NOT EXISTS employee_tooltip_interactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,
    tooltip_id UUID NOT NULL REFERENCES ui_tooltips (id) ON DELETE CASCADE,

    -- Interaction
    action TEXT NOT NULL CHECK (
        action IN ('viewed', 'dismissed', 'snoozed', 'clicked_learn_more')
    ),

    -- Timing
    snoozed_until TIMESTAMPTZ,

    created_at TIMESTAMPTZ DEFAULT now(),

    UNIQUE (employee_id, tooltip_id, action)
);

-- Interactive tours (step-by-step walkthroughs)
CREATE TABLE IF NOT EXISTS interactive_tours (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- NULL for system-wide
    -- DISABLED (single-tenant): company_id UUID REFERENCES companies (id) ON DELETE CASCADE,

    -- Tour info
    name TEXT NOT NULL,
    description TEXT,

    -- Target
    page_path TEXT NOT NULL,
    target_roles TEXT [],

    -- Trigger
    trigger_type TEXT CHECK (
        trigger_type IN ('first_visit', 'manual', 'feature_release')
    ) DEFAULT 'first_visit',

    -- Status
    is_active BOOLEAN DEFAULT true,

    -- Engagement
    started_count INTEGER DEFAULT 0,
    completed_count INTEGER DEFAULT 0,
    completion_rate DECIMAL(5, 4),

    -- Metadata
    created_by UUID REFERENCES employees (id),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Tour steps
CREATE TABLE IF NOT EXISTS interactive_tour_steps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tour_id UUID NOT NULL REFERENCES interactive_tours (id) ON DELETE CASCADE,

    -- Step info
    title TEXT NOT NULL,
    content TEXT NOT NULL,

    -- Target element
    target_element TEXT, -- CSS selector or element ID
    placement TEXT CHECK (
        placement IN ('top', 'bottom', 'left', 'right', 'center')
    ) DEFAULT 'auto',

    -- Behavior
    highlight_element BOOLEAN DEFAULT true,
    block_interaction BOOLEAN DEFAULT false,
    auto_advance BOOLEAN DEFAULT false,
    auto_advance_delay_ms INTEGER,

    -- Actions
    action_required BOOLEAN DEFAULT false,
    action_type TEXT CHECK (
        action_type IN ('click', 'input', 'navigate', 'none')
    ) DEFAULT 'none',
    action_target TEXT,

    -- Display
    display_order INTEGER NOT NULL,

    created_at TIMESTAMPTZ DEFAULT now()
);

-- Employee tour progress
CREATE TABLE IF NOT EXISTS employee_tour_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,
    tour_id UUID NOT NULL REFERENCES interactive_tours (id) ON DELETE CASCADE,

    -- Progress
    status TEXT NOT NULL CHECK (
        status IN ('not_started', 'in_progress', 'completed', 'skipped')
    ) DEFAULT 'not_started',
    current_step_order INTEGER DEFAULT 0,
    steps_completed INTEGER DEFAULT 0,

    -- Timing
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    last_viewed_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),

    UNIQUE (employee_id, tour_id)
);

-- =====================================================
-- CERTIFICATIONS & COMPLIANCE
-- =====================================================

-- Certifications (e.g., HVAC licenses, safety training)
CREATE TABLE IF NOT EXISTS employee_certifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,
    -- Certification info
    certification_name TEXT NOT NULL,
    certification_type TEXT, -- 'hvac_license', 'safety', 'epa_608', etc.
    issuing_organization TEXT,
    certification_number TEXT,

    -- Dates
    issued_date DATE,
    expiration_date DATE,
    renewal_date DATE,

    -- Status
    status TEXT CHECK (
        status IN ('active', 'expired', 'pending_renewal', 'suspended')
    ) DEFAULT 'active',

    -- Documents
    document_url TEXT,
    document_name TEXT,

    -- Reminders
    reminder_days_before_expiry INTEGER DEFAULT 30,
    reminder_sent BOOLEAN DEFAULT false,
    reminder_sent_at TIMESTAMPTZ,

    -- Verification
    verified_by UUID REFERENCES employees (id),
    verified_at TIMESTAMPTZ,

    -- Metadata
    created_by UUID REFERENCES employees (id),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- =====================================================
-- INDEXES
-- =====================================================

-- Training categories indexes
-- DISABLED (single-tenant): CREATE INDEX IF NOT EXISTS idx_training_categories_company ON training_categories (
-- DISABLED (single-tenant):     company_id
-- DISABLED (single-tenant): );
CREATE INDEX IF NOT EXISTS idx_training_categories_parent ON training_categories (
    parent_category_id
);
CREATE INDEX IF NOT EXISTS idx_training_categories_active ON training_categories (
    is_active
) WHERE is_active
= true;

-- Training materials indexes
-- DISABLED (single-tenant): CREATE INDEX IF NOT EXISTS idx_training_materials_company ON training_materials (
-- DISABLED (single-tenant):     company_id
-- DISABLED (single-tenant): );
CREATE INDEX IF NOT EXISTS idx_training_materials_category ON training_materials (
    category_id
);
CREATE INDEX IF NOT EXISTS idx_training_materials_type ON training_materials (
    content_type
);
CREATE INDEX IF NOT EXISTS idx_training_materials_published ON training_materials (
    is_published
) WHERE is_published
= true;
CREATE INDEX IF NOT EXISTS idx_training_materials_mandatory ON training_materials (
    is_mandatory
) WHERE is_mandatory
= true;
CREATE INDEX IF NOT EXISTS idx_training_materials_roles ON training_materials USING gin (
    required_for_roles
);

-- Employee training progress indexes
CREATE INDEX IF NOT EXISTS idx_emp_training_progress_employee ON employee_training_progress (
    employee_id
);
CREATE INDEX IF NOT EXISTS idx_emp_training_progress_material ON employee_training_progress (
    material_id
);
CREATE INDEX IF NOT EXISTS idx_emp_training_progress_status ON employee_training_progress (
    status
);
CREATE INDEX IF NOT EXISTS idx_emp_training_progress_completed ON employee_training_progress (
    completed_at
) WHERE completed_at IS NOT null;

-- Quiz indexes
CREATE INDEX IF NOT EXISTS idx_quiz_questions_material ON training_quiz_questions (
    material_id
);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_employee ON training_quiz_attempts (
    employee_id
);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_material ON training_quiz_attempts (
    material_id
);

-- Onboarding flow indexes
-- DISABLED (single-tenant): CREATE INDEX IF NOT EXISTS idx_onboarding_flows_company ON onboarding_flows (
-- DISABLED (single-tenant):     company_id
-- DISABLED (single-tenant): );
CREATE INDEX IF NOT EXISTS idx_onboarding_flows_active ON onboarding_flows (
    is_active
) WHERE is_active
= true;
CREATE INDEX IF NOT EXISTS idx_onboarding_flows_roles ON onboarding_flows USING gin (
    target_roles
);
CREATE INDEX IF NOT EXISTS idx_onboarding_steps_flow ON onboarding_flow_steps (
    flow_id
);
CREATE INDEX IF NOT EXISTS idx_onboarding_steps_order ON onboarding_flow_steps (
    flow_id, display_order
);

-- Employee onboarding progress indexes
CREATE INDEX IF NOT EXISTS idx_emp_onboarding_progress_employee ON employee_onboarding_progress (
    employee_id
);
CREATE INDEX IF NOT EXISTS idx_emp_onboarding_progress_flow ON employee_onboarding_progress (
    flow_id
);
CREATE INDEX IF NOT EXISTS idx_emp_onboarding_progress_status ON employee_onboarding_progress (
    status
);
CREATE INDEX IF NOT EXISTS idx_emp_onboarding_step_completions_progress ON employee_onboarding_step_completions (
    progress_id
);
CREATE INDEX IF NOT EXISTS idx_emp_onboarding_step_completions_employee ON employee_onboarding_step_completions (
    employee_id
);

-- Help articles indexes
-- DISABLED (single-tenant): CREATE INDEX IF NOT EXISTS idx_help_articles_company ON help_articles (
-- DISABLED (single-tenant):     company_id
-- DISABLED (single-tenant): );
CREATE INDEX IF NOT EXISTS idx_help_articles_category ON help_articles (
    category
);
CREATE INDEX IF NOT EXISTS idx_help_articles_published ON help_articles (
    is_published
) WHERE is_published
= true;
CREATE INDEX IF NOT EXISTS idx_help_articles_slug ON help_articles (
    slug
) WHERE slug IS NOT null;
CREATE INDEX IF NOT EXISTS idx_help_articles_roles ON help_articles USING gin (
    target_roles
);
CREATE INDEX IF NOT EXISTS idx_help_articles_pages ON help_articles USING gin (
    target_pages
);

-- UI tooltips indexes
-- DISABLED (single-tenant): -- DISABLED (single-tenant): CREATE INDEX IF NOT EXISTS idx_tooltips_company ON ui_tooltips (company_id);
CREATE INDEX IF NOT EXISTS idx_tooltips_page ON ui_tooltips (page_path);
CREATE INDEX IF NOT EXISTS idx_tooltips_element ON ui_tooltips (
    page_path, element_id
);
CREATE INDEX IF NOT EXISTS idx_tooltips_active ON ui_tooltips (
    is_active
) WHERE is_active
= true;
CREATE INDEX IF NOT EXISTS idx_tooltip_interactions_employee ON employee_tooltip_interactions (
    employee_id
);

-- Interactive tours indexes
-- DISABLED (single-tenant): -- DISABLED (single-tenant): CREATE INDEX IF NOT EXISTS idx_tours_company ON interactive_tours (company_id);
CREATE INDEX IF NOT EXISTS idx_tours_page ON interactive_tours (page_path);
CREATE INDEX IF NOT EXISTS idx_tours_active ON interactive_tours (
    is_active
) WHERE is_active
= true;
CREATE INDEX IF NOT EXISTS idx_tour_steps_tour ON interactive_tour_steps (
    tour_id
);
CREATE INDEX IF NOT EXISTS idx_tour_progress_employee ON employee_tour_progress (
    employee_id
);
CREATE INDEX IF NOT EXISTS idx_tour_progress_tour ON employee_tour_progress (
    tour_id
);

-- Certifications indexes
CREATE INDEX IF NOT EXISTS idx_certifications_employee ON employee_certifications (
    employee_id
);
-- DISABLED (single-tenant): CREATE INDEX IF NOT EXISTS idx_certifications_company ON employee_certifications (
-- DISABLED (single-tenant):     company_id
-- DISABLED (single-tenant): );
CREATE INDEX IF NOT EXISTS idx_certifications_status ON employee_certifications (
    status
);
CREATE INDEX IF NOT EXISTS idx_certifications_expiration ON employee_certifications (
    expiration_date
) WHERE expiration_date IS NOT null;

-- =====================================================
-- RLS POLICIES
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE training_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_training_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding_flows ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding_flow_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_onboarding_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_onboarding_step_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE help_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE ui_tooltips ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_tooltip_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE interactive_tours ENABLE ROW LEVEL SECURITY;
ALTER TABLE interactive_tour_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_tour_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_certifications ENABLE ROW LEVEL SECURITY;

-- Training materials policies
-- DISABLED (single-tenant): CREATE POLICY "Employees view published training materials"
-- DISABLED (single-tenant): ON training_materials FOR SELECT
-- DISABLED (single-tenant): USING (
-- DISABLED (single-tenant):     is_published = true
-- DISABLED (single-tenant):     AND (
-- DISABLED (single-tenant):         company_id IN (
-- DISABLED (single-tenant):             SELECT company_id FROM employees
-- DISABLED (single-tenant):             WHERE id = auth.uid() AND active = true
-- DISABLED (single-tenant):         )
-- DISABLED (single-tenant):         OR company_id IS null -- System-wide materials
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant): );

-- DISABLED (single-tenant): CREATE POLICY "Managers manage training materials"
-- DISABLED (single-tenant): ON training_materials FOR ALL
-- DISABLED (single-tenant): USING (
-- DISABLED (single-tenant):     company_id IN (
-- DISABLED (single-tenant):         SELECT company_id FROM employees
-- DISABLED (single-tenant):         WHERE
-- DISABLED (single-tenant):             id = auth.uid()
-- DISABLED (single-tenant):             AND active = true
-- DISABLED (single-tenant):             AND position IN ('admin', 'manager')
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant): );

-- Employee training progress policies
-- DISABLED (single-tenant): CREATE POLICY "Employees view own training progress"
-- DISABLED (single-tenant): ON employee_training_progress FOR SELECT
-- DISABLED (single-tenant): USING (
-- DISABLED (single-tenant):     employee_id = auth.uid()
-- DISABLED (single-tenant):     OR EXISTS (
-- DISABLED (single-tenant):         SELECT 1 FROM employees
-- DISABLED (single-tenant):         WHERE
-- DISABLED (single-tenant):             employees.id = auth.uid()
-- DISABLED (single-tenant):             AND employees.company_id = employee_training_progress.company_id
-- DISABLED (single-tenant):             AND employees.status = 'active'
-- DISABLED (single-tenant):             AND employees.position IN ('admin', 'manager')
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant): );

CREATE POLICY "Employees manage own training progress"
ON employee_training_progress FOR INSERT
WITH CHECK (employee_id = auth.uid());

CREATE POLICY "Employees update own training progress"
ON employee_training_progress FOR UPDATE
USING (employee_id = auth.uid());

-- Onboarding policies
-- DISABLED (single-tenant): CREATE POLICY "Employees view onboarding flows"
-- DISABLED (single-tenant): ON onboarding_flows FOR SELECT
-- DISABLED (single-tenant): USING (
-- DISABLED (single-tenant):     is_active = true
-- DISABLED (single-tenant):     AND company_id IN (
-- DISABLED (single-tenant):         SELECT company_id
-- DISABLED (single-tenant):         FROM employees
-- DISABLED (single-tenant):         WHERE id = auth.uid() AND active = true
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant): );

-- DISABLED (single-tenant): CREATE POLICY "Managers manage onboarding flows"
-- DISABLED (single-tenant): ON onboarding_flows FOR ALL
-- DISABLED (single-tenant): USING (
-- DISABLED (single-tenant):     company_id IN (
-- DISABLED (single-tenant):         SELECT company_id FROM employees
-- DISABLED (single-tenant):         WHERE
-- DISABLED (single-tenant):             id = auth.uid()
-- DISABLED (single-tenant):             AND active = true
-- DISABLED (single-tenant):             AND position IN ('admin', 'manager')
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant): );

-- Help articles policies
-- DISABLED (single-tenant): CREATE POLICY "Employees view help articles"
-- DISABLED (single-tenant): ON help_articles FOR SELECT
-- DISABLED (single-tenant): USING (
-- DISABLED (single-tenant):     is_published = true
-- DISABLED (single-tenant):     AND (
-- DISABLED (single-tenant):         company_id IN (
-- DISABLED (single-tenant):             SELECT company_id FROM employees
-- DISABLED (single-tenant):             WHERE id = auth.uid() AND active = true
-- DISABLED (single-tenant):         )
-- DISABLED (single-tenant):         OR company_id IS null -- System-wide articles
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant): );

-- DISABLED (single-tenant): CREATE POLICY "Managers manage help articles"
-- DISABLED (single-tenant): ON help_articles FOR ALL
-- DISABLED (single-tenant): USING (
-- DISABLED (single-tenant):     company_id IN (
-- DISABLED (single-tenant):         SELECT company_id FROM employees
-- DISABLED (single-tenant):         WHERE
-- DISABLED (single-tenant):             id = auth.uid()
-- DISABLED (single-tenant):             AND active = true
-- DISABLED (single-tenant):             AND position IN ('admin', 'manager')
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant):     OR company_id IS null -- System admins only
-- DISABLED (single-tenant): );

-- Tooltips policies
-- DISABLED (single-tenant): CREATE POLICY "Employees view tooltips"
-- DISABLED (single-tenant): ON ui_tooltips FOR SELECT
-- DISABLED (single-tenant): USING (
-- DISABLED (single-tenant):     is_active = true
-- DISABLED (single-tenant):     AND (
-- DISABLED (single-tenant):         company_id IN (
-- DISABLED (single-tenant):             SELECT company_id FROM employees
-- DISABLED (single-tenant):             WHERE id = auth.uid() AND active = true
-- DISABLED (single-tenant):         )
-- DISABLED (single-tenant):         OR company_id IS null -- System-wide tooltips
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant): );

-- DISABLED (single-tenant): CREATE POLICY "Managers manage tooltips"
-- DISABLED (single-tenant): ON ui_tooltips FOR ALL
-- DISABLED (single-tenant): USING (
-- DISABLED (single-tenant):     company_id IN (
-- DISABLED (single-tenant):         SELECT company_id FROM employees
-- DISABLED (single-tenant):         WHERE
-- DISABLED (single-tenant):             id = auth.uid()
-- DISABLED (single-tenant):             AND active = true
-- DISABLED (single-tenant):             AND position IN ('admin', 'manager')
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant):     OR company_id IS null -- System admins only
-- DISABLED (single-tenant): );

-- Employee interactions (self only)
CREATE POLICY "Employees manage own interactions"
ON employee_tooltip_interactions FOR ALL
USING (employee_id = auth.uid());

-- Tours policies
-- DISABLED (single-tenant): CREATE POLICY "Employees view tours"
-- DISABLED (single-tenant): ON interactive_tours FOR SELECT
-- DISABLED (single-tenant): USING (
-- DISABLED (single-tenant):     is_active = true
-- DISABLED (single-tenant):     AND (
-- DISABLED (single-tenant):         company_id IN (
-- DISABLED (single-tenant):             SELECT company_id FROM employees
-- DISABLED (single-tenant):             WHERE id = auth.uid() AND active = true
-- DISABLED (single-tenant):         )
-- DISABLED (single-tenant):         OR company_id IS null -- System-wide tours
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant): );

CREATE POLICY "Employees view own tour progress"
ON employee_tour_progress FOR SELECT
USING (employee_id = auth.uid());

CREATE POLICY "Employees manage own tour progress"
ON employee_tour_progress FOR INSERT
WITH CHECK (employee_id = auth.uid());

CREATE POLICY "Employees update own tour progress"
ON employee_tour_progress FOR UPDATE
USING (employee_id = auth.uid());

-- Certifications policies
-- DISABLED (single-tenant): CREATE POLICY "Employees view own certifications"
-- DISABLED (single-tenant): ON employee_certifications FOR SELECT
-- DISABLED (single-tenant): USING (
-- DISABLED (single-tenant):     employee_id = auth.uid()
-- DISABLED (single-tenant):     OR EXISTS (
-- DISABLED (single-tenant):         SELECT 1 FROM employees
-- DISABLED (single-tenant):         WHERE
-- DISABLED (single-tenant):             employees.id = auth.uid()
-- DISABLED (single-tenant):             AND employees.company_id = employee_certifications.company_id
-- DISABLED (single-tenant):             AND employees.status = 'active'
-- DISABLED (single-tenant):             AND employees.position IN ('admin', 'manager')
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant): );

-- DISABLED (single-tenant): CREATE POLICY "Managers manage certifications"
-- DISABLED (single-tenant): ON employee_certifications FOR ALL
-- DISABLED (single-tenant): USING (
-- DISABLED (single-tenant):     company_id IN (
-- DISABLED (single-tenant):         SELECT company_id FROM employees
-- DISABLED (single-tenant):         WHERE
-- DISABLED (single-tenant):             id = auth.uid()
-- DISABLED (single-tenant):             AND active = true
-- DISABLED (single-tenant):             AND position IN ('admin', 'manager')
-- DISABLED (single-tenant):     )
-- DISABLED (single-tenant): );

-- Service role full access for all tables
CREATE POLICY "Service role full access" ON training_categories FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON training_materials FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON employee_training_progress FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON training_quiz_questions FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON training_quiz_attempts FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON onboarding_flows FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON onboarding_flow_steps FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON employee_onboarding_progress FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON employee_onboarding_step_completions FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON help_articles FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON ui_tooltips FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON employee_tooltip_interactions FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON interactive_tours FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON interactive_tour_steps FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON employee_tour_progress FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
CREATE POLICY "Service role full access" ON employee_certifications FOR ALL USING (
    auth.jwt() ->> 'role' = 'service_role'
);
