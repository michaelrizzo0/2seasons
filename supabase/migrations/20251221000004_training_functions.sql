-- =====================================================
-- TRAINING & ONBOARDING SYSTEM - DATABASE FUNCTIONS
-- Business logic for training and onboarding
-- =====================================================

-- =====================================================
-- TRAINING PROGRESS FUNCTIONS
-- =====================================================

-- Start training material
CREATE OR REPLACE FUNCTION start_training_material(
    p_employee_id UUID,
    p_material_id UUID
)
RETURNS UUID AS $$
DECLARE
  v_progress_id UUID;
  v_company_id UUID;
BEGIN
  -- Get employee's company
  SELECT company_id INTO v_company_id
  FROM employees
  WHERE id = p_employee_id;

  -- Create or update progress record
  INSERT INTO employee_training_progress (
    employee_id,
    material_id,
    company_id,
    status,
    started_at
  )
  VALUES (
    p_employee_id,
    p_material_id,
    v_company_id,
    'in_progress',
    NOW()
  )
  ON CONFLICT (employee_id, material_id) DO UPDATE
  SET
    status = 'in_progress',
    started_at = COALESCE(employee_training_progress.started_at, NOW()),
    updated_at = NOW()
  RETURNING id INTO v_progress_id;

  -- Increment view count
  UPDATE training_materials
  SET view_count = view_count + 1
  WHERE id = p_material_id;

  RETURN v_progress_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update training progress
CREATE OR REPLACE FUNCTION update_training_progress(
    p_progress_id UUID,
    p_progress_percentage INTEGER DEFAULT NULL,
    p_last_position_seconds INTEGER DEFAULT NULL,
    p_time_spent_seconds INTEGER DEFAULT NULL
)
RETURNS VOID AS $$
BEGIN
  UPDATE employee_training_progress
  SET
    progress_percentage = COALESCE(p_progress_percentage, progress_percentage),
    last_position_seconds = COALESCE(p_last_position_seconds, last_position_seconds),
    time_spent_seconds = COALESCE(p_time_spent_seconds, time_spent_seconds),
    updated_at = NOW()
  WHERE id = p_progress_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Complete training material
CREATE OR REPLACE FUNCTION complete_training_material(
    p_progress_id UUID,
    p_rating INTEGER DEFAULT NULL,
    p_feedback_text TEXT DEFAULT NULL,
    p_is_helpful BOOLEAN DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
  v_material_id UUID;
BEGIN
  -- Get material ID
  SELECT material_id INTO v_material_id
  FROM employee_training_progress
  WHERE id = p_progress_id;

  -- Update progress
  UPDATE employee_training_progress
  SET
    status = 'completed',
    progress_percentage = 100,
    completed_at = NOW(),
    rating = p_rating,
    feedback_text = p_feedback_text,
    is_helpful = p_is_helpful,
    updated_at = NOW()
  WHERE id = p_progress_id;

  -- Update material stats
  UPDATE training_materials
  SET
    completion_count = completion_count + 1,
    avg_rating = (
      SELECT AVG(rating)
      FROM employee_training_progress
      WHERE material_id = v_material_id
      AND rating IS NOT NULL
    )
  WHERE id = v_material_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get employee training dashboard
CREATE OR REPLACE FUNCTION get_employee_training_dashboard(
    p_employee_id UUID
)
RETURNS TABLE (
    total_materials INTEGER,
    completed_materials INTEGER,
    in_progress_materials INTEGER,
    mandatory_pending INTEGER,
    total_time_spent_seconds INTEGER,
    avg_completion_rate DECIMAL(5, 2),
    certifications_expiring_soon INTEGER
) AS $$
BEGIN
  RETURN QUERY
  WITH employee_company AS (
    SELECT company_id FROM employees WHERE id = p_employee_id
  ),
  material_stats AS (
    SELECT
      COUNT(DISTINCT tm.id) as total,
      COUNT(DISTINCT CASE WHEN etp.status = 'completed' THEN tm.id END) as completed,
      COUNT(DISTINCT CASE WHEN etp.status = 'in_progress' THEN tm.id END) as in_progress,
      COUNT(DISTINCT CASE WHEN tm.is_mandatory AND (etp.status IS NULL OR etp.status != 'completed') THEN tm.id END) as mandatory_pending,
      COALESCE(SUM(etp.time_spent_seconds), 0) as time_spent
    FROM training_materials tm
    CROSS JOIN employee_company ec
    LEFT JOIN employee_training_progress etp
      ON etp.material_id = tm.id AND etp.employee_id = p_employee_id
    WHERE tm.company_id = ec.company_id
      AND tm.is_published = true
  ),
  cert_stats AS (
    SELECT COUNT(*) as expiring_soon
    FROM employee_certifications
    WHERE employee_id = p_employee_id
      AND active = true
      AND expiration_date IS NOT NULL
      AND expiration_date <= CURRENT_DATE + INTERVAL '30 days'
  )
  SELECT
    ms.total::INTEGER,
    ms.completed::INTEGER,
    ms.in_progress::INTEGER,
    ms.mandatory_pending::INTEGER,
    ms.time_spent::INTEGER,
    CASE WHEN ms.total > 0 THEN (ms.completed::DECIMAL / ms.total * 100) ELSE 0 END,
    cs.expiring_soon::INTEGER
  FROM material_stats ms
  CROSS JOIN cert_stats cs;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get recommended training materials for employee
CREATE OR REPLACE FUNCTION get_recommended_training_materials(
    p_employee_id UUID,
    p_limit INTEGER DEFAULT 10
)
RETURNS TABLE (
    material_id UUID,
    title TEXT,
    description TEXT,
    content_type TEXT,
    difficulty_level TEXT,
    video_duration_seconds INTEGER,
    is_mandatory BOOLEAN,
    relevance_score INTEGER
) AS $$
BEGIN
  RETURN QUERY
  WITH employee_info AS (
    SELECT role, company_id
    FROM employees
    WHERE id = p_employee_id
  ),
  completed_materials AS (
    SELECT material_id
    FROM employee_training_progress
    WHERE employee_id = p_employee_id
    AND status = 'completed'
  )
  SELECT
    tm.id,
    tm.title,
    tm.description,
    tm.content_type,
    tm.difficulty_level,
    tm.video_duration_seconds,
    tm.is_mandatory,
    -- Relevance score calculation
    (
      CASE WHEN tm.is_mandatory THEN 100 ELSE 0 END +
      CASE WHEN ei.position = ANY(tm.required_for_roles) THEN 50 ELSE 0 END +
      CASE WHEN tm.difficulty_level = 'beginner' THEN 30 ELSE 0 END +
      (tm.avg_rating * 10)::INTEGER
    ) as relevance_score
  FROM training_materials tm
  CROSS JOIN employee_info ei
  WHERE tm.company_id = ei.company_id
    AND tm.is_published = true
    AND tm.id NOT IN (SELECT material_id FROM completed_materials)
  ORDER BY relevance_score DESC, tm.display_order ASC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- QUIZ FUNCTIONS
-- =====================================================

-- Submit quiz attempt
CREATE OR REPLACE FUNCTION submit_quiz_attempt(
    p_employee_id UUID,
    p_material_id UUID,
    p_answers JSONB
)
RETURNS TABLE (
    attempt_id UUID,
    score_percentage DECIMAL(5, 2),
    passed BOOLEAN,
    correct_count INTEGER,
    total_count INTEGER
) AS $$
DECLARE
  v_attempt_id UUID;
  v_progress_id UUID;
  v_attempt_number INTEGER;
  v_total_questions INTEGER;
  v_correct_answers INTEGER;
  v_score_percentage DECIMAL(5,2);
  v_passed BOOLEAN;
  v_passing_score DECIMAL(5,2) := 80.0;
BEGIN
  -- Get or create progress record
  SELECT id INTO v_progress_id
  FROM employee_training_progress
  WHERE employee_id = p_employee_id
  AND material_id = p_material_id;

  IF v_progress_id IS NULL THEN
    v_progress_id := start_training_material(p_employee_id, p_material_id);
  END IF;

  -- Get attempt number
  SELECT COALESCE(MAX(attempt_number), 0) + 1 INTO v_attempt_number
  FROM training_quiz_attempts
  WHERE employee_id = p_employee_id
  AND material_id = p_material_id;

  -- Count questions and correct answers
  SELECT
    COUNT(*),
    COUNT(*) FILTER (WHERE jsonb_array_elements(p_answers)->>'correct' = 'true')
  INTO v_total_questions, v_correct_answers
  FROM jsonb_array_elements(p_answers);

  -- Calculate score
  v_score_percentage := (v_correct_answers::DECIMAL / v_total_questions * 100)::DECIMAL(5,2);
  v_passed := v_score_percentage >= v_passing_score;

  -- Create attempt record
  INSERT INTO training_quiz_attempts (
    employee_id,
    material_id,
    progress_id,
    attempt_number,
    answers,
    total_questions,
    correct_answers,
    score_percentage,
    passed,
    started_at,
    completed_at
  )
  VALUES (
    p_employee_id,
    p_material_id,
    v_progress_id,
    v_attempt_number,
    p_answers,
    v_total_questions,
    v_correct_answers,
    v_score_percentage,
    v_passed,
    NOW(),
    NOW()
  )
  RETURNING id INTO v_attempt_id;

  -- Update progress record
  UPDATE employee_training_progress
  SET
    quiz_score = v_score_percentage,
    quiz_attempts = v_attempt_number,
    quiz_passed = v_passed,
    status = CASE WHEN v_passed THEN 'completed' ELSE 'in_progress' END,
    completed_at = CASE WHEN v_passed THEN NOW() ELSE completed_at END,
    updated_at = NOW()
  WHERE id = v_progress_id;

  -- If passed, update completion count
  IF v_passed THEN
    PERFORM complete_training_material(v_progress_id);
  END IF;

  RETURN QUERY SELECT v_attempt_id, v_score_percentage, v_passed, v_correct_answers, v_total_questions;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- ONBOARDING FUNCTIONS
-- =====================================================

-- Start onboarding for employee
CREATE OR REPLACE FUNCTION start_employee_onboarding(
    p_employee_id UUID,
    p_flow_id UUID DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_progress_id UUID;
  v_flow_id UUID;
  v_company_id UUID;
  v_employee_role TEXT;
  v_steps_total INTEGER;
BEGIN
  -- Get employee info
  SELECT company_id, role INTO v_company_id, v_employee_role
  FROM employees
  WHERE id = p_employee_id;

  -- If no flow specified, find default for role
  IF p_flow_id IS NULL THEN
    SELECT id INTO v_flow_id
    FROM onboarding_flows
    WHERE company_id = v_company_id
      AND is_active = true
      AND v_employee_role = ANY(target_roles)
      AND is_default = true
    LIMIT 1;

    -- If no default, get any matching flow
    IF v_flow_id IS NULL THEN
      SELECT id INTO v_flow_id
      FROM onboarding_flows
      WHERE company_id = v_company_id
        AND is_active = true
        AND v_employee_role = ANY(target_roles)
      ORDER BY created_at DESC
      LIMIT 1;
    END IF;
  ELSE
    v_flow_id := p_flow_id;
  END IF;

  IF v_flow_id IS NULL THEN
    RAISE EXCEPTION 'No onboarding flow found for employee role: %', v_employee_role;
  END IF;

  -- Count total steps
  SELECT COUNT(*) INTO v_steps_total
  FROM onboarding_flow_steps
  WHERE flow_id = v_flow_id;

  -- Create progress record
  INSERT INTO employee_onboarding_progress (
    employee_id,
    flow_id,
    company_id,
    status,
    steps_total,
    started_at,
    last_active_at
  )
  VALUES (
    p_employee_id,
    v_flow_id,
    v_company_id,
    'in_progress',
    v_steps_total,
    NOW(),
    NOW()
  )
  ON CONFLICT (employee_id, flow_id) DO UPDATE
  SET
    status = 'in_progress',
    last_active_at = NOW(),
    updated_at = NOW()
  RETURNING id INTO v_progress_id;

  RETURN v_progress_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Complete onboarding step
CREATE OR REPLACE FUNCTION complete_onboarding_step(
    p_progress_id UUID,
    p_step_id UUID,
    p_skip BOOLEAN DEFAULT FALSE,
    p_skip_reason TEXT DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
  v_employee_id UUID;
  v_flow_id UUID;
  v_next_step_id UUID;
  v_next_step_order INTEGER;
  v_steps_completed INTEGER;
  v_steps_total INTEGER;
  v_progress_percentage INTEGER;
BEGIN
  -- Get progress info
  SELECT employee_id, flow_id, steps_total
  INTO v_employee_id, v_flow_id, v_steps_total
  FROM employee_onboarding_progress
  WHERE id = p_progress_id;

  -- Create or update step completion
  INSERT INTO employee_onboarding_step_completions (
    progress_id,
    step_id,
    employee_id,
    status,
    completed_at,
    skipped_at,
    skip_reason
  )
  VALUES (
    p_progress_id,
    p_step_id,
    v_employee_id,
    CASE WHEN p_skip THEN 'skipped' ELSE 'completed' END,
    CASE WHEN NOT p_skip THEN NOW() END,
    CASE WHEN p_skip THEN NOW() END,
    p_skip_reason
  )
  ON CONFLICT (progress_id, step_id) DO UPDATE
  SET
    status = CASE WHEN p_skip THEN 'skipped' ELSE 'completed' END,
    completed_at = CASE WHEN NOT p_skip THEN NOW() ELSE employee_onboarding_step_completions.completed_at END,
    skipped_at = CASE WHEN p_skip THEN NOW() ELSE employee_onboarding_step_completions.skipped_at END,
    skip_reason = COALESCE(p_skip_reason, employee_onboarding_step_completions.skip_reason),
    updated_at = NOW();

  -- Get next step
  SELECT id, display_order INTO v_next_step_id, v_next_step_order
  FROM onboarding_flow_steps
  WHERE flow_id = v_flow_id
    AND display_order > (
      SELECT display_order
      FROM onboarding_flow_steps
      WHERE id = p_step_id
    )
  ORDER BY display_order ASC
  LIMIT 1;

  -- Count completed steps
  SELECT COUNT(*) INTO v_steps_completed
  FROM employee_onboarding_step_completions
  WHERE progress_id = p_progress_id
    AND status IN ('completed', 'skipped');

  -- Calculate progress
  v_progress_percentage := (v_steps_completed::DECIMAL / v_steps_total * 100)::INTEGER;

  -- Update progress
  UPDATE employee_onboarding_progress
  SET
    current_step_id = v_next_step_id,
    current_step_order = v_next_step_order,
    steps_completed = v_steps_completed,
    progress_percentage = v_progress_percentage,
    status = CASE WHEN v_next_step_id IS NULL THEN 'completed' ELSE 'in_progress' END,
    completed_at = CASE WHEN v_next_step_id IS NULL THEN NOW() ELSE completed_at END,
    last_active_at = NOW(),
    updated_at = NOW()
  WHERE id = p_progress_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get employee onboarding status
CREATE OR REPLACE FUNCTION get_employee_onboarding_status(
    p_employee_id UUID
)
RETURNS TABLE (
    progress_id UUID,
    flow_name TEXT,
    status TEXT,
    progress_percentage INTEGER,
    steps_completed INTEGER,
    steps_total INTEGER,
    current_step_title TEXT,
    started_at TIMESTAMPTZ,
    last_active_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    eop.id,
    of.name,
    eop.status,
    eop.progress_percentage,
    eop.steps_completed,
    eop.steps_total,
    ofs.title,
    eop.started_at,
    eop.last_active_at
  FROM employee_onboarding_progress eop
  JOIN onboarding_flows of ON of.id = eop.flow_id
  LEFT JOIN onboarding_flow_steps ofs ON ofs.id = eop.current_step_id
  WHERE eop.employee_id = p_employee_id
    AND eop.status IN ('not_started', 'in_progress')
  ORDER BY eop.last_active_at DESC
  LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- HELP & TOOLTIP FUNCTIONS
-- =====================================================

-- Get contextual help for page
CREATE OR REPLACE FUNCTION get_contextual_help(
    p_employee_id UUID,
    p_page_path TEXT
)
RETURNS TABLE (
    article_id UUID,
    title TEXT,
    summary TEXT,
    category TEXT,
    view_count INTEGER,
    helpfulness_score DECIMAL(5, 4)
) AS $$
DECLARE
  v_company_id UUID;
  v_employee_role TEXT;
BEGIN
  -- Get employee info
  SELECT company_id, role INTO v_company_id, v_employee_role
  FROM employees
  WHERE id = p_employee_id;

  RETURN QUERY
  SELECT
    ha.id,
    ha.title,
    ha.summary,
    ha.category,
    ha.view_count,
    ha.helpfulness_score
  FROM help_articles ha
  WHERE ha.is_published = true
    AND (ha.company_id = v_company_id OR ha.company_id IS NULL)
    AND (ha.target_roles IS NULL OR ha.target_roles = '{}' OR v_employee_role = ANY(ha.target_roles))
    AND (p_page_path = ANY(ha.target_pages) OR ha.target_pages IS NULL OR ha.target_pages = '{}')
  ORDER BY ha.display_order ASC, ha.view_count DESC
  LIMIT 10;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get active tooltips for page
CREATE OR REPLACE FUNCTION get_page_tooltips(
    p_employee_id UUID,
    p_page_path TEXT
)
RETURNS TABLE (
    tooltip_id UUID,
    element_id TEXT,
    title TEXT,
    content TEXT,
    placement TEXT,
    tooltip_type TEXT,
    should_show BOOLEAN
) AS $$
DECLARE
  v_company_id UUID;
  v_employee_role TEXT;
BEGIN
  -- Get employee info
  SELECT company_id, role INTO v_company_id, v_employee_role
  FROM employees
  WHERE id = p_employee_id;

  RETURN QUERY
  SELECT
    ut.id,
    ut.element_id,
    ut.title,
    ut.content,
    ut.placement,
    ut.tooltip_type,
    -- Determine if should show
    (
      ut.show_always = true
      OR (
        ut.show_on_first_visit = true
        AND NOT EXISTS (
          SELECT 1 FROM employee_tooltip_interactions eti
          WHERE eti.employee_id = p_employee_id
          AND eti.tooltip_id = ut.id
          AND eti.action = 'viewed'
        )
      )
      OR (
        EXISTS (
          SELECT 1 FROM employee_tooltip_interactions eti
          WHERE eti.employee_id = p_employee_id
          AND eti.tooltip_id = ut.id
          AND eti.action = 'snoozed'
          AND eti.snoozed_until > NOW()
        )
      )
    ) as should_show
  FROM ui_tooltips ut
  WHERE ut.is_active = true
    AND ut.page_path = p_page_path
    AND (ut.company_id = v_company_id OR ut.company_id IS NULL)
    AND (ut.show_for_roles IS NULL OR ut.show_for_roles = '{}' OR v_employee_role = ANY(ut.show_for_roles))
    AND NOT EXISTS (
      SELECT 1 FROM employee_tooltip_interactions eti
      WHERE eti.employee_id = p_employee_id
      AND eti.tooltip_id = ut.id
      AND eti.action = 'dismissed'
    )
  ORDER BY ut.display_order ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Record tooltip interaction
CREATE OR REPLACE FUNCTION record_tooltip_interaction(
    p_employee_id UUID,
    p_tooltip_id UUID,
    p_action TEXT,
    p_snooze_days INTEGER DEFAULT 7
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO employee_tooltip_interactions (
    employee_id,
    tooltip_id,
    action,
    snoozed_until
  )
  VALUES (
    p_employee_id,
    p_tooltip_id,
    p_action,
    CASE WHEN p_action = 'snoozed' THEN NOW() + (p_snooze_days || ' days')::INTERVAL ELSE NULL END
  )
  ON CONFLICT (employee_id, tooltip_id, action) DO UPDATE
  SET
    snoozed_until = CASE WHEN p_action = 'snoozed' THEN NOW() + (p_snooze_days || ' days')::INTERVAL ELSE employee_tooltip_interactions.snoozed_until END,
    created_at = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- CERTIFICATION FUNCTIONS
-- =====================================================

-- Check for expiring certifications
CREATE OR REPLACE FUNCTION check_expiring_certifications(
    p_company_id UUID,
    p_days_before INTEGER DEFAULT 30
)
RETURNS TABLE (
    employee_id UUID,
    employee_name TEXT,
    certification_name TEXT,
    expiration_date DATE,
    days_until_expiry INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    ec.employee_id,
    e.first_name || ' ' || e.last_name,
    ec.certification_name,
    ec.expiration_date,
    (ec.expiration_date - CURRENT_DATE)::INTEGER
  FROM employee_certifications ec
  JOIN employees e ON e.id = ec.employee_id
  WHERE ec.company_id = p_company_id
    AND ec.status = 'active'
    AND ec.expiration_date IS NOT NULL
    AND ec.expiration_date <= CURRENT_DATE + (p_days_before || ' days')::INTERVAL
  ORDER BY ec.expiration_date ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update certification status based on expiration
CREATE OR REPLACE FUNCTION update_certification_statuses()
RETURNS INTEGER AS $$
DECLARE
  v_updated_count INTEGER;
BEGIN
  -- Mark certifications as expired
  UPDATE employee_certifications
  SET status = 'expired'
  WHERE active = true
    AND expiration_date IS NOT NULL
    AND expiration_date < CURRENT_DATE;

  GET DIAGNOSTICS v_updated_count = ROW_COUNT;

  -- Mark certifications as pending renewal (30 days before)
  UPDATE employee_certifications
  SET status = 'pending_renewal'
  WHERE active = true
    AND expiration_date IS NOT NULL
    AND expiration_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days';

  RETURN v_updated_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- AUTO-UPDATE TRIGGERS
-- =====================================================

-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to all tables with updated_at
CREATE TRIGGER update_training_categories_updated_at BEFORE UPDATE ON training_categories FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_training_materials_updated_at BEFORE UPDATE ON training_materials FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_employee_training_progress_updated_at BEFORE UPDATE ON employee_training_progress FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_onboarding_flows_updated_at BEFORE UPDATE ON onboarding_flows FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_onboarding_flow_steps_updated_at BEFORE UPDATE ON onboarding_flow_steps FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_employee_onboarding_progress_updated_at BEFORE UPDATE ON employee_onboarding_progress FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_employee_onboarding_step_completions_updated_at BEFORE UPDATE ON employee_onboarding_step_completions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_help_articles_updated_at BEFORE UPDATE ON help_articles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_ui_tooltips_updated_at BEFORE UPDATE ON ui_tooltips FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_employee_tour_progress_updated_at BEFORE UPDATE ON employee_tour_progress FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_employee_certifications_updated_at BEFORE UPDATE ON employee_certifications FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
