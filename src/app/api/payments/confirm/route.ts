/**
 * API Route: Confirm Payment
 * POST /api/payments/confirm
 *
 * Confirms a payment intent with optional payment method
 */

import { NextRequest, NextResponse } from 'next/server';
import { confirmPaymentIntent } from '@/lib/payments/stripe-integration';
import { getSession } from '@/lib/auth';
import { logger } from '@/lib/logger';

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await request.json();

    // Validate required fields
    if (!body.payment_intent_id) {
      return NextResponse.json(
        { error: 'payment_intent_id is required' },
        { status: 400 }
      );
    }

    const result = await confirmPaymentIntent(
      body.payment_intent_id,
      body.payment_method_id
    );

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to confirm payment' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      payment_intent: result.payment_intent,
      status: result.payment_intent?.status,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Confirm payment API error');
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
