/**
 * Execute Saved Search API
 * Apply saved search filters and increment usage counter
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const adminSupabase = getSupabaseAdmin();

    // Get search
    const { data: search, error: searchError } = await adminSupabase
      .from('saved_searches')
      .select('*')
      .eq('id', id)
      .or(`employee_id.eq.${user.id},is_shared.eq.true`)
      .single();

    if (searchError || !search) {
      return NextResponse.json({ error: 'Search not found' }, { status: 404 });
    }

    // Increment use count
    await adminSupabase.rpc('increment_search_use_count', { p_search_id: id });

    // Execute the search based on entity type
    const { data: results, error: queryError } = await executeSearchQuery(
      adminSupabase,
      search.entity_type,
      search.filters,
      search.sort_by,
      search.sort_order
    );

    if (queryError) {
      logger.error({ data: queryError }, 'Failed to execute search');
      return NextResponse.json({ error: 'Failed to execute search' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      search,
      results: results || [],
      count: results?.length || 0,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Execute search error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

async function executeSearchQuery(
  supabase: any,
  entityType: string,
  filters: any,
  sortBy?: string,
  sortOrder?: string
) {
  let query;

  switch (entityType) {
    case 'customers':
      query = supabase.from('customers').select('*');
      query = applyFilters(query, filters);
      break;

    case 'bookings':
      query = supabase.from('bookings').select(`
        *,
        customer:customers(id, first_name, last_name, email, phone),
        technician:employees(id, first_name, last_name)
      `);
      query = applyFilters(query, filters);
      break;

    case 'invoices':
      query = supabase.from('invoices').select(`
        *,
        customer:customers(id, first_name, last_name, email),
        booking:bookings(id, service_category)
      `);
      query = applyFilters(query, filters);
      break;

    case 'service_requests':
      query = supabase.from('service_requests').select(`
        *,
        customer:customers(id, first_name, last_name, email, phone)
      `);
      query = applyFilters(query, filters);
      break;

    case 'equipment':
      query = supabase.from('customer_equipment').select(`
        *,
        customer:customers(id, first_name, last_name)
      `);
      query = applyFilters(query, filters);
      break;

    case 'employees':
      query = supabase.from('employees').select('*');
      query = applyFilters(query, filters);
      break;

    case 'dunning':
      query = supabase.from('dunning_history').select(`
        *,
        customer:customers(first_name, last_name, email)
      `);
      query = applyFilters(query, filters);
      break;

    case 'conversations':
      query = supabase.from('sms_conversation_list').select('*');
      query = applyFilters(query, filters);
      break;

    default:
      throw new Error(`Unknown entity type: ${entityType}`);
  }

  // Apply sorting
  if (sortBy) {
    query = query.order(sortBy, { ascending: sortOrder === 'asc' });
  }

  // Limit results
  query = query.limit(100);

  return await query;
}

function applyFilters(query: any, filters: any) {
  if (!filters || typeof filters !== 'object') {
    return query;
  }

  // Date range filter
  if (filters.dateRange) {
    const { start, end, field = 'created_at' } = filters.dateRange;
    if (start) query = query.gte(field, start);
    if (end) query = query.lte(field, end);
  }

  // Status filter
  if (filters.status) {
    if (Array.isArray(filters.status)) {
      query = query.in('status', filters.status);
    } else {
      query = query.eq('status', filters.status);
    }
  }

  // Text search
  if (filters.search) {
    const searchTerm = `%${filters.search}%`;
    if (filters.searchFields && Array.isArray(filters.searchFields)) {
      // Build OR condition for multiple fields
      const conditions = filters.searchFields.map((field: string) => `${field}.ilike.${searchTerm}`);
      query = query.or(conditions.join(','));
    }
  }

  // Numeric filters
  if (filters.minAmount !== undefined) {
    query = query.gte(filters.amountField || 'total_amount', filters.minAmount);
  }
  if (filters.maxAmount !== undefined) {
    query = query.lte(filters.amountField || 'total_amount', filters.maxAmount);
  }

  // Array contains filter
  if (filters.tags && Array.isArray(filters.tags)) {
    query = query.contains('tags', filters.tags);
  }

  // Specific field filters
  Object.keys(filters).forEach(key => {
    if (
      !['dateRange', 'status', 'search', 'searchFields', 'minAmount', 'maxAmount', 'amountField', 'tags'].includes(key) &&
      filters[key] !== undefined &&
      filters[key] !== null
    ) {
      if (Array.isArray(filters[key])) {
        query = query.in(key, filters[key]);
      } else {
        query = query.eq(key, filters[key]);
      }
    }
  });

  return query;
}
