/**
 * API Route: Create Payment Intent
 * POST /api/payments/create-intent
 *
 * Creates a Stripe Payment Intent for processing payments
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createPaymentIntent } from '@/lib/payments/stripe-integration';
import { CreatePaymentIntentInput } from '@/lib/payments/types';
import { getSession } from '@/lib/auth';
import { logger } from '@/lib/logger';

const CreatePaymentIntentSchema = z.object({
  customer_id: z.string().uuid('Invalid customer ID format'),
  amount: z.number().positive('Amount must be greater than 0'),
  currency: z.string().length(3, 'Currency must be a 3-letter ISO code').optional(),
  payment_method_id: z.string().optional(),
  invoice_id: z.string().uuid('Invalid invoice ID format').optional(),
  type: z.enum(['one_time', 'recurring', 'deposit']).optional(),
  metadata: z.record(z.string()).optional(),
  return_url: z.string().url('Invalid return URL format').optional(),
  setup_future_usage: z.enum(['on_session', 'off_session']).optional()
});

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();

    // Validate request body
    const validationResult = CreatePaymentIntentSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: validationResult.error.errors },
        { status: 400 }
      );
    }

    const validatedData = validationResult.data;

    const input: CreatePaymentIntentInput = {
      customer_id: validatedData.customer_id,
      amount: validatedData.amount,
      currency: validatedData.currency || 'usd',
      payment_method_id: validatedData.payment_method_id,
      invoice_id: validatedData.invoice_id,
      type: validatedData.type || 'one_time',
      metadata: validatedData.metadata || {},
      return_url: validatedData.return_url,
      setup_future_usage: validatedData.setup_future_usage,
    };

    const result = await createPaymentIntent(input);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to create payment intent' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      client_secret: result.client_secret,
      payment_intent_id: result.payment_intent?.id,
      transaction_id: result.transaction_id,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Create payment intent API error');
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
