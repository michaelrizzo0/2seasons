/**
 * Saved Searches API
 * Manage saved search filters
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();
    const { searchParams } = new URL(request.url);
    const entityType = searchParams.get('entityType');
    const shared = searchParams.get('shared') === 'true';

    // Auth check
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: employee } = await supabase
      .from('employees')
      .select('id, status')
      .eq('id', user.id)
      .single();

    if (!employee || employee.status !== 'active') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const adminSupabase = getSupabaseAdmin();

    let query = adminSupabase
      .from('saved_searches_with_employee')
      .select('*')
      .or(`employee_id.eq.${user.id},is_shared.eq.true`)
      .order('is_favorite', { ascending: false })
      .order('use_count', { ascending: false });

    if (entityType) {
      query = query.eq('entity_type', entityType);
    }

    if (shared) {
      query = query.eq('is_shared', true);
    }

    const { data: searches, error } = await query;

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to fetch searches');
      return NextResponse.json({ error: 'Failed to fetch searches' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      searches: searches || [],
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Saved searches API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();

    // Auth check
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: employee } = await supabase
      .from('employees')
      .select('id, status')
      .eq('id', user.id)
      .single();

    if (!employee || employee.status !== 'active') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { name, description, entityType, filters, sortBy, sortOrder, isShared, isFavorite } = body;

    if (!name || !entityType || !filters) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const adminSupabase = getSupabaseAdmin();

    const { data: search, error } = await adminSupabase
      .from('saved_searches')
      .insert({
        employee_id: user.id,
        name,
        description,
        entity_type: entityType,
        filters,
        sort_by: sortBy,
        sort_order: sortOrder,
        is_shared: isShared || false,
        is_favorite: isFavorite || false,
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') { // Unique constraint violation
        return NextResponse.json({ error: 'A search with this name already exists' }, { status: 409 });
      }
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to create search');
      return NextResponse.json({ error: 'Failed to create search' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      search,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Create search API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
