import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { errorResponse, successResponse } from '@/lib/api-helpers';
import { logger } from '@/lib/logger';

/**
 * GET /api/payments/dunning/status
 * Get dunning status and history for a customer
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return errorResponse('Not authenticated', 401);
    }

    const { searchParams } = new URL(request.url);
    const customer_id = searchParams.get('customer_id');

    if (!customer_id) {
      return errorResponse('Missing customer_id', 400);
    }

    // Check permissions - employees can view any customer, customers can only view their own
    const isEmployee = !!session.employee;
    const isOwnAccount = session.customer?.id === customer_id;

    if (!isEmployee && !isOwnAccount) {
      return errorResponse('Insufficient permissions', 403);
    }

    const supabase = getSupabaseAdmin();

    // Get active retries
    const { data: activeRetries, error: retriesError } = await supabase
      .from('payment_retries')
      .select(`
        id,
        payment_transaction_id,
        invoice_id,
        attempt_number,
        max_attempts,
        next_retry_at,
        last_attempt_at,
        status,
        failure_reason,
        failure_code,
        customer_notified,
        last_notification_at,
        created_at,
        invoices(invoice_number, total),
        payment_transactions(amount, failure_message)
      `)
      .eq('customer_id', customer_id)
      .in('status', ['pending', 'retrying'])
      .order('created_at', { ascending: false });

    if (retriesError) {
      logger.error({ data: retriesError }, 'Error fetching retries');
      return errorResponse('Failed to fetch retry status', 500);
    }

    // Get dunning history
    const { data: history, error: historyError } = await supabase
      .from('payment_retries')
      .select(`
        id,
        attempt_number,
        status,
        succeeded_at,
        abandoned_reason,
        created_at,
        payment_transactions(amount)
      `)
      .eq('customer_id', customer_id)
      .order('created_at', { ascending: false })
      .limit(20);

    if (historyError) {
      logger.error({ data: historyError }, 'Error fetching history');
    }

    // Get dunning statistics using the DB function
    const { data: stats } = await supabase
      .rpc('get_customer_dunning_stats', { customer_uuid: customer_id });

    // Check if any subscriptions are suspended
    const { data: subscriptions } = await supabase
      .from('subscriptions')
      .select('id, status, plan_name')
      .eq('customer_id', customer_id)
      .eq('status', 'past_due');

    const hasSuspendedService = subscriptions && subscriptions.length > 0;

    return successResponse({
      active_retries: activeRetries || [],
      history: history || [],
      statistics: stats ? stats[0] : null,
      suspended_services: subscriptions || [],
      has_suspended_service: hasSuspendedService,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Get dunning status error');
    return errorResponse(error.message || 'Failed to fetch dunning status', 500);
  }
}
