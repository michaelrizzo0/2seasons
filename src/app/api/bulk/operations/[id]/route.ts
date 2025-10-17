import { NextRequest, NextResponse } from 'next/server';
import { getSession, requirePermission } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    requirePermission(session.permissions, 'client_database_access', 'read');

    const { id } = await params;
    const operationId = id;
    const { searchParams } = new URL(request.url);
    const includeItems = searchParams.get('includeItems') === 'true';
    const includeResults = searchParams.get('includeResults') === 'true';

    const supabase = getSupabaseAdmin();

    // Get the bulk operation
    const { data: operation, error: opError } = await supabase
      .from('bulk_operations')
      .select('*')
      .eq('id', operationId)
      .eq('employee_id', session.employee.id)
      .single();

    if (opError || !operation) {
      return NextResponse.json({ error: 'Operation not found' }, { status: 404 });
    }

    const response: any = {
      operation
    };

    // Include items if requested
    if (includeItems) {
      const { data: items, error: itemsError } = await supabase
        .from('bulk_operation_items')
        .select('*')
        .eq('bulk_operation_id', operationId)
        .order('processing_order');

      if (!itemsError) {
        response.items = items || [];
      }
    }

    // Include results if requested
    if (includeResults) {
      const { data: results, error: resultsError } = await supabase
        .from('bulk_operation_results')
        .select('*')
        .eq('bulk_operation_id', operationId)
        .order('created_at', { ascending: false });

      if (!resultsError) {
        response.results = results || [];
      }
    }

    // Get statistics
    const { data: stats } = await supabase
      .from('bulk_operation_items')
      .select('status')
      .eq('bulk_operation_id', operationId);

    if (stats) {
      response.stats = {
        total: stats.length,
        pending: stats.filter(s => s.status === 'pending').length,
        processing: stats.filter(s => s.status === 'processing').length,
        success: stats.filter(s => s.status === 'success').length,
        failed: stats.filter(s => s.status === 'failed').length,
        skipped: stats.filter(s => s.status === 'skipped').length
      };
    }

    return NextResponse.json(response);
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in bulk operation details API');

    if (error.message === 'Insufficient permissions') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST endpoint to retry failed items
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    requirePermission(session.permissions, 'client_database_access', 'write');

    const { id } = await params;
    const operationId = id;
    const supabase = getSupabaseAdmin();

    // Verify the operation belongs to the current employee
    const { data: operation, error: fetchError } = await supabase
      .from('bulk_operations')
      .select('id, employee_id')
      .eq('id', operationId)
      .single();

    if (fetchError || !operation) {
      return NextResponse.json({ error: 'Operation not found' }, { status: 404 });
    }

    if (operation.employee_id !== session.employee.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // Retry failed items
    const { data: retryCount, error: retryError } = await supabase.rpc('retry_failed_items', {
      p_operation_id: operationId
    });

    if (retryError) {
      logger.error({ data: retryError }, 'Error retrying failed items');
      return NextResponse.json({ error: 'Failed to retry items' }, { status: 500 });
    }

    return NextResponse.json({
      message: 'Retry initiated',
      itemsRetried: retryCount
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in bulk operation retry API');

    if (error.message === 'Insufficient permissions') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
