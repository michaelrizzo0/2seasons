import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { schedulePaymentRetry } from '@/lib/payment-dunning';
import { errorResponse, successResponse } from '@/lib/api-helpers';
import { logger } from '@/lib/logger';

/**
 * POST /api/payments/retry/schedule
 * Schedule automatic retries for a failed payment transaction
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return errorResponse('Not authenticated', 401);
    }

    // Check permissions
    const hasPermission =
      session.permissions?.financial_dashboard_access === 'write' ||
      session.permissions?.financial_dashboard_access === 'admin';

    if (!hasPermission) {
      return errorResponse('Insufficient permissions', 403);
    }

    const body = await request.json();
    const { transaction_id, config } = body;

    if (!transaction_id) {
      return errorResponse('Missing transaction_id', 400);
    }

    const supabase = getSupabaseAdmin();

    // Verify transaction exists and is failed
    const { data: transaction, error: txError } = await supabase
      .from('payment_transactions')
      .select('id, status, customer_id')
      .eq('id', transaction_id)
      .single();

    if (txError || !transaction) {
      return errorResponse('Transaction not found', 404);
    }

    if (transaction.status !== 'failed') {
      return errorResponse('Transaction must have failed status to schedule retry', 400);
    }

    // Schedule retry
    const result = await schedulePaymentRetry(transaction_id, config);

    if (!result.success) {
      return errorResponse(result.error || 'Failed to schedule retry', 400);
    }

    return successResponse({
      success: true,
      message: 'Payment retry scheduled',
      retry_id: result.retry_id,
      next_retry_at: result.next_retry_at,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Schedule retry error');
    return errorResponse(error.message || 'Failed to schedule retry', 500);
  }
}
