/**
 * Cancel Subscription API
 * POST /api/customer/subscriptions/[id]/cancel
 *
 * Cancels customer subscription immediately or at period end
 */

import { NextRequest, NextResponse } from 'next/server';
import { cancelSubscription } from '@/lib/payments/recurring-billing';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * Get customer session from request headers
 */
async function getCustomerSession(request: NextRequest) {
  const customerId = request.headers.get('x-customer-id');
  if (!customerId) return null;
  return { customerId };
}

export async function POST(
  request: NextRequest,
  context: RouteParams
) {
  try {
    // Authenticate customer
    const customerSession = await getCustomerSession(request);
    if (!customerSession) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    const { id: subscriptionId } = await context.params;
    const body = await request.json();
    const { cancel_immediately = false, reason } = body;

    // Verify subscription belongs to customer
    const supabase = getSupabaseAdmin();
    const { data: subscription, error: subError } = await supabase
      .from('recurring_billing_schedules')
      .select('*')
      .eq('id', subscriptionId)
      .eq('customer_id', customerSession.customerId)
      .single();

    if (subError || !subscription) {
      return NextResponse.json(
        { error: 'Subscription not found' },
        { status: 404 }
      );
    }

    if (subscription.status === 'cancelled') {
      return NextResponse.json(
        { error: 'Subscription is already cancelled' },
        { status: 400 }
      );
    }

    // Cancel subscription
    const result = await cancelSubscription(
      subscriptionId,
      !cancel_immediately,
      reason
    );

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to cancel subscription' },
        { status: 400 }
      );
    }

    // TODO: Send cancellation confirmation email

    if (process.env.NODE_ENV === 'development') { logger.debug(`Subscription ${subscriptionId} cancelled for customer ${customerSession.customerId}`); };

    return NextResponse.json({
      success: true,
      message: cancel_immediately
        ? 'Subscription cancelled immediately'
        : 'Subscription will cancel at the end of the billing period',
      subscription: result.subscription,
    });

  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Cancel subscription error');
    return NextResponse.json(
      {
        error: error.message || 'Failed to cancel subscription',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
