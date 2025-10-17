/**
 * GET /api/employee/routes/[id] - Get route details
 * PUT /api/employee/routes/[id] - Update route
 * DELETE /api/employee/routes/[id] - Delete route
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { logger } from '@/lib/logger';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get employee ID
    const { data: employee } = await supabase
      .from('employees')
      .select('id')
      .eq('auth_user_id', user.id)
      .single();

    if (!employee) {
      return NextResponse.json({ error: 'Employee not found' }, { status: 404 });
    }

    // Fetch route with waypoints
    const { data: route, error } = await supabase
      .from('optimized_routes')
      .select('*, route_waypoints(*)')
      .eq('id', id)
      .eq('employee_id', employee.id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Route not found' }, { status: 404 });
      }
      return NextResponse.json(
        { error: `Failed to fetch route: ${error.message}` },
        { status: 500 }
      );
    }

    // Get route progress
    const { data: progress } = await supabase.rpc('get_route_progress', {
      p_route_id: id,
    });

    return NextResponse.json({
      route,
      progress: progress?.[0] || null,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Route fetch error');
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get employee ID
    const { data: employee } = await supabase
      .from('employees')
      .select('id')
      .eq('auth_user_id', user.id)
      .single();

    if (!employee) {
      return NextResponse.json({ error: 'Employee not found' }, { status: 404 });
    }

    const body = await request.json();

    const {
      name,
      date,
      origin_address,
      destination_address,
      status,
      started_at,
      completed_at,
    } = body;

    // Build update object
    const updates: any = {};
    if (name !== undefined) updates.name = name;
    if (date !== undefined) updates.date = date;
    if (origin_address !== undefined) updates.origin_address = origin_address;
    if (destination_address !== undefined) updates.destination_address = destination_address;
    if (status !== undefined) updates.status = status;
    if (started_at !== undefined) updates.started_at = started_at;
    if (completed_at !== undefined) updates.completed_at = completed_at;

    // Update route
    const { data: route, error: updateError } = await supabase
      .from('optimized_routes')
      .update(updates)
      .eq('id', id)
      .eq('employee_id', employee.id)
      .select()
      .single();

    if (updateError) {
      return NextResponse.json(
        { error: `Failed to update route: ${updateError.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      route,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Route update error');
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get employee ID
    const { data: employee } = await supabase
      .from('employees')
      .select('id')
      .eq('auth_user_id', user.id)
      .single();

    if (!employee) {
      return NextResponse.json({ error: 'Employee not found' }, { status: 404 });
    }

    // Delete route (waypoints will cascade delete)
    const { error: deleteError } = await supabase
      .from('optimized_routes')
      .delete()
      .eq('id', id)
      .eq('employee_id', employee.id);

    if (deleteError) {
      return NextResponse.json(
        { error: `Failed to delete route: ${deleteError.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Route deleted successfully',
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Route deletion error');
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
