/**
 * Universal Search API
 *
 * GET /api/search
 * Search across all entities with advanced filtering
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { logger } from '@/lib/logger';
import { search, SearchQuery } from '@/lib/search/search-engine';
import { addRecentSearch } from '@/lib/search/saved-searches';

/**
 * GET /api/search
 * Universal search endpoint
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Determine user type (employee or customer)
    const { data: employee } = await supabase
      .from('employees')
      .select('id')
      .eq('user_id', user.id)
      .single();

    const { data: customer } = await supabase
      .from('customers')
      .select('id')
      .eq('id', user.id)
      .single();

    const userType = employee ? 'employee' : customer ? 'customer' : null;

    if (!userType) {
      return NextResponse.json({ error: 'User profile not found' }, { status: 404 });
    }

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get('q') || searchParams.get('query') || '';
    const entity = searchParams.get('entity') || 'all';
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');
    const sortBy = (searchParams.get('sortBy') || 'relevance') as 'relevance' | 'date' | 'name';
    const sortOrder = (searchParams.get('sortOrder') || 'desc') as 'asc' | 'desc';

    // Parse filters
    const filters: any = {};

    // Date range filter
    const dateStart = searchParams.get('dateStart');
    const dateEnd = searchParams.get('dateEnd');
    if (dateStart && dateEnd) {
      filters.dateRange = {
        start: new Date(dateStart),
        end: new Date(dateEnd),
      };
    }

    // Status filter
    const status = searchParams.get('status');
    if (status) {
      filters.status = status.split(',');
    }

    // Service category filter
    const serviceCategory = searchParams.get('serviceCategory');
    if (serviceCategory) {
      filters.serviceCategory = serviceCategory.split(',');
    }

    // Priority filter
    const priority = searchParams.get('priority');
    if (priority) {
      filters.priority = priority.split(',');
    }

    // Validate query
    if (!query || query.trim().length === 0) {
      return NextResponse.json(
        { error: 'Search query is required' },
        { status: 400 }
      );
    }

    if (query.length > 200) {
      return NextResponse.json(
        { error: 'Search query too long (max 200 characters)' },
        { status: 400 }
      );
    }

    // Build search query
    const searchQuery: SearchQuery = {
      query,
      entity: entity as any,
      filters: Object.keys(filters).length > 0 ? filters : undefined,
      limit,
      offset,
      sortBy,
      sortOrder,
    };

    // Execute search
    const results = await search(searchQuery, user.id, userType);

    // Track search in analytics (async, don't wait)
    addRecentSearch(user.id, query, entity, results.totalCount).catch((err) =>
      logger.warn(`Failed to track search: ${err}`)
    );

    logger.info(`Search executed`, {
      userId: user.id,
      userType,
      query,
      resultCount: results.totalCount,
      executionTime: results.executionTime,
    });

    return NextResponse.json(results);
  } catch (error) {
    logger.error(`Search API error: ${error}`);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
