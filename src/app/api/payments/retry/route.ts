import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { retryPayment } from '@/lib/payment-dunning';
import { errorResponse, successResponse } from '@/lib/api-helpers';
import { logger } from '@/lib/logger';

/**
 * POST /api/payments/retry
 * Manual retry for a failed payment
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return errorResponse('Not authenticated', 401);
    }

    // Check permissions - employees with financial access can manually retry
    const hasPermission =
      session.permissions?.financial_dashboard_access === 'write' ||
      session.permissions?.financial_dashboard_access === 'admin';

    if (!hasPermission) {
      return errorResponse('Insufficient permissions', 403);
    }

    const body = await request.json();
    const { retry_id, payment_method_id } = body;

    if (!retry_id) {
      return errorResponse('Missing retry_id', 400);
    }

    const supabase = getSupabaseAdmin();

    // Verify retry exists and get customer info
    const { data: retry, error: retryError } = await supabase
      .from('payment_retries')
      .select('id, customer_id, status')
      .eq('id', retry_id)
      .single();

    if (retryError || !retry) {
      return errorResponse('Retry record not found', 404);
    }

    // Check retry is in valid state
    if (!['pending', 'retrying', 'failed'].includes(retry.status)) {
      return errorResponse(`Cannot retry payment with status: ${retry.status}`, 400);
    }

    // Attempt retry
    const result = await retryPayment(retry_id, payment_method_id);

    if (!result.success) {
      return errorResponse(result.error || 'Retry failed', 400);
    }

    return successResponse({
      success: true,
      message: 'Payment retry successful',
      transaction_id: result.transaction_id,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Manual retry error');
    return errorResponse(error.message || 'Failed to retry payment', 500);
  }
}
