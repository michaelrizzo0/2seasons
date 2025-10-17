/**
 * API Route: Early Payoff
 * POST /api/payments/plans/payoff
 *
 * Processes early payoff for a payment plan
 */

import { NextRequest, NextResponse } from 'next/server';
import { calculateEarlyPayoff, processEarlyPayoff } from '@/lib/payments/installment-plans';
import { logger } from '@/lib/logger';

// Calculate early payoff amount
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const planId = searchParams.get('plan_id');

    if (!planId) {
      return NextResponse.json(
        { error: 'plan_id is required' },
        { status: 400 }
      );
    }

    const result = await calculateEarlyPayoff(planId);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to calculate payoff' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      payoff_amount: result.payoff_amount,
      savings: result.savings,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Calculate payoff API error');
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Process early payoff
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.plan_id) {
      return NextResponse.json(
        { error: 'plan_id is required' },
        { status: 400 }
      );
    }

    const result = await processEarlyPayoff(body.plan_id);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to process payoff' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      transaction_id: result.transaction_id,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Process payoff API error');
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
