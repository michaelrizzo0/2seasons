-- Migration: Advanced Search System
-- Date: 2024-10-14
-- Purpose: Create tables for saved searches, recent searches, and search analytics

-- ============================================================================
-- SAVED SEARCHES
-- ============================================================================

CREATE TABLE IF NOT EXISTS saved_searches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    query JSONB NOT NULL,
    is_favorite BOOLEAN DEFAULT FALSE,
    use_count INTEGER DEFAULT 0,
    last_used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT unique_user_search_name UNIQUE (user_id, name)
);

-- Indexes for saved searches (skip if using employee_id instead of user_id)
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.columns
    WHERE table_name = 'saved_searches' AND column_name = 'user_id'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_saved_searches_user_id ON saved_searches(user_id);
    CREATE INDEX IF NOT EXISTS idx_saved_searches_is_favorite ON saved_searches(user_id, is_favorite) WHERE is_favorite = TRUE;
    CREATE INDEX IF NOT EXISTS idx_saved_searches_last_used ON saved_searches(user_id, last_used_at DESC NULLS LAST);
  END IF;
END $$;

-- RLS Policies (skip if using employee_id instead of user_id)
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.columns
    WHERE table_name = 'saved_searches' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE saved_searches ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Users can view own saved searches" ON saved_searches;
    CREATE POLICY "Users can view own saved searches"
      ON saved_searches FOR SELECT
      USING (
        user_id::text = auth.uid()::text
        OR
        auth.jwt()->>'role' = 'service_role'
      );

    DROP POLICY IF EXISTS "Users can create own saved searches" ON saved_searches;
    CREATE POLICY "Users can create own saved searches"
      ON saved_searches FOR INSERT
      WITH CHECK (
        user_id::text = auth.uid()::text
        OR
        auth.jwt()->>'role' = 'service_role'
      );

    DROP POLICY IF EXISTS "Users can update own saved searches" ON saved_searches;
    CREATE POLICY "Users can update own saved searches"
      ON saved_searches FOR UPDATE
      USING (
        user_id::text = auth.uid()::text
        OR
        auth.jwt()->>'role' = 'service_role'
      );

    DROP POLICY IF EXISTS "Users can delete own saved searches" ON saved_searches;
    CREATE POLICY "Users can delete own saved searches"
      ON saved_searches FOR DELETE
      USING (
        user_id::text = auth.uid()::text
        OR
        auth.jwt()->>'role' = 'service_role'
      );

    -- Auto-update updated_at timestamp
    DROP TRIGGER IF EXISTS update_saved_searches_updated_at ON saved_searches;
    CREATE TRIGGER update_saved_searches_updated_at
      BEFORE UPDATE ON saved_searches
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at();
  END IF;
END $$;

-- ============================================================================
-- RECENT SEARCHES
-- ============================================================================

CREATE TABLE IF NOT EXISTS recent_searches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    query TEXT NOT NULL,
    entity VARCHAR(50),
    result_count INTEGER DEFAULT 0,
    clicked_result_id UUID,
    searched_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for recent searches
CREATE INDEX idx_recent_searches_user_id ON recent_searches (user_id);
CREATE INDEX idx_recent_searches_searched_at ON recent_searches (
    user_id, searched_at DESC
);
CREATE INDEX idx_recent_searches_query ON recent_searches (user_id, query);

-- RLS Policies
ALTER TABLE recent_searches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own recent searches"
ON recent_searches FOR SELECT
USING (
    user_id::TEXT = auth.uid()::TEXT
    OR
    auth.jwt() ->> 'role' = 'service_role'
);

CREATE POLICY "Users can create own recent searches"
ON recent_searches FOR INSERT
WITH CHECK (
    user_id::TEXT = auth.uid()::TEXT
    OR
    auth.jwt() ->> 'role' = 'service_role'
);

CREATE POLICY "Users can delete own recent searches"
ON recent_searches FOR DELETE
USING (
    user_id::TEXT = auth.uid()::TEXT
    OR
    auth.jwt() ->> 'role' = 'service_role'
);

CREATE POLICY "Users can update own recent searches"
ON recent_searches FOR UPDATE
USING (
    user_id::TEXT = auth.uid()::TEXT
    OR
    auth.jwt() ->> 'role' = 'service_role'
);

-- ============================================================================
-- SEARCH ANALYTICS
-- ============================================================================

CREATE TABLE IF NOT EXISTS search_analytics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    user_type VARCHAR(20) NOT NULL CHECK (
        user_type IN ('employee', 'customer')
    ),
    query TEXT NOT NULL,
    entity VARCHAR(50),
    filters JSONB DEFAULT '{}',
    result_count INTEGER DEFAULT 0,
    execution_time_ms INTEGER,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for search analytics
CREATE INDEX idx_search_analytics_user_id ON search_analytics (user_id);
CREATE INDEX idx_search_analytics_created_at ON search_analytics (
    created_at DESC
);
CREATE INDEX idx_search_analytics_query ON search_analytics (query);
CREATE INDEX idx_search_analytics_entity ON search_analytics (
    entity
) WHERE entity IS NOT NULL;

-- Partition by month for better performance (optional - uncomment if needed)
-- SELECT create_hypertable('search_analytics', 'created_at', if_not_exists => TRUE);

-- RLS Policies
ALTER TABLE search_analytics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role can manage search analytics"
ON search_analytics FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role');

CREATE POLICY "Users can view own search analytics"
ON search_analytics FOR SELECT
USING (
    user_id::TEXT = auth.uid()::TEXT
    OR
    auth.jwt() ->> 'role' = 'service_role'
);

-- ============================================================================
-- POPULAR SEARCHES (Materialized View)
-- ============================================================================

CREATE MATERIALIZED VIEW IF NOT EXISTS popular_searches AS
SELECT
    query,
    entity,
    count(*) AS search_count,
    avg(result_count) AS avg_results,
    max(created_at) AS last_searched
FROM search_analytics
WHERE created_at >= now() - INTERVAL '30 days'
GROUP BY query, entity
ORDER BY search_count DESC
LIMIT 100;

-- Index on materialized view
CREATE INDEX idx_popular_searches_count ON popular_searches (search_count DESC);
CREATE INDEX idx_popular_searches_entity ON popular_searches (
    entity
) WHERE entity IS NOT NULL;

-- Function to refresh popular searches
CREATE OR REPLACE FUNCTION refresh_popular_searches()
RETURNS VOID AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY popular_searches;
END;
$$ LANGUAGE plpgsql;

-- Schedule refresh every hour (requires pg_cron extension)
-- SELECT cron.schedule('refresh-popular-searches', '0 * * * *', 'SELECT refresh_popular_searches();');

-- ============================================================================
-- SEARCH PERFORMANCE METRICS
-- ============================================================================

CREATE TABLE IF NOT EXISTS search_performance_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    metric_name VARCHAR(100) NOT NULL,
    metric_value NUMERIC NOT NULL,
    metric_unit VARCHAR(20),
    tags JSONB DEFAULT '{}',
    recorded_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_search_performance_metric_name ON search_performance_metrics (
    metric_name
);
CREATE INDEX idx_search_performance_recorded_at ON search_performance_metrics (
    recorded_at DESC
);

-- RLS
ALTER TABLE search_performance_metrics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role can manage performance metrics"
ON search_performance_metrics FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role');

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

/**
 * Get user's most popular searches
 */
CREATE OR REPLACE FUNCTION get_user_popular_searches(
    p_user_id UUID,
    p_limit INTEGER DEFAULT 10
)
RETURNS TABLE (
    query TEXT,
    search_count BIGINT,
    last_searched TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    sa.query,
    COUNT(*)::BIGINT as search_count,
    MAX(sa.created_at) as last_searched
  FROM search_analytics sa
  WHERE sa.user_id = p_user_id
    AND sa.created_at >= NOW() - INTERVAL '90 days'
  GROUP BY sa.query
  ORDER BY search_count DESC, last_searched DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

/**
 * Get search performance stats
 */
CREATE OR REPLACE FUNCTION get_search_performance_stats(
    p_days INTEGER DEFAULT 7
)
RETURNS TABLE (
    total_searches BIGINT,
    unique_users BIGINT,
    avg_execution_time_ms NUMERIC,
    avg_results_per_search NUMERIC,
    most_searched_entity VARCHAR
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*)::BIGINT as total_searches,
    COUNT(DISTINCT user_id)::BIGINT as unique_users,
    AVG(execution_time_ms)::NUMERIC as avg_execution_time_ms,
    AVG(result_count)::NUMERIC as avg_results_per_search,
    (
      SELECT entity
      FROM search_analytics
      WHERE created_at >= NOW() - (p_days || ' days')::INTERVAL
        AND entity IS NOT NULL
      GROUP BY entity
      ORDER BY COUNT(*) DESC
      LIMIT 1
    ) as most_searched_entity
  FROM search_analytics
  WHERE created_at >= NOW() - (p_days || ' days')::INTERVAL;
END;
$$ LANGUAGE plpgsql;

/**
 * Clean old search data (retention policy)
 */
CREATE OR REPLACE FUNCTION cleanup_old_search_data()
RETURNS VOID AS $$
BEGIN
  -- Delete search analytics older than 1 year
  DELETE FROM search_analytics
  WHERE created_at < NOW() - INTERVAL '1 year';

  -- Delete recent searches older than 90 days
  DELETE FROM recent_searches
  WHERE searched_at < NOW() - INTERVAL '90 days';

  -- Log cleanup
  RAISE NOTICE 'Cleaned up old search data';
END;
$$ LANGUAGE plpgsql;

-- Schedule cleanup monthly (requires pg_cron)
-- SELECT cron.schedule('cleanup-search-data', '0 0 1 * *', 'SELECT cleanup_old_search_data();');

-- ============================================================================
-- COMMENTS & DOCUMENTATION
-- ============================================================================

COMMENT ON TABLE recent_searches IS 'Recent search history for quick access';
COMMENT ON TABLE search_analytics IS 'Search usage analytics for insights and optimization';
COMMENT ON TABLE search_performance_metrics IS 'Performance metrics for search operations';
COMMENT ON MATERIALIZED VIEW popular_searches IS 'Most popular searches across all users (last 30 days)';

COMMENT ON COLUMN recent_searches.clicked_result_id IS 'ID of result clicked from this search (for analytics)';
COMMENT ON COLUMN search_analytics.execution_time_ms IS 'Search execution time in milliseconds';

COMMENT ON FUNCTION get_user_popular_searches IS 'Returns user''s most frequently used searches';
COMMENT ON FUNCTION get_search_performance_stats IS 'Returns aggregate search performance statistics';
COMMENT ON FUNCTION cleanup_old_search_data IS 'Removes old search data per retention policy';

-- Only add saved_searches comments if table has original schema
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.columns
    WHERE table_name = 'saved_searches' AND column_name = 'query'
  ) THEN
    COMMENT ON TABLE saved_searches IS 'User-defined saved search filters and queries';
    COMMENT ON COLUMN saved_searches.query IS 'JSONB search query including filters and parameters';
    COMMENT ON COLUMN saved_searches.use_count IS 'Number of times this saved search has been executed';
  END IF;
END $$;

-- ============================================================================
-- SAMPLE DATA (for development/testing)
-- ============================================================================

-- Uncomment to insert sample saved searches
-- INSERT INTO saved_searches (user_id, name, description, query, is_favorite) VALUES
--   ('00000000-0000-0000-0000-000000000001', 'Emergency Services', 'All emergency service requests', '{"entity": "bookings", "filters": {"is_emergency": true}}', true),
--   ('00000000-0000-0000-0000-000000000001', 'Pending Invoices', 'All unpaid invoices', '{"entity": "invoices", "filters": {"status": ["pending", "overdue"]}}', true),
--   ('00000000-0000-0000-0000-000000000001', 'This Week Appointments', 'Appointments scheduled this week', '{"entity": "bookings", "filters": {"dateRange": {"current": "week"}}}', false);

-- ============================================================================
-- COMPLETION LOG
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Search System Migration Complete';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Created Tables:';
  RAISE NOTICE '  ✓ saved_searches';
  RAISE NOTICE '  ✓ recent_searches';
  RAISE NOTICE '  ✓ search_analytics';
  RAISE NOTICE '  ✓ search_performance_metrics';
  RAISE NOTICE '  ✓ popular_searches (materialized view)';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Created Functions:';
  RAISE NOTICE '  ✓ get_user_popular_searches()';
  RAISE NOTICE '  ✓ get_search_performance_stats()';
  RAISE NOTICE '  ✓ cleanup_old_search_data()';
  RAISE NOTICE '  ✓ refresh_popular_searches()';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Next Steps:';
  RAISE NOTICE '  1. Create search API endpoints';
  RAISE NOTICE '  2. Build command palette UI component';
  RAISE NOTICE '  3. Implement keyboard shortcuts';
  RAISE NOTICE '  4. Test search performance with real data';
  RAISE NOTICE '  5. Consider adding full-text search indexes';
  RAISE NOTICE '========================================';
END $$;
