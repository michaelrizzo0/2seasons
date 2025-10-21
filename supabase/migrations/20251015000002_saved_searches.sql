-- Saved Searches Feature
-- Allows employees to save complex filter combinations for quick access

-- Create saved_searches table
CREATE TABLE IF NOT EXISTS saved_searches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Ownership
    employee_id UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,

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
    is_shared BOOLEAN DEFAULT false, -- If true, visible to all employees
    is_favorite BOOLEAN DEFAULT false,

    -- Usage tracking
    use_count INTEGER DEFAULT 0,
    last_used_at TIMESTAMPTZ,

    -- Metadata
    metadata JSONB DEFAULT '{}',

    -- Audit
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,

    -- Constraints
    CONSTRAINT unique_employee_search_name UNIQUE (employee_id, name)
);

-- Create indexes
CREATE INDEX idx_saved_searches_employee_id ON saved_searches (employee_id);
CREATE INDEX idx_saved_searches_entity_type ON saved_searches (entity_type);
CREATE INDEX idx_saved_searches_is_shared ON saved_searches (
    is_shared
) WHERE is_shared
= true;
CREATE INDEX idx_saved_searches_is_favorite ON saved_searches (
    is_favorite, employee_id
) WHERE is_favorite
= true;
CREATE INDEX idx_saved_searches_use_count ON saved_searches (use_count DESC);
CREATE INDEX idx_saved_searches_filters ON saved_searches USING gin (filters);

-- Create function to update updated_at timestamp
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

-- Create function to increment use count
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

-- Create function to get popular searches
CREATE OR REPLACE FUNCTION get_popular_searches(
    p_entity_type TEXT DEFAULT null,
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

-- RLS Policies
ALTER TABLE saved_searches ENABLE ROW LEVEL SECURITY;

-- Employees can view their own searches and shared searches
CREATE POLICY "Employees can view own and shared searches"
ON saved_searches FOR SELECT
USING (
    auth.uid() IN (
        SELECT id FROM employees
        WHERE active = true
    )
    AND (employee_id = auth.uid() OR is_shared = true)
);

-- Employees can insert their own searches
CREATE POLICY "Employees can create own searches"
ON saved_searches FOR INSERT
WITH CHECK (
    auth.uid() IN (
        SELECT id FROM employees
        WHERE active = true
    )
    AND employee_id = auth.uid()
);

-- Employees can update their own searches
CREATE POLICY "Employees can update own searches"
ON saved_searches FOR UPDATE
USING (
    auth.uid() IN (
        SELECT id FROM employees
        WHERE active = true
    )
    AND employee_id = auth.uid()
);

-- Employees can delete their own searches
CREATE POLICY "Employees can delete own searches"
ON saved_searches FOR DELETE
USING (
    auth.uid() IN (
        SELECT id FROM employees
        WHERE active = true
    )
    AND employee_id = auth.uid()
);

-- Service role can manage all searches
CREATE POLICY "Service role can manage all searches"
ON saved_searches FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role');

-- Create view for search with employee info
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
    e.email AS employee_email,
    e.first_name || ' ' || e.last_name AS employee_name
FROM saved_searches AS s
INNER JOIN employees AS e ON s.employee_id = e.id;

-- Comments
COMMENT ON TABLE saved_searches IS 'Stores saved search filters for quick access by employees';
COMMENT ON COLUMN saved_searches.entity_type IS 'The type of entity this search applies to';
COMMENT ON COLUMN saved_searches.filters IS 'JSONB object containing filter criteria';
COMMENT ON COLUMN saved_searches.is_shared IS 'Whether this search is visible to all employees';
COMMENT ON COLUMN saved_searches.use_count IS 'Number of times this search has been used';
COMMENT ON FUNCTION increment_search_use_count IS 'Increments use count when search is executed';
COMMENT ON FUNCTION get_popular_searches IS 'Returns most-used shared searches';
