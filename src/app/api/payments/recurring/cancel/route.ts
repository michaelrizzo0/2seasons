/**
 * API Route: Cancel Subscription
 * POST /api/payments/recurring/cancel
 *
 * Cancels a recurring billing subscription
 */

import { NextRequest, NextResponse } from 'next/server';
import { cancelSubscription } from '@/lib/payments/recurring-billing';
import { logger } from '@/lib/logger';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate required fields
    if (!body.schedule_id) {
      return NextResponse.json(
        { error: 'schedule_id is required' },
        { status: 400 }
      );
    }

    const result = await cancelSubscription(
      body.schedule_id,
      body.cancel_at_period_end || false,
      body.reason
    );

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to cancel subscription' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      subscription: result.subscription,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Cancel subscription API error');
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
