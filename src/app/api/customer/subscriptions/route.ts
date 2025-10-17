/**
 * Customer Subscriptions API
 * GET /api/customer/subscriptions
 * POST /api/customer/subscriptions
 *
 * Fetches active subscriptions for authenticated customer and allows enrollment
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { sendEmail } from '@/lib/email/send';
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

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      // Fallback to header-based auth
      const customerSession = await getCustomerSession(request);
      if (!customerSession) {
        return NextResponse.json(
          { error: 'Not authenticated' },
          { status: 401 }
        );
      }
    }

    const adminSupabase = getSupabaseAdmin();
    const customerId = user?.id || (await getCustomerSession(request))?.customerId;

    // Fetch maintenance subscriptions
    const { data: maintenanceSubscriptions, error: msError } = await adminSupabase
      .from('customer_subscriptions_detail')
      .select('*')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false });

    // Fetch recurring billing schedules (legacy)
    const { data: billingSchedules, error: bsError } = await adminSupabase
      .from('recurring_billing_schedules')
      .select('*')
      .eq('customer_id', customerId)
      .in('status', ['active', 'paused', 'past_due'])
      .order('created_at', { ascending: false });

    if (msError || bsError) {
      throw new Error(`Failed to fetch subscriptions`);
    }

    return NextResponse.json({
      success: true,
      maintenanceSubscriptions: maintenanceSubscriptions || [],
      billingSchedules: billingSchedules || [],
      count: (maintenanceSubscriptions?.length || 0) + (billingSchedules?.length || 0),
    });

  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Get subscriptions error');
    return NextResponse.json(
      {
        error: error.message || 'Failed to fetch subscriptions',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: customer } = await supabase
      .from('customers')
      .select('id, first_name, last_name, email, phone, stripe_customer_id')
      .eq('id', user.id)
      .single();

    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    const body = await request.json();
    const {
      planId,
      paymentMethod,
      paymentMethodId, // Stripe payment method ID
    } = body;

    if (!planId || !paymentMethod) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const adminSupabase = getSupabaseAdmin();

    // Get plan details
    const { data: plan } = await adminSupabase
      .from('subscription_plans')
      .select('*')
      .eq('id', planId)
      .eq('is_active', true)
      .single();

    if (!plan) {
      return NextResponse.json({ error: 'Plan not found or inactive' }, { status: 404 });
    }

    let stripeSubscriptionId: string | null = null;
    let stripeCustomerId = customer.stripe_customer_id;

    // If payment method is card, create Stripe subscription
    if (paymentMethod === 'card' && process.env.STRIPE_SECRET_KEY) {
      try {
        const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

        // Create or get Stripe customer
        if (!stripeCustomerId) {
          const stripeCustomer = await stripe.customers.create({
            email: customer.email,
            name: `${customer.first_name} ${customer.last_name}`,
            phone: customer.phone,
            metadata: {
              customer_id: customer.id,
            },
          });
          stripeCustomerId = stripeCustomer.id;

          // Update customer with Stripe ID
          await adminSupabase
            .from('customers')
            .update({ stripe_customer_id: stripeCustomerId })
            .eq('id', customer.id);
        }

        // Attach payment method to customer
        if (paymentMethodId) {
          await stripe.paymentMethods.attach(paymentMethodId, {
            customer: stripeCustomerId,
          });

          // Set as default payment method
          await stripe.customers.update(stripeCustomerId, {
            invoice_settings: {
              default_payment_method: paymentMethodId,
            },
          });
        }

        // Create Stripe subscription
        if (plan.stripe_price_id) {
          const subscription = await stripe.subscriptions.create({
            customer: stripeCustomerId,
            items: [{ price: plan.stripe_price_id }],
            payment_behavior: 'default_incomplete',
            payment_settings: { save_default_payment_method: 'on_subscription' },
            expand: ['latest_invoice.payment_intent'],
            metadata: {
              customer_id: customer.id,
              plan_id: planId,
            },
          });

          stripeSubscriptionId = subscription.id;
        }
      } catch (stripeError: any) {
        logger.error({ data: stripeError }, 'Stripe error');
        return NextResponse.json({ error: stripeError.message || 'Failed to create Stripe subscription' }, { status: 500 });
      }
    }

    // Create subscription in database
    const { data: subscriptionId, error } = await adminSupabase.rpc('enroll_in_subscription', {
      p_customer_id: customer.id,
      p_plan_id: planId,
      p_payment_method: paymentMethod,
    });

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to enroll in subscription');
      return NextResponse.json({ error: error.message || 'Failed to enroll in subscription' }, { status: 500 });
    }

    // Activate subscription if Stripe subscription was created
    if (stripeSubscriptionId) {
      await adminSupabase.rpc('activate_subscription', {
        p_subscription_id: subscriptionId,
        p_stripe_subscription_id: stripeSubscriptionId,
        p_stripe_customer_id: stripeCustomerId,
      });
    }

    // Get created subscription details
    const { data: subscription } = await adminSupabase
      .from('customer_subscriptions_detail')
      .select('*')
      .eq('id', subscriptionId)
      .single();

    // Send confirmation email
    try {
      await sendEmail({
        to: customer.email,
        subject: 'Subscription Enrollment - 2 Seasons Heating & Cooling',
        html: `
          <h2>Welcome to ${plan.name}!</h2>
          <p>Hi ${customer.first_name},</p>
          <p>Thank you for enrolling in our ${plan.name}.</p>
          <p><strong>Plan Details:</strong></p>
          <ul>
            <li><strong>Price:</strong> $${Number(plan.price).toFixed(2)} per ${plan.billing_interval}</li>
            <li><strong>Next Billing Date:</strong> ${new Date(subscription.next_billing_date).toLocaleDateString()}</li>
          </ul>
          <p><strong>Your Benefits:</strong></p>
          <ul>
            ${JSON.parse(plan.features).map((f: string) => `<li>${f}</li>`).join('')}
          </ul>
          <p>We look forward to serving you!</p>
        `,
        text: `Welcome to ${plan.name}! Your subscription is now active. Next billing: ${new Date(subscription.next_billing_date).toLocaleDateString()}`,
      });
    } catch (emailError) {
      logger.error({ data: emailError }, 'Failed to send enrollment email');
    }

    return NextResponse.json({
      success: true,
      subscription,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Enroll subscription API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
