/**
 * API Route: Stripe Webhook Handler
 * POST /api/webhooks/stripe
 *
 * Handles webhook events from Stripe
 * IMPORTANT: Webhook signature verification is critical for security
 */

import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { verifyWebhookSignature, handleWebhookEvent } from '@/lib/payments/stripe-integration';
import { createClient } from '@/lib/supabase-client';
import { logger } from '@/lib/logger';

// Disable body parsing so we can verify the raw body
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    // Get raw body for signature verification
    const body = await request.text();
    const headersList = await headers();
    const signature = headersList.get('stripe-signature');

    if (!signature) {
      logger.error('Missing Stripe signature');
      return NextResponse.json(
        { error: 'Missing signature' },
        { status: 400 }
      );
    }

    // Verify webhook signature
    const event = verifyWebhookSignature(body, signature);

    if (!event) {
      logger.error('Invalid webhook signature');
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 400 }
      );
    }

    if (process.env.NODE_ENV === 'development') { logger.debug(`Received Stripe webhook: ${event.type}`); };

    // Handle the event
    try {
      await handleWebhookEvent(event);

      // Additional custom event handling
      await handleCustomEvents(event);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Webhook handling error');
      // Still return 200 to prevent Stripe from retrying
      // Log the error for manual review
      return NextResponse.json({
        received: true,
        error: 'Processing error',
      });
    }

    // Return 200 to acknowledge receipt
    return NextResponse.json({ received: true });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Webhook error');
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    );
  }
}

/**
 * Handle custom business logic for webhook events
 */
async function handleCustomEvents(event: any): Promise<void> {
  const supabase = createClient();

  switch (event.type) {
    case 'customer.subscription.created': {
      const subscription = event.data.object;
      if (process.env.NODE_ENV === 'development') { logger.debug({ data: subscription.id }, 'Subscription created:'); };

      // Update local subscription record
      await supabase
        .from('recurring_billing_schedules')
        .update({
          status: 'active',
          updated_at: new Date().toISOString(),
        })
        .eq('stripe_subscription_id', subscription.id);
      break;
    }

    case 'customer.subscription.updated': {
      const subscription = event.data.object;
      if (process.env.NODE_ENV === 'development') { logger.debug({ data: subscription.id }, 'Subscription updated:'); };

      // Update subscription status
      const status = subscription.status === 'active' ? 'active' :
                     subscription.status === 'past_due' ? 'past_due' :
                     subscription.status === 'canceled' ? 'cancelled' :
                     subscription.status === 'paused' ? 'paused' : 'active';

      await supabase
        .from('recurring_billing_schedules')
        .update({
          status,
          updated_at: new Date().toISOString(),
        })
        .eq('stripe_subscription_id', subscription.id);
      break;
    }

    case 'customer.subscription.deleted': {
      const subscription = event.data.object;
      if (process.env.NODE_ENV === 'development') { logger.debug({ data: subscription.id }, 'Subscription deleted:'); };

      await supabase
        .from('recurring_billing_schedules')
        .update({
          status: 'cancelled',
          cancelled_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('stripe_subscription_id', subscription.id);
      break;
    }

    case 'invoice.payment_succeeded': {
      const invoice = event.data.object;
      if (process.env.NODE_ENV === 'development') { logger.debug({ data: invoice.id }, 'Invoice payment succeeded:'); };

      // Find and update recurring billing schedule
      if (invoice.subscription) {
        const { data: schedule } = await supabase
          .from('recurring_billing_schedules')
          .select('*')
          .eq('stripe_subscription_id', invoice.subscription)
          .single();

        if (schedule) {
          await supabase
            .from('recurring_billing_schedules')
            .update({
              last_billing_date: new Date().toISOString().split('T')[0],
              successful_payments: schedule.successful_payments + 1,
              total_amount_collected: schedule.total_amount_collected + (invoice.amount_paid / 100),
              retry_attempts: 0,
              updated_at: new Date().toISOString(),
            })
            .eq('id', schedule.id);
        }
      }
      break;
    }

    case 'invoice.payment_failed': {
      const invoice = event.data.object;
      if (process.env.NODE_ENV === 'development') { logger.debug({ data: invoice.id }, 'Invoice payment failed:'); };

      // Find recurring billing schedule and initiate dunning
      if (invoice.subscription) {
        const { data: schedule } = await supabase
          .from('recurring_billing_schedules')
          .select('*')
          .eq('stripe_subscription_id', invoice.subscription)
          .single();

        if (schedule) {
          await supabase
            .from('recurring_billing_schedules')
            .update({
              status: 'past_due',
              failed_payments: schedule.failed_payments + 1,
              retry_attempts: schedule.retry_attempts + 1,
              last_retry_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
            .eq('id', schedule.id);

          // TODO: Initiate dunning process
          // await initiateDunning(transactionId);
        }
      }
      break;
    }

    case 'charge.dispute.created': {
      const dispute = event.data.object;
      if (process.env.NODE_ENV === 'development') { logger.debug({ data: dispute.id }, 'Dispute created:'); };

      // Find related transaction
      const { data: transaction } = await supabase
        .from('payment_transactions')
        .select('*')
        .eq('stripe_charge_id', dispute.charge)
        .single();

      if (transaction) {
        // Log dispute for manual review
        logger.warn({ data: transaction.id }, 'Payment dispute created for transaction:');

        // TODO: Send notification to admin
        // TODO: Create dispute record in database
      }
      break;
    }

    case 'payment_method.attached': {
      const paymentMethod = event.data.object;
      if (process.env.NODE_ENV === 'development') { logger.debug({ data: paymentMethod.id }, 'Payment method attached:'); };
      // Payment method already handled by stripe-integration.ts
      break;
    }

    case 'payment_method.detached': {
      const paymentMethod = event.data.object;
      if (process.env.NODE_ENV === 'development') { logger.debug({ data: paymentMethod.id }, 'Payment method detached:'); };

      // Mark as disabled in our system
      await supabase
        .from('payment_methods')
        .update({
          status: 'disabled',
          updated_at: new Date().toISOString(),
        })
        .eq('stripe_payment_method_id', paymentMethod.id);
      break;
    }

    case 'charge.refunded': {
      const charge = event.data.object;
      if (process.env.NODE_ENV === 'development') { logger.debug({ data: charge.id }, 'Charge refunded:'); };

      // Update refund status
      const refundId = charge.refunds?.data[0]?.id;
      if (refundId) {
        await supabase
          .from('refunds')
          .update({
            status: 'succeeded',
            completed_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq('stripe_refund_id', refundId);
      }
      break;
    }

    default:
      if (process.env.NODE_ENV === 'development') { logger.debug(`Unhandled event type: ${event.type}`); };
  }
}

// Export for testing purposes
export { handleCustomEvents };
