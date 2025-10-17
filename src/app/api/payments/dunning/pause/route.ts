import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { errorResponse, successResponse } from '@/lib/api-helpers';
import { logger } from '@/lib/logger';

/**
 * POST /api/payments/dunning/pause
 * Pause dunning for a customer (employee only)
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return errorResponse('Not authenticated', 401);
    }

    // Only employees with admin/manager permissions can pause dunning
    const hasPermission =
      session.permissions?.financial_dashboard_access === 'admin' ||
      (session.permissions?.financial_dashboard_access === 'write' &&
        ['admin', 'office_manager'].includes(session.employee?.role || ''));

    if (!hasPermission) {
      return errorResponse('Insufficient permissions', 403);
    }

    const body = await request.json();
    const { customer_id, retry_id, reason } = body;

    if (!customer_id && !retry_id) {
      return errorResponse('Must provide either customer_id or retry_id', 400);
    }

    const supabase = getSupabaseAdmin();

    if (retry_id) {
      // Pause specific retry
      const { error: updateError } = await supabase
        .from('payment_retries')
        .update({
          status: 'pending',
          next_retry_at: null, // Clear next retry to pause
          notes: reason || 'Dunning paused by employee',
          updated_at: new Date().toISOString(),
          updated_by: session.employee?.id,
        })
        .eq('id', retry_id);

      if (updateError) {
        return errorResponse('Failed to pause retry', 500);
      }

      return successResponse({
        success: true,
        message: 'Retry paused successfully',
      });
    } else {
      // Pause all active retries for customer
      const { error: updateError } = await supabase
        .from('payment_retries')
        .update({
          status: 'pending',
          next_retry_at: null,
          notes: reason || 'Dunning paused for customer',
          updated_at: new Date().toISOString(),
          updated_by: session.employee?.id,
        })
        .eq('customer_id', customer_id)
        .in('status', ['pending', 'retrying']);

      if (updateError) {
        return errorResponse('Failed to pause dunning', 500);
      }

      return successResponse({
        success: true,
        message: 'Dunning paused for customer',
      });
    }
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Pause dunning error');
    return errorResponse(error.message || 'Failed to pause dunning', 500);
  }
}
