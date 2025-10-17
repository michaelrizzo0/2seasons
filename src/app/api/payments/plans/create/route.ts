/**
 * API Route: Create Payment Plan
 * POST /api/payments/plans/create
 *
 * Creates an installment payment plan
 */

import { NextRequest, NextResponse } from 'next/server';
import { createPaymentPlan } from '@/lib/payments/installment-plans';
import { CreatePaymentPlanInput } from '@/lib/payments/types';
import { logger } from '@/lib/logger';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate required fields
    if (!body.customer_id || !body.name || !body.total_amount || !body.number_of_installments || !body.frequency || !body.start_date) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate amounts
    if (body.total_amount <= 0) {
      return NextResponse.json(
        { error: 'total_amount must be greater than 0' },
        { status: 400 }
      );
    }

    if (body.number_of_installments < 1) {
      return NextResponse.json(
        { error: 'number_of_installments must be at least 1' },
        { status: 400 }
      );
    }

    // Validate frequency
    const validFrequencies = ['weekly', 'biweekly', 'monthly'];
    if (!validFrequencies.includes(body.frequency)) {
      return NextResponse.json(
        { error: 'Invalid frequency' },
        { status: 400 }
      );
    }

    const input: CreatePaymentPlanInput = {
      customer_id: body.customer_id,
      invoice_id: body.invoice_id,
      payment_method_id: body.payment_method_id,
      name: body.name,
      description: body.description,
      total_amount: body.total_amount,
      down_payment: body.down_payment || 0,
      number_of_installments: body.number_of_installments,
      frequency: body.frequency,
      interest_rate: body.interest_rate || 0,
      start_date: body.start_date,
      allow_late_fees: body.allow_late_fees,
      late_fee_amount: body.late_fee_amount,
      metadata: body.metadata || {},
    };

    const result = await createPaymentPlan(input);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to create payment plan' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      payment_plan: result.payment_plan,
      installments: result.installments,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Create payment plan API error');
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
