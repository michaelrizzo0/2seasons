import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { errorResponse, successResponse } from '@/lib/api-helpers';
import { logger } from '@/lib/logger';

/**
 * POST /api/payments/dunning/resume
 * Resume dunning for a customer (employee only)
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return errorResponse('Not authenticated', 401);
    }

    // Only employees with admin/manager permissions can resume dunning
    const hasPermission =
      session.permissions?.financial_dashboard_access === 'admin' ||
      (session.permissions?.financial_dashboard_access === 'write' &&
        ['admin', 'office_manager'].includes(session.employee?.role || ''));

    if (!hasPermission) {
      return errorResponse('Insufficient permissions', 403);
    }

    const body = await request.json();
    const { customer_id, retry_id, hours_until_retry } = body;

    if (!customer_id && !retry_id) {
      return errorResponse('Must provide either customer_id or retry_id', 400);
    }

    const supabase = getSupabaseAdmin();

    // Calculate next retry time (default 24 hours)
    const hoursToWait = hours_until_retry || 24;
    const nextRetryAt = new Date();
    nextRetryAt.setHours(nextRetryAt.getHours() + hoursToWait);

    if (retry_id) {
      // Resume specific retry
      const { error: updateError } = await supabase
        .from('payment_retries')
        .update({
          status: 'pending',
          next_retry_at: nextRetryAt.toISOString(),
          notes: 'Dunning resumed by employee',
          updated_at: new Date().toISOString(),
          updated_by: session.employee?.id,
        })
        .eq('id', retry_id);

      if (updateError) {
        return errorResponse('Failed to resume retry', 500);
      }

      return successResponse({
        success: true,
        message: 'Retry resumed successfully',
        next_retry_at: nextRetryAt.toISOString(),
      });
    } else {
      // Resume all paused retries for customer
      const { error: updateError } = await supabase
        .from('payment_retries')
        .update({
          status: 'pending',
          next_retry_at: nextRetryAt.toISOString(),
          notes: 'Dunning resumed for customer',
          updated_at: new Date().toISOString(),
          updated_by: session.employee?.id,
        })
        .eq('customer_id', customer_id)
        .eq('status', 'pending')
        .is('next_retry_at', null);

      if (updateError) {
        return errorResponse('Failed to resume dunning', 500);
      }

      return successResponse({
        success: true,
        message: 'Dunning resumed for customer',
        next_retry_at: nextRetryAt.toISOString(),
      });
    }
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Resume dunning error');
    return errorResponse(error.message || 'Failed to resume dunning', 500);
  }
}
