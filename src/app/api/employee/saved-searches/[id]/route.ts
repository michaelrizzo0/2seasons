/**
 * Individual Saved Search API
 * Update, delete, and execute saved searches
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function GET(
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

    const { data: search, error } = await adminSupabase
      .from('saved_searches')
      .select('*')
      .eq('id', id)
      .or(`employee_id.eq.${user.id},is_shared.eq.true`)
      .single();

    if (error || !search) {
      return NextResponse.json({ error: 'Search not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, search });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Get search error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(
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

    const body = await request.json();
    const { name, description, filters, sortBy, sortOrder, isShared, isFavorite } = body;

    const adminSupabase = getSupabaseAdmin();

    // Verify ownership
    const { data: existing } = await adminSupabase
      .from('saved_searches')
      .select('employee_id')
      .eq('id', id)
      .single();

    if (!existing || existing.employee_id !== user.id) {
      return NextResponse.json({ error: 'Not authorized to update this search' }, { status: 403 });
    }

    const { data: search, error } = await adminSupabase
      .from('saved_searches')
      .update({
        name,
        description,
        filters,
        sort_by: sortBy,
        sort_order: sortOrder,
        is_shared: isShared,
        is_favorite: isFavorite,
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to update search');
      return NextResponse.json({ error: 'Failed to update search' }, { status: 500 });
    }

    return NextResponse.json({ success: true, search });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Update search error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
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

    // Verify ownership
    const { data: existing } = await adminSupabase
      .from('saved_searches')
      .select('employee_id')
      .eq('id', id)
      .single();

    if (!existing || existing.employee_id !== user.id) {
      return NextResponse.json({ error: 'Not authorized to delete this search' }, { status: 403 });
    }

    const { error } = await adminSupabase
      .from('saved_searches')
      .delete()
      .eq('id', id);

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to delete search');
      return NextResponse.json({ error: 'Failed to delete search' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Delete search error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
