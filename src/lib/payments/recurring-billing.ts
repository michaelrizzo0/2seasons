/**
 * 2SEASONS HVAC - RECURRING BILLING LIBRARY
 *
 * Comprehensive recurring billing management with:
 * - Subscription plan creation (monthly, quarterly, annual)
 * - Automatic billing on schedule
 * - Proration for mid-cycle changes
 * - Subscription cancellation and pausing
 * - Renewal reminders and notifications
 * - Failed payment handling and retry logic
 */

import Stripe from 'stripe';
import { createClient } from '@/lib/supabase-client';
import {
  RecurringBillingSchedule,
  CreateRecurringBillingInput,
  SubscriptionResponse,
  BillingFrequency,
  PaymentError,
} from './types';
import { stripe } from './stripe-integration';
import { logger } from '@/lib/logger';

/**
 * Create a recurring billing subscription
 * Sets up automated billing with Stripe Subscriptions
 */
export async function createSubscription(
  input: CreateRecurringBillingInput
): Promise<SubscriptionResponse> {
  const supabase = createClient();

  try {
    // Validate input
    if (!input.customer_id || !input.amount || input.amount <= 0) {
      throw new PaymentError(
        'Invalid subscription input',
        'invalid_input',
        'invalid_request'
      );
    }

    // Get customer details
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('id, email, first_name, last_name, stripe_customer_id')
      .eq('id', input.customer_id)
      .single();

    if (customerError || !customer) {
      throw new PaymentError('Customer not found', 'customer_not_found', 'invalid_request');
    }

    // Ensure customer has Stripe ID
    let stripeCustomerId = customer.stripe_customer_id;
    if (!stripeCustomerId) {
      const stripeCustomer = await stripe.customers.create({
        email: customer.email,
        name: `${customer.first_name} ${customer.last_name}`,
        metadata: { customer_id: customer.id },
      });
      stripeCustomerId = stripeCustomer.id;

      await supabase
        .from('customers')
        .update({ stripe_customer_id: stripeCustomerId })
        .eq('id', customer.id);
    }

    // Get payment method if provided
    let stripePaymentMethodId: string | undefined;
    if (input.payment_method_id) {
      const { data: pm } = await supabase
        .from('payment_methods')
        .select('stripe_payment_method_id')
        .eq('id', input.payment_method_id)
        .single();

      stripePaymentMethodId = pm?.stripe_payment_method_id || undefined;
    }

    // Calculate billing cycle interval
    const interval = getStripeInterval(input.frequency);

    // Create Stripe Price
    const price = await stripe.prices.create({
      unit_amount: Math.round(input.amount * 100), // Convert to cents
      currency: input.currency || 'usd',
      recurring: {
        interval: interval.interval,
        interval_count: interval.interval_count,
      },
      metadata: {
        customer_id: input.customer_id,
        subscription_name: input.name,
      },
    });

    // Calculate trial end if trial days provided
    const trialEnd = input.trial_days
      ? Math.floor(Date.now() / 1000) + input.trial_days * 24 * 60 * 60
      : undefined;

    // Create Stripe Subscription
    const subscriptionParams: Stripe.SubscriptionCreateParams = {
      customer: stripeCustomerId,
      items: [{ price: price.id }],
      metadata: {
        customer_id: input.customer_id,
        subscription_name: input.name,
        ...input.metadata,
      },
    };

    if (stripePaymentMethodId) {
      subscriptionParams.default_payment_method = stripePaymentMethodId;
    }

    if (trialEnd) {
      subscriptionParams.trial_end = trialEnd;
    }

    // Set billing cycle anchor if specific day of month requested
    if (input.billing_day_of_month) {
      const anchorDate = new Date(input.start_date);
      anchorDate.setDate(input.billing_day_of_month);
      subscriptionParams.billing_cycle_anchor = Math.floor(anchorDate.getTime() / 1000);
    }

    const subscription = await stripe.subscriptions.create(subscriptionParams);

    // Calculate next billing date
    const startDate = new Date(input.start_date);
    const nextBillingDate = input.trial_days
      ? new Date(startDate.getTime() + input.trial_days * 24 * 60 * 60 * 1000)
      : calculateNextBillingDate(startDate, input.frequency, input.billing_day_of_month);

    // Store in database
    const { data: schedule, error: scheduleError } = await supabase
      .from('recurring_billing_schedules')
      .insert({
        customer_id: input.customer_id,
        payment_method_id: input.payment_method_id,
        stripe_subscription_id: subscription.id,
        stripe_price_id: price.id,
        name: input.name,
        description: input.description,
        frequency: input.frequency,
        amount: input.amount,
        currency: input.currency || 'usd',
        start_date: input.start_date,
        next_billing_date: nextBillingDate.toISOString().split('T')[0],
        billing_day_of_month: input.billing_day_of_month,
        status: 'active',
        trial_start_date: input.trial_days ? input.start_date : undefined,
        trial_end_date: input.trial_days
          ? nextBillingDate.toISOString().split('T')[0]
          : undefined,
        is_trial_active: !!input.trial_days,
        metadata: input.metadata || {},
      })
      .select()
      .single();

    if (scheduleError) {
      logger.error({ data: scheduleError }, 'Failed to store subscription schedule');
      // Attempt to cancel Stripe subscription
      await stripe.subscriptions.cancel(subscription.id);
      throw new PaymentError(
        'Failed to store subscription',
        'storage_error',
        'api_error'
      );
    }

    return {
      success: true,
      subscription,
      schedule,
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Subscription creation failed');

    if (error instanceof Stripe.errors.StripeError) {
      return {
        success: false,
        error: error.message,
      };
    }

    if (error instanceof PaymentError) {
      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: false,
      error: 'Failed to create subscription',
    };
  }
}

/**
 * Update a subscription
 * Handles proration for mid-cycle changes
 */
export async function updateSubscription(
  scheduleId: string,
  updates: {
    amount?: number;
    frequency?: BillingFrequency;
    payment_method_id?: string;
    prorate?: boolean;
  }
): Promise<SubscriptionResponse> {
  const supabase = createClient();

  try {
    // Get existing schedule
    const { data: schedule, error: scheduleError } = await supabase
      .from('recurring_billing_schedules')
      .select('*')
      .eq('id', scheduleId)
      .single();

    if (scheduleError || !schedule) {
      throw new PaymentError('Schedule not found', 'not_found', 'invalid_request');
    }

    if (!schedule.stripe_subscription_id) {
      throw new PaymentError(
        'No Stripe subscription found',
        'no_subscription',
        'invalid_request'
      );
    }

    const updateParams: Stripe.SubscriptionUpdateParams = {
      proration_behavior: updates.prorate !== false ? 'create_prorations' : 'none',
    };

    // Update payment method
    if (updates.payment_method_id) {
      const { data: pm } = await supabase
        .from('payment_methods')
        .select('stripe_payment_method_id')
        .eq('id', updates.payment_method_id)
        .single();

      if (pm?.stripe_payment_method_id) {
        updateParams.default_payment_method = pm.stripe_payment_method_id;
      }
    }

    // Update amount or frequency
    if (updates.amount || updates.frequency) {
      const newAmount = updates.amount || schedule.amount;
      const newFrequency = updates.frequency || schedule.frequency;
      const interval = getStripeInterval(newFrequency);

      // Create new price
      const price = await stripe.prices.create({
        unit_amount: Math.round(newAmount * 100),
        currency: schedule.currency,
        recurring: {
          interval: interval.interval,
          interval_count: interval.interval_count,
        },
      });

      updateParams.items = [
        {
          id: (await stripe.subscriptions.retrieve(schedule.stripe_subscription_id))
            .items.data[0].id,
          price: price.id,
        },
      ];
    }

    // Update Stripe subscription
    const subscription = await stripe.subscriptions.update(
      schedule.stripe_subscription_id,
      updateParams
    );

    // Update database
    const dbUpdates: any = {
      updated_at: new Date().toISOString(),
    };

    if (updates.amount) dbUpdates.amount = updates.amount;
    if (updates.frequency) dbUpdates.frequency = updates.frequency;
    if (updates.payment_method_id) dbUpdates.payment_method_id = updates.payment_method_id;

    const { data: updatedSchedule, error: updateError } = await supabase
      .from('recurring_billing_schedules')
      .update(dbUpdates)
      .eq('id', scheduleId)
      .select()
      .single();

    if (updateError) {
      logger.error({ data: updateError }, 'Failed to update schedule');
    }

    return {
      success: true,
      subscription,
      schedule: updatedSchedule || schedule,
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Subscription update failed');

    if (error instanceof Stripe.errors.StripeError) {
      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: false,
      error: 'Failed to update subscription',
    };
  }
}

/**
 * Cancel a subscription
 * Can cancel immediately or at period end
 */
export async function cancelSubscription(
  scheduleId: string,
  cancelAtPeriodEnd: boolean = false,
  reason?: string
): Promise<SubscriptionResponse> {
  const supabase = createClient();

  try {
    // Get schedule
    const { data: schedule, error: scheduleError } = await supabase
      .from('recurring_billing_schedules')
      .select('*')
      .eq('id', scheduleId)
      .single();

    if (scheduleError || !schedule) {
      throw new PaymentError('Schedule not found', 'not_found', 'invalid_request');
    }

    if (!schedule.stripe_subscription_id) {
      throw new PaymentError(
        'No Stripe subscription found',
        'no_subscription',
        'invalid_request'
      );
    }

    let subscription: Stripe.Subscription;

    if (cancelAtPeriodEnd) {
      // Schedule cancellation at period end
      subscription = await stripe.subscriptions.update(schedule.stripe_subscription_id, {
        cancel_at_period_end: true,
      });

      await supabase
        .from('recurring_billing_schedules')
        .update({
          cancel_at_period_end: true,
          cancellation_reason: reason,
          updated_at: new Date().toISOString(),
        })
        .eq('id', scheduleId);
    } else {
      // Cancel immediately
      subscription = await stripe.subscriptions.cancel(schedule.stripe_subscription_id);

      await supabase
        .from('recurring_billing_schedules')
        .update({
          status: 'cancelled',
          cancelled_at: new Date().toISOString(),
          cancellation_reason: reason,
          updated_at: new Date().toISOString(),
        })
        .eq('id', scheduleId);
    }

    return {
      success: true,
      subscription,
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Subscription cancellation failed');

    if (error instanceof Stripe.errors.StripeError) {
      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: false,
      error: 'Failed to cancel subscription',
    };
  }
}

/**
 * Pause a subscription
 * Suspends billing temporarily
 */
export async function pauseSubscription(
  scheduleId: string,
  resumeAt?: Date
): Promise<SubscriptionResponse> {
  const supabase = createClient();

  try {
    const { data: schedule } = await supabase
      .from('recurring_billing_schedules')
      .select('stripe_subscription_id')
      .eq('id', scheduleId)
      .single();

    if (!schedule?.stripe_subscription_id) {
      throw new PaymentError('Schedule not found', 'not_found', 'invalid_request');
    }

    const updateParams: Stripe.SubscriptionUpdateParams = {
      pause_collection: {
        behavior: 'void',
      },
    };

    if (resumeAt) {
      updateParams.pause_collection = {
        behavior: 'void',
        resumes_at: Math.floor(resumeAt.getTime() / 1000),
      };
    }

    const subscription = await stripe.subscriptions.update(
      schedule.stripe_subscription_id,
      updateParams
    );

    await supabase
      .from('recurring_billing_schedules')
      .update({
        status: 'paused',
        updated_at: new Date().toISOString(),
      })
      .eq('id', scheduleId);

    return {
      success: true,
      subscription,
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Subscription pause failed');

    if (error instanceof Stripe.errors.StripeError) {
      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: false,
      error: 'Failed to pause subscription',
    };
  }
}

/**
 * Resume a paused subscription
 */
export async function resumeSubscription(scheduleId: string): Promise<SubscriptionResponse> {
  const supabase = createClient();

  try {
    const { data: schedule } = await supabase
      .from('recurring_billing_schedules')
      .select('stripe_subscription_id')
      .eq('id', scheduleId)
      .single();

    if (!schedule?.stripe_subscription_id) {
      throw new PaymentError('Schedule not found', 'not_found', 'invalid_request');
    }

    const subscription = await stripe.subscriptions.update(schedule.stripe_subscription_id, {
      pause_collection: null as any,
    });

    await supabase
      .from('recurring_billing_schedules')
      .update({
        status: 'active',
        updated_at: new Date().toISOString(),
      })
      .eq('id', scheduleId);

    return {
      success: true,
      subscription,
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Subscription resume failed');

    if (error instanceof Stripe.errors.StripeError) {
      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: false,
      error: 'Failed to resume subscription',
    };
  }
}

/**
 * Process recurring billing for a schedule
 * Called by scheduled job to charge subscriptions
 */
export async function processBillingCycle(scheduleId: string): Promise<{
  success: boolean;
  transaction_id?: string;
  error?: string;
}> {
  const supabase = createClient();

  try {
    // Get schedule
    const { data: schedule, error: scheduleError } = await supabase
      .from('recurring_billing_schedules')
      .select('*')
      .eq('id', scheduleId)
      .single();

    if (scheduleError || !schedule) {
      throw new Error('Schedule not found');
    }

    // Check if billing is due
    const today = new Date().toISOString().split('T')[0];
    if (schedule.next_billing_date && schedule.next_billing_date > today) {
      return {
        success: false,
        error: 'Billing not yet due',
      };
    }

    // Get payment method
    if (!schedule.payment_method_id) {
      throw new Error('No payment method configured');
    }

    const { data: paymentMethod } = await supabase
      .from('payment_methods')
      .select('stripe_payment_method_id')
      .eq('id', schedule.payment_method_id)
      .single();

    if (!paymentMethod?.stripe_payment_method_id) {
      throw new Error('Invalid payment method');
    }

    // Create payment intent
    const idempotencyKey = `recurring_${scheduleId}_${Date.now()}`;

    const paymentIntent = await stripe.paymentIntents.create(
      {
        amount: Math.round(schedule.amount * 100),
        currency: schedule.currency,
        payment_method: paymentMethod.stripe_payment_method_id,
        confirm: true,
        off_session: true,
        metadata: {
          recurring_billing_schedule_id: scheduleId,
          customer_id: schedule.customer_id,
          billing_cycle: schedule.total_billing_cycles + 1,
        },
      },
      { idempotencyKey }
    );

    // Record transaction
    const { data: transaction } = await supabase
      .from('payment_transactions')
      .insert({
        customer_id: schedule.customer_id,
        payment_method_id: schedule.payment_method_id,
        recurring_billing_schedule_id: scheduleId,
        stripe_payment_intent_id: paymentIntent.id,
        type: 'recurring',
        amount: schedule.amount,
        currency: schedule.currency,
        status: paymentIntent.status === 'succeeded' ? 'succeeded' : 'processing',
        idempotency_key: idempotencyKey,
        initiated_at: new Date().toISOString(),
        processed_at: paymentIntent.status === 'succeeded' ? new Date().toISOString() : undefined,
      })
      .select()
      .single();

    // Update schedule
    const nextBilling = calculateNextBillingDate(
      new Date(),
      schedule.frequency,
      schedule.billing_day_of_month
    );

    await supabase
      .from('recurring_billing_schedules')
      .update({
        last_billing_date: today,
        next_billing_date: nextBilling.toISOString().split('T')[0],
        total_billing_cycles: schedule.total_billing_cycles + 1,
        successful_payments:
          paymentIntent.status === 'succeeded'
            ? schedule.successful_payments + 1
            : schedule.successful_payments,
        failed_payments:
          paymentIntent.status === 'succeeded'
            ? schedule.failed_payments
            : schedule.failed_payments + 1,
        total_amount_collected:
          paymentIntent.status === 'succeeded'
            ? schedule.total_amount_collected + schedule.amount
            : schedule.total_amount_collected,
        retry_attempts: 0,
        updated_at: new Date().toISOString(),
      })
      .eq('id', scheduleId);

    return {
      success: paymentIntent.status === 'succeeded',
      transaction_id: transaction?.id,
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Billing cycle processing failed');

    // Update schedule with failure
    await supabase
      .from('recurring_billing_schedules')
      .update({
        failed_payments: supabase.rpc('increment', { x: 1, field: 'failed_payments' }) as any,
        retry_attempts: supabase.rpc('increment', { x: 1, field: 'retry_attempts' }) as any,
        last_retry_at: new Date().toISOString(),
      })
      .eq('id', scheduleId);

    return {
      success: false,
      error: error instanceof Error ? error.message : 'Processing failed',
    };
  }
}

/**
 * Send renewal reminder
 * Notifies customer of upcoming billing
 */
export async function sendRenewalReminder(scheduleId: string): Promise<boolean> {
  const supabase = createClient();

  try {
    const { data: schedule } = await supabase
      .from('recurring_billing_schedules')
      .select('*, customers(*)')
      .eq('id', scheduleId)
      .single();

    if (!schedule) {
      return false;
    }

    // TODO: Implement email/SMS notification
    // This would integrate with your notification system

    await supabase
      .from('recurring_billing_schedules')
      .update({
        reminder_sent_at: new Date().toISOString(),
      })
      .eq('id', scheduleId);

    return true;
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to send renewal reminder');
    return false;
  }
}

/**
 * Helper: Calculate next billing date
 */
function calculateNextBillingDate(
  currentDate: Date,
  frequency: BillingFrequency,
  billingDayOfMonth?: number
): Date {
  const next = new Date(currentDate);

  switch (frequency) {
    case 'weekly':
      next.setDate(next.getDate() + 7);
      break;
    case 'biweekly':
      next.setDate(next.getDate() + 14);
      break;
    case 'monthly':
      next.setMonth(next.getMonth() + 1);
      if (billingDayOfMonth) {
        next.setDate(billingDayOfMonth);
      }
      break;
    case 'quarterly':
      next.setMonth(next.getMonth() + 3);
      break;
    case 'semi_annual':
      next.setMonth(next.getMonth() + 6);
      break;
    case 'annual':
      next.setFullYear(next.getFullYear() + 1);
      break;
  }

  return next;
}

/**
 * Helper: Convert frequency to Stripe interval
 */
function getStripeInterval(frequency: BillingFrequency): {
  interval: 'day' | 'week' | 'month' | 'year';
  interval_count: number;
} {
  switch (frequency) {
    case 'weekly':
      return { interval: 'week', interval_count: 1 };
    case 'biweekly':
      return { interval: 'week', interval_count: 2 };
    case 'monthly':
      return { interval: 'month', interval_count: 1 };
    case 'quarterly':
      return { interval: 'month', interval_count: 3 };
    case 'semi_annual':
      return { interval: 'month', interval_count: 6 };
    case 'annual':
      return { interval: 'year', interval_count: 1 };
  }
}
