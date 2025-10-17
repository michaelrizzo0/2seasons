/**
 * API Route: Create Subscription
 * POST /api/payments/recurring/subscribe
 *
 * Creates a recurring billing subscription
 */

import { NextRequest, NextResponse } from 'next/server';
import { createSubscription } from '@/lib/payments/recurring-billing';
import { CreateRecurringBillingInput } from '@/lib/payments/types';
import { logger } from '@/lib/logger';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate required fields
    if (!body.customer_id || !body.name || !body.frequency || !body.amount || !body.start_date) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate amount
    if (body.amount <= 0) {
      return NextResponse.json(
        { error: 'amount must be greater than 0' },
        { status: 400 }
      );
    }

    // Validate frequency
    const validFrequencies = ['weekly', 'biweekly', 'monthly', 'quarterly', 'semi_annual', 'annual'];
    if (!validFrequencies.includes(body.frequency)) {
      return NextResponse.json(
        { error: 'Invalid frequency' },
        { status: 400 }
      );
    }

    const input: CreateRecurringBillingInput = {
      customer_id: body.customer_id,
      payment_method_id: body.payment_method_id,
      name: body.name,
      description: body.description,
      frequency: body.frequency,
      amount: body.amount,
      currency: body.currency || 'usd',
      start_date: body.start_date,
      billing_day_of_month: body.billing_day_of_month,
      trial_days: body.trial_days,
      metadata: body.metadata || {},
    };

    const result = await createSubscription(input);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to create subscription' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      subscription: result.subscription,
      schedule: result.schedule,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Create subscription API error');
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
