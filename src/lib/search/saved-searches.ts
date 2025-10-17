/**
 * Saved Searches & Recent Searches
 *
 * Manages user's saved search filters and recent search history
 *
 * @module lib/search/saved-searches
 */

import { createClient } from '@/lib/supabase/server';
import { logger } from '@/lib/logger';
import { SearchQuery, SearchFilters } from './search-engine';

// ============================================================================
// Types
// ============================================================================

export interface SavedSearch {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  query: SearchQuery;
  is_favorite: boolean;
  use_count: number;
  last_used_at?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface RecentSearch {
  id: string;
  user_id: string;
  query: string;
  entity?: string;
  result_count: number;
  clicked_result_id?: string;
  searched_at: Date;
}

// ============================================================================
// Saved Searches
// ============================================================================

/**
 * Save a search for later use
 */
export async function saveSearch(
  userId: string,
  name: string,
  query: SearchQuery,
  description?: string
): Promise<{ success: boolean; savedSearch?: SavedSearch; error?: string }> {
  try {
    const supabase = await createClient();

    // Check if search with same name already exists
    const { data: existing } = await supabase
      .from('saved_searches')
      .select('id')
      .eq('user_id', userId)
      .eq('name', name)
      .single();

    if (existing) {
      return { success: false, error: 'A saved search with this name already exists' };
    }

    // Create saved search
    const { data, error } = await supabase
      .from('saved_searches')
      .insert({
        user_id: userId,
        name,
        description,
        query,
        is_favorite: false,
        use_count: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      logger.error(`Failed to save search: ${error.message}`);
      return { success: false, error: error.message };
    }

    logger.info(`Saved search created: ${name}`, { userId });

    return { success: true, savedSearch: data };
  } catch (error) {
    logger.error(`Error saving search: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get user's saved searches
 */
export async function getSavedSearches(
  userId: string,
  includeUnfavoritedOnly: boolean = false
): Promise<SavedSearch[]> {
  try {
    const supabase = await createClient();

    let query = supabase
      .from('saved_searches')
      .select('*')
      .eq('user_id', userId)
      .order('is_favorite', { ascending: false })
      .order('last_used_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });

    if (includeUnfavoritedOnly) {
      query = query.eq('is_favorite', false);
    }

    const { data, error } = await query;

    if (error) {
      logger.error(`Failed to get saved searches: ${error.message}`);
      return [];
    }

    return data || [];
  } catch (error) {
    logger.error(`Error getting saved searches: ${error}`);
    return [];
  }
}

/**
 * Update a saved search
 */
export async function updateSavedSearch(
  searchId: string,
  userId: string,
  updates: {
    name?: string;
    description?: string;
    query?: SearchQuery;
    is_favorite?: boolean;
  }
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    // Verify ownership
    const { data: existing } = await supabase
      .from('saved_searches')
      .select('id')
      .eq('id', searchId)
      .eq('user_id', userId)
      .single();

    if (!existing) {
      return { success: false, error: 'Saved search not found' };
    }

    // Update
    const { error } = await supabase
      .from('saved_searches')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', searchId)
      .eq('user_id', userId);

    if (error) {
      logger.error(`Failed to update saved search: ${error.message}`);
      return { success: false, error: error.message };
    }

    logger.info(`Saved search updated: ${searchId}`, { userId });

    return { success: true };
  } catch (error) {
    logger.error(`Error updating saved search: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Delete a saved search
 */
export async function deleteSavedSearch(
  searchId: string,
  userId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    const { error } = await supabase
      .from('saved_searches')
      .delete()
      .eq('id', searchId)
      .eq('user_id', userId);

    if (error) {
      logger.error(`Failed to delete saved search: ${error.message}`);
      return { success: false, error: error.message };
    }

    logger.info(`Saved search deleted: ${searchId}`, { userId });

    return { success: true };
  } catch (error) {
    logger.error(`Error deleting saved search: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Execute a saved search
 */
export async function executeSavedSearch(
  searchId: string,
  userId: string
): Promise<{ success: boolean; query?: SearchQuery; error?: string }> {
  try {
    const supabase = await createClient();

    // Get saved search
    const { data: savedSearch, error } = await supabase
      .from('saved_searches')
      .select('*')
      .eq('id', searchId)
      .eq('user_id', userId)
      .single();

    if (error || !savedSearch) {
      return { success: false, error: 'Saved search not found' };
    }

    // Update usage stats
    await supabase
      .from('saved_searches')
      .update({
        use_count: savedSearch.use_count + 1,
        last_used_at: new Date().toISOString(),
      })
      .eq('id', searchId);

    logger.info(`Saved search executed: ${savedSearch.name}`, { userId });

    return { success: true, query: savedSearch.query };
  } catch (error) {
    logger.error(`Error executing saved search: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Toggle favorite status of saved search
 */
export async function toggleFavorite(
  searchId: string,
  userId: string
): Promise<{ success: boolean; is_favorite?: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    // Get current status
    const { data: current } = await supabase
      .from('saved_searches')
      .select('is_favorite')
      .eq('id', searchId)
      .eq('user_id', userId)
      .single();

    if (!current) {
      return { success: false, error: 'Saved search not found' };
    }

    // Toggle
    const newStatus = !current.is_favorite;

    const { error } = await supabase
      .from('saved_searches')
      .update({
        is_favorite: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('id', searchId)
      .eq('user_id', userId);

    if (error) {
      logger.error(`Failed to toggle favorite: ${error.message}`);
      return { success: false, error: error.message };
    }

    return { success: true, is_favorite: newStatus };
  } catch (error) {
    logger.error(`Error toggling favorite: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ============================================================================
// Recent Searches
// ============================================================================

/**
 * Add search to recent history
 */
export async function addRecentSearch(
  userId: string,
  query: string,
  entity?: string,
  resultCount?: number
): Promise<void> {
  try {
    const supabase = await createClient();

    // Insert recent search
    await supabase.from('recent_searches').insert({
      user_id: userId,
      query,
      entity,
      result_count: resultCount || 0,
      searched_at: new Date().toISOString(),
    });

    // Keep only last 50 searches per user
    const { data: allSearches } = await supabase
      .from('recent_searches')
      .select('id')
      .eq('user_id', userId)
      .order('searched_at', { ascending: false });

    if (allSearches && allSearches.length > 50) {
      const toDelete = allSearches.slice(50).map((s) => s.id);
      await supabase.from('recent_searches').delete().in('id', toDelete);
    }
  } catch (error) {
    // Don't fail the search if we can't log it
    logger.warn(`Failed to add recent search: ${error}`);
  }
}

/**
 * Get user's recent searches
 */
export async function getRecentSearches(
  userId: string,
  limit: number = 10
): Promise<RecentSearch[]> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('recent_searches')
      .select('*')
      .eq('user_id', userId)
      .order('searched_at', { ascending: false })
      .limit(limit);

    if (error) {
      logger.error(`Failed to get recent searches: ${error.message}`);
      return [];
    }

    return data || [];
  } catch (error) {
    logger.error(`Error getting recent searches: ${error}`);
    return [];
  }
}

/**
 * Clear user's recent search history
 */
export async function clearRecentSearches(userId: string): Promise<{ success: boolean }> {
  try {
    const supabase = await createClient();

    const { error } = await supabase.from('recent_searches').delete().eq('user_id', userId);

    if (error) {
      logger.error(`Failed to clear recent searches: ${error.message}`);
      return { success: false };
    }

    logger.info(`Recent searches cleared for user ${userId}`);

    return { success: true };
  } catch (error) {
    logger.error(`Error clearing recent searches: ${error}`);
    return { success: false };
  }
}

/**
 * Track clicked result (for analytics)
 */
export async function trackResultClick(
  userId: string,
  searchQuery: string,
  resultId: string
): Promise<void> {
  try {
    const supabase = await createClient();

    // Update the most recent search with matching query
    await supabase
      .from('recent_searches')
      .update({ clicked_result_id: resultId })
      .eq('user_id', userId)
      .eq('query', searchQuery)
      .order('searched_at', { ascending: false })
      .limit(1);
  } catch (error) {
    logger.warn(`Failed to track result click: ${error}`);
  }
}

// ============================================================================
// Search Suggestions Based on History
// ============================================================================

/**
 * Get personalized search suggestions based on user's history
 */
export async function getPersonalizedSuggestions(
  userId: string,
  currentQuery?: string
): Promise<string[]> {
  try {
    const supabase = await createClient();

    // Get popular searches from this user
    const { data: popularSearches } = await supabase
      .from('recent_searches')
      .select('query')
      .eq('user_id', userId)
      .order('searched_at', { ascending: false })
      .limit(20);

    if (!popularSearches || popularSearches.length === 0) {
      return getDefaultSuggestions();
    }

    // Count occurrences
    const queryCounts: Record<string, number> = {};
    popularSearches.forEach((search) => {
      queryCounts[search.query] = (queryCounts[search.query] || 0) + 1;
    });

    // Sort by count
    const suggestions = Object.entries(queryCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([query]) => query)
      .filter((query) => {
        // Filter by current query if provided
        if (currentQuery && currentQuery.length > 0) {
          return query.toLowerCase().includes(currentQuery.toLowerCase());
        }
        return true;
      })
      .slice(0, 5);

    return suggestions.length > 0 ? suggestions : getDefaultSuggestions();
  } catch (error) {
    logger.error(`Error getting personalized suggestions: ${error}`);
    return getDefaultSuggestions();
  }
}

/**
 * Get default suggestions for new users
 */
function getDefaultSuggestions(): string[] {
  return [
    'Search customers',
    'Today\'s appointments',
    'Pending invoices',
    'Emergency services',
    'Recent bookings',
  ];
}

// ============================================================================
// Export All
// ============================================================================

export default {
  saveSearch,
  getSavedSearches,
  updateSavedSearch,
  deleteSavedSearch,
  executeSavedSearch,
  toggleFavorite,
  addRecentSearch,
  getRecentSearches,
  clearRecentSearches,
  trackResultClick,
  getPersonalizedSuggestions,
};
