/**
 * Saved Searches API
 *
 * GET /api/search/saved - List user's saved searches
 * POST /api/search/saved - Create new saved search
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { logger } from '@/lib/logger';
import {
  saveSearch,
  getSavedSearches,
} from '@/lib/search/saved-searches';
import { SearchQuery } from '@/lib/search/search-engine';

/**
 * GET /api/search/saved
 * Get user's saved searches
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

    // Get saved searches
    const savedSearches = await getSavedSearches(user.id);

    return NextResponse.json({
      saved_searches: savedSearches,
      count: savedSearches.length,
    });
  } catch (error) {
    logger.error(`Error fetching saved searches: ${error}`);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/search/saved
 * Create new saved search
 */
export async function POST(request: NextRequest) {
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

    // Parse request body
    const body = await request.json();
    const { name, description, query } = body as {
      name: string;
      description?: string;
      query: SearchQuery;
    };

    // Validate
    if (!name || name.trim().length === 0) {
      return NextResponse.json(
        { error: 'Search name is required' },
        { status: 400 }
      );
    }

    if (name.length > 200) {
      return NextResponse.json(
        { error: 'Search name too long (max 200 characters)' },
        { status: 400 }
      );
    }

    if (!query || !query.query) {
      return NextResponse.json(
        { error: 'Search query is required' },
        { status: 400 }
      );
    }

    // Save search
    const result = await saveSearch(user.id, name, query, description);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to save search' },
        { status: 400 }
      );
    }

    logger.info(`Saved search created: ${name}`, { userId: user.id });

    return NextResponse.json({
      success: true,
      saved_search: result.savedSearch,
    });
  } catch (error) {
    logger.error(`Error creating saved search: ${error}`);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
