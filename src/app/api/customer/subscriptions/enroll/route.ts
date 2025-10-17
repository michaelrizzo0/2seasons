/**
 * Customer Subscription Enrollment API
 * POST /api/customer/subscriptions/enroll
 *
 * Enrolls customer in a maintenance plan subscription
 */

import { NextRequest, NextResponse } from 'next/server';
import { createSubscription } from '@/lib/payments/recurring-billing';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Get customer session from request headers
 */
async function getCustomerSession(request: NextRequest) {
  const customerId = request.headers.get('x-customer-id');
  if (!customerId) return null;
  return { customerId };
}

export async function POST(request: NextRequest) {
  try {
    // Authenticate customer
    const customerSession = await getCustomerSession(request);
    if (!customerSession) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { plan_id, name, frequency, amount, payment_method_id, trial_days } = body;

    if (!plan_id || !name || !frequency || !amount) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate frequency
    const validFrequencies = ['monthly', 'quarterly', 'annual'];
    if (!validFrequencies.includes(frequency)) {
      return NextResponse.json(
        { error: 'Invalid frequency' },
        { status: 400 }
      );
    }

    // Get customer details
    const supabase = getSupabaseAdmin();
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('id, email, first_name, last_name')
      .eq('id', customerSession.customerId)
      .single();

    if (customerError || !customer) {
      return NextResponse.json(
        { error: 'Customer not found' },
        { status: 404 }
      );
    }

    // Check for existing active subscriptions with same plan
    const { data: existing } = await supabase
      .from('recurring_billing_schedules')
      .select('id')
      .eq('customer_id', customer.id)
      .eq('name', name)
      .in('status', ['active', 'paused'])
      .single();

    if (existing) {
      return NextResponse.json(
        { error: 'You already have an active subscription for this plan' },
        { status: 400 }
      );
    }

    // Get default payment method if none provided
    let finalPaymentMethodId = payment_method_id;
    if (!finalPaymentMethodId) {
      const { data: defaultPM } = await supabase
        .from('payment_methods')
        .select('id')
        .eq('customer_id', customer.id)
        .eq('is_default', true)
        .eq('status', 'active')
        .single();

      if (!defaultPM) {
        return NextResponse.json(
          { error: 'No payment method found. Please add a payment method first.' },
          { status: 400 }
        );
      }

      finalPaymentMethodId = defaultPM.id;
    }

    // Create subscription
    const result = await createSubscription({
      customer_id: customer.id,
      payment_method_id: finalPaymentMethodId,
      name,
      description: `${name} - ${frequency} maintenance plan`,
      frequency,
      amount,
      currency: 'usd',
      start_date: new Date().toISOString().split('T')[0],
      trial_days,
      metadata: {
        plan_id,
        enrolled_at: new Date().toISOString(),
      },
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to create subscription' },
        { status: 400 }
      );
    }

    // TODO: Send enrollment confirmation email

    if (process.env.NODE_ENV === 'development') { logger.debug(`Customer ${customer.id} enrolled in ${name}`); };

    return NextResponse.json({
      success: true,
      subscription: result.subscription,
      schedule: result.schedule,
      message: `Successfully enrolled in ${name}`,
    });

  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Subscription enrollment error');
    return NextResponse.json(
      {
        error: error.message || 'Failed to enroll in subscription',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
