import { NextRequest, NextResponse } from 'next/server';
import { getSession, requirePermission } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    requirePermission(session.permissions, 'client_database_access', 'read');

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const type = searchParams.get('type') || '';
    const status = searchParams.get('status') || '';
    const sortBy = searchParams.get('sortBy') || 'created_at';
    const sortOrder = searchParams.get('sortOrder') || 'desc';

    const offset = (page - 1) * limit;
    const supabase = getSupabaseAdmin();

    let query = supabase
      .from('bulk_operations')
      .select('*', { count: 'exact' })
      .eq('employee_id', session.employee.id);

    // Filter by type
    if (type) {
      query = query.eq('type', type);
    }

    // Filter by status
    if (status) {
      query = query.eq('status', status);
    }

    // Sorting
    query = query.order(sortBy as any, { ascending: sortOrder === 'asc' });

    // Pagination
    query = query.range(offset, offset + limit - 1);

    const { data: operations, error, count } = await query;

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching bulk operations');
      return NextResponse.json({ error: 'Failed to fetch bulk operations' }, { status: 500 });
    }

    return NextResponse.json({
      operations: operations || [],
      total: count || 0,
      page,
      limit,
      totalPages: Math.ceil((count || 0) / limit)
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in bulk operations list API');

    if (error.message === 'Insufficient permissions') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE endpoint to cancel a bulk operation
export async function DELETE(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    requirePermission(session.permissions, 'client_database_access', 'write');

    const { searchParams } = new URL(request.url);
    const operationId = searchParams.get('id');

    if (!operationId) {
      return NextResponse.json({ error: 'Operation ID is required' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    // Verify the operation belongs to the current employee
    const { data: operation, error: fetchError } = await supabase
      .from('bulk_operations')
      .select('id, employee_id, status')
      .eq('id', operationId)
      .single();

    if (fetchError || !operation) {
      return NextResponse.json({ error: 'Operation not found' }, { status: 404 });
    }

    if (operation.employee_id !== session.employee.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    if (!['pending', 'processing'].includes(operation.status)) {
      return NextResponse.json({ error: 'Can only cancel pending or processing operations' }, { status: 400 });
    }

    // Cancel the operation
    const { error: cancelError } = await supabase.rpc('cancel_bulk_operation', {
      p_operation_id: operationId
    });

    if (cancelError) {
      logger.error({ data: cancelError }, 'Error cancelling bulk operation');
      return NextResponse.json({ error: 'Failed to cancel operation' }, { status: 500 });
    }

    return NextResponse.json({ message: 'Operation cancelled successfully' });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in bulk operation cancel API');

    if (error.message === 'Insufficient permissions') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
