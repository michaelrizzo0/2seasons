/**
 * API Route: Payment Methods
 * POST /api/payments/methods - Save payment method
 * GET /api/payments/methods - List payment methods
 * DELETE /api/payments/methods - Delete payment method
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { savePaymentMethod, deletePaymentMethod } from '@/lib/payments/stripe-integration';
import { createClient } from '@/lib/supabase-client';
import { CreatePaymentMethodInput } from '@/lib/payments/types';
import { getSession } from '@/lib/auth';
import { logger } from '@/lib/logger';

const SavePaymentMethodSchema = z.object({
  customer_id: z.string().uuid('Invalid customer ID format'),
  stripe_payment_method_id: z.string().min(1, 'Stripe payment method ID is required'),
  stripe_customer_id: z.string().optional(),
  type: z.enum(['card', 'bank_account', 'us_bank_account']).optional(),
  billing_name: z.string().min(1, 'Billing name is required'),
  billing_email: z.string().email('Invalid billing email format'),
  billing_phone: z.string().optional(),
  billing_address: z.object({
    line1: z.string().optional(),
    line2: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    postal_code: z.string().optional(),
    country: z.string().optional()
  }).optional(),
  is_default: z.boolean().optional(),
  allow_recurring: z.boolean().optional(),
  metadata: z.record(z.string()).optional()
});

// Save payment method
export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await request.json();

    // Validate request body
    const validationResult = SavePaymentMethodSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: validationResult.error.errors },
        { status: 400 }
      );
    }

    const validatedData = validationResult.data;

    const input: CreatePaymentMethodInput = {
      customer_id: validatedData.customer_id,
      stripe_payment_method_id: validatedData.stripe_payment_method_id,
      stripe_customer_id: validatedData.stripe_customer_id,
      type: validatedData.type,
      billing_name: validatedData.billing_name,
      billing_email: validatedData.billing_email,
      billing_phone: validatedData.billing_phone,
      billing_address: validatedData.billing_address,
      is_default: validatedData.is_default,
      allow_recurring: validatedData.allow_recurring,
      metadata: validatedData.metadata,
    };

    const result = await savePaymentMethod(input);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to save payment method' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      payment_method: result.payment_method,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Save payment method API error');
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// List payment methods
export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { searchParams } = new URL(request.url);
    const customerId = searchParams.get('customer_id');

    if (!customerId) {
      return NextResponse.json(
        { error: 'customer_id is required' },
        { status: 400 }
      );
    }

    const supabase = createClient();
    const { data: paymentMethods, error } = await supabase
      .from('payment_methods')
      .select('*')
      .eq('customer_id', customerId)
      .eq('status', 'active')
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    return NextResponse.json({
      success: true,
      payment_methods: paymentMethods || [],
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'List payment methods API error');
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Delete payment method
export async function DELETE(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { searchParams } = new URL(request.url);
    const paymentMethodId = searchParams.get('id');

    if (!paymentMethodId) {
      return NextResponse.json(
        { error: 'payment_method_id is required' },
        { status: 400 }
      );
    }

    const result = await deletePaymentMethod(paymentMethodId);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to delete payment method' },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Delete payment method API error');
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
