/**
 * 2SEASONS HVAC - PAYMENT RETRY LOGIC
 *
 * Intelligent payment retry system with:
 * - Exponential backoff retry scheduling (24h, 72h, 168h)
 * - Automatic dunning email notifications
 * - Payment recovery tracking
 * - Integration with Stripe for retry attempts
 */

import { createClient } from '@/lib/supabase-client';
import { stripe } from './stripe-integration';
import Stripe from 'stripe';
import { logger } from '@/lib/logger';

export interface RetrySchedule {
  attemptNumber: number;
  retryAfterHours: number;
  notificationType: 'gentle' | 'reminder' | 'urgent';
  emailType: string;
}

export const RETRY_SCHEDULE: RetrySchedule[] = [
  {
    attemptNumber: 1,
    retryAfterHours: 24,
    notificationType: 'gentle',
    emailType: 'first_retry_notice',
  }, // Day 1
  {
    attemptNumber: 2,
    retryAfterHours: 72,
    notificationType: 'reminder',
    emailType: 'second_retry_notice',
  }, // Day 3
  {
    attemptNumber: 3,
    retryAfterHours: 168,
    notificationType: 'urgent',
    emailType: 'final_notice',
  }, // Day 7
];

/**
 * Schedule payment retry for a failed payment
 * Creates payment_retry record and sends initial failure notification
 */
export async function schedulePaymentRetry(
  paymentTransactionId: string,
  failureReason: string,
  failureCode?: string,
  stripeErrorType?: string
): Promise<{ success: boolean; retry_id?: string; error?: string }> {
  const supabase = createClient();

  try {
    // Get transaction details
    const { data: transaction, error: txError } = await supabase
      .from('payment_transactions')
      .select('*')
      .eq('id', paymentTransactionId)
      .single();

    if (txError || !transaction) {
      return { success: false, error: 'Transaction not found' };
    }

    // Check if retry already exists
    const { data: existingRetry } = await supabase
      .from('payment_retries')
      .select('id')
      .eq('payment_transaction_id', paymentTransactionId)
      .in('status', ['pending', 'retrying'])
      .single();

    if (existingRetry) {
      return { success: true, retry_id: existingRetry.id };
    }

    // Calculate first retry time (24 hours from now)
    const firstRetrySchedule = RETRY_SCHEDULE[0];
    const nextRetryAt = new Date();
    nextRetryAt.setHours(nextRetryAt.getHours() + firstRetrySchedule.retryAfterHours);

    // Create payment retry record
    const { data: retry, error: retryError } = await supabase
      .from('payment_retries')
      .insert({
        payment_transaction_id: paymentTransactionId,
        invoice_id: transaction.invoice_id,
        customer_id: transaction.customer_id,
        attempt_number: 1,
        max_attempts: 3,
        next_retry_at: nextRetryAt.toISOString(),
        failure_reason: failureReason,
        failure_code: failureCode,
        stripe_error_type: stripeErrorType,
        status: 'pending',
        retry_strategy: 'exponential_backoff',
      })
      .select()
      .single();

    if (retryError) {
      logger.error({ data: retryError }, 'Failed to create retry record');
      return { success: false, error: 'Failed to create retry record' };
    }

    // Send initial payment failed email
    await sendDunningEmail(
      retry.id,
      transaction.customer_id,
      transaction.invoice_id,
      'payment_failed',
      1
    );

    return { success: true, retry_id: retry.id };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to schedule payment retry');
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Execute payment retry attempt
 * Attempts to charge payment method again
 */
export async function executePaymentRetry(
  retryId: string
): Promise<{ success: boolean; transaction_id?: string; error?: string }> {
  const supabase = createClient();

  try {
    // Get retry record with related data
    const { data: retry, error: retryError } = await supabase
      .from('payment_retries')
      .select(
        `
        *,
        payment_transactions (*),
        customers (*)
      `
      )
      .eq('id', retryId)
      .single();

    if (retryError || !retry) {
      return { success: false, error: 'Retry record not found' };
    }

    // Check if retry is due
    const now = new Date();
    const nextRetryAt = new Date(retry.next_retry_at);

    if (now < nextRetryAt) {
      return { success: false, error: 'Retry not yet scheduled' };
    }

    // Check if max attempts reached
    if (retry.attempt_number > retry.max_attempts) {
      await abandonPaymentRetry(retryId, 'Max retry attempts exceeded');
      return { success: false, error: 'Max retry attempts reached' };
    }

    // Update retry status to retrying
    await supabase
      .from('payment_retries')
      .update({
        status: 'retrying',
        last_attempt_at: new Date().toISOString(),
      })
      .eq('id', retryId);

    // Get payment method
    const { data: paymentMethod } = await supabase
      .from('payment_methods')
      .select('stripe_payment_method_id, stripe_customer_id')
      .eq('id', retry.payment_transactions.payment_method_id)
      .single();

    if (!paymentMethod?.stripe_payment_method_id) {
      await handleRetryFailure(
        retryId,
        retry.attempt_number,
        'payment_method_error',
        'Payment method not found or invalid'
      );
      return { success: false, error: 'Invalid payment method' };
    }

    // Attempt payment with Stripe (off_session)
    const idempotencyKey = `retry_${retryId}_attempt_${retry.attempt_number}_${Date.now()}`;

    try {
      const paymentIntent = await stripe.paymentIntents.create(
        {
          amount: Math.round(retry.payment_transactions.amount * 100),
          currency: retry.payment_transactions.currency.toLowerCase(),
          customer: paymentMethod.stripe_customer_id,
          payment_method: paymentMethod.stripe_payment_method_id,
          confirm: true,
          off_session: true, // Allow charging without customer present
          metadata: {
            retry_id: retryId,
            attempt_number: retry.attempt_number.toString(),
            customer_id: retry.customer_id,
            invoice_id: retry.invoice_id || '',
          },
        },
        { idempotencyKey }
      );

      // Create new transaction record
      const { data: newTransaction } = await supabase
        .from('payment_transactions')
        .insert({
          customer_id: retry.customer_id,
          invoice_id: retry.invoice_id,
          payment_method_id: retry.payment_transactions.payment_method_id,
          recurring_billing_schedule_id:
            retry.payment_transactions.recurring_billing_schedule_id,
          payment_plan_id: retry.payment_transactions.payment_plan_id,
          stripe_payment_intent_id: paymentIntent.id,
          type: retry.payment_transactions.type,
          amount: retry.payment_transactions.amount,
          currency: retry.payment_transactions.currency,
          status: paymentIntent.status === 'succeeded' ? 'succeeded' : 'failed',
          idempotency_key: idempotencyKey,
          initiated_at: new Date().toISOString(),
          processed_at:
            paymentIntent.status === 'succeeded' ? new Date().toISOString() : undefined,
          metadata: {
            is_retry: true,
            retry_id: retryId,
            retry_attempt: retry.attempt_number,
          },
        })
        .select()
        .single();

      if (paymentIntent.status === 'succeeded') {
        // SUCCESS! Payment recovered
        await handleRetrySuccess(retryId, newTransaction?.id);

        // Update invoice to paid if applicable
        if (retry.invoice_id) {
          await supabase
            .from('invoices')
            .update({
              status: 'paid',
              paid_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
            .eq('id', retry.invoice_id);
        }

        return { success: true, transaction_id: newTransaction?.id };
      } else {
        // Payment failed again
        await handleRetryFailure(
          retryId,
          retry.attempt_number,
          paymentIntent.last_payment_error?.code || 'payment_failed',
          paymentIntent.last_payment_error?.message
        );

        return {
          success: false,
          error: paymentIntent.last_payment_error?.message || 'Payment failed',
        };
      }
    } catch (stripeError: any) {
      // Stripe error (card declined, insufficient funds, etc.)
      logger.error({ data: stripeError }, 'Stripe payment retry error');

      await handleRetryFailure(
        retryId,
        retry.attempt_number,
        stripeError.decline_code || stripeError.code || 'stripe_error',
        stripeError.message
      );

      return {
        success: false,
        error: stripeError.message || 'Payment processing failed',
      };
    }
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Execute payment retry failed');

    // Update retry status to failed
    await supabase
      .from('payment_retries')
      .update({
        status: 'failed',
        failure_reason: error instanceof Error ? error.message : 'Unknown error',
      })
      .eq('id', retryId);

    return {
      success: false,
      error: error instanceof Error ? error.message : 'Retry execution failed',
    };
  }
}

/**
 * Handle successful retry
 * Updates retry record and sends success notification
 */
async function handleRetrySuccess(
  retryId: string,
  newTransactionId?: string
): Promise<void> {
  const supabase = createClient();

  try {
    const { data: retry } = await supabase
      .from('payment_retries')
      .select('*')
      .eq('id', retryId)
      .single();

    if (!retry) return;

    // Update retry record to succeeded
    await supabase
      .from('payment_retries')
      .update({
        status: 'succeeded',
        succeeded_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', retryId);

    // Send payment recovered email
    await sendDunningEmail(
      retryId,
      retry.customer_id,
      retry.invoice_id,
      'payment_recovered',
      retry.attempt_number
    );

    // Update related dunning_history if exists
    await supabase
      .from('dunning_history')
      .update({
        status: 'recovered',
        result: 'success',
        recovery_method: 'auto_retry',
      })
      .eq('payment_transaction_id', retry.payment_transaction_id);

    // Update recurring billing schedule if applicable
    const { data: transaction } = await supabase
      .from('payment_transactions')
      .select('recurring_billing_schedule_id')
      .eq('id', retry.payment_transaction_id)
      .single();

    if (transaction?.recurring_billing_schedule_id) {
      await supabase
        .from('recurring_billing_schedules')
        .update({
          status: 'active',
          retry_attempts: 0,
          successful_payments: supabase.sql`successful_payments + 1`,
        })
        .eq('id', transaction.recurring_billing_schedule_id);
    }
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to handle retry success');
  }
}

/**
 * Handle retry failure
 * Schedules next retry or abandons if max attempts reached
 */
async function handleRetryFailure(
  retryId: string,
  currentAttempt: number,
  failureCode: string,
  failureMessage?: string
): Promise<void> {
  const supabase = createClient();

  try {
    const { data: retry } = await supabase
      .from('payment_retries')
      .select('*')
      .eq('id', retryId)
      .single();

    if (!retry) return;

    const nextAttempt = currentAttempt + 1;

    if (nextAttempt > retry.max_attempts) {
      // Max attempts reached - abandon
      await abandonPaymentRetry(retryId, 'Max retry attempts exceeded');
      return;
    }

    // Schedule next retry
    const nextSchedule = RETRY_SCHEDULE[nextAttempt - 1];
    const nextRetryAt = new Date();
    nextRetryAt.setHours(nextRetryAt.getHours() + nextSchedule.retryAfterHours);

    await supabase
      .from('payment_retries')
      .update({
        status: 'pending',
        attempt_number: nextAttempt,
        next_retry_at: nextRetryAt.toISOString(),
        failure_code: failureCode,
        failure_reason: failureMessage,
        updated_at: new Date().toISOString(),
      })
      .eq('id', retryId);

    // Send dunning email for next attempt
    await sendDunningEmail(
      retryId,
      retry.customer_id,
      retry.invoice_id,
      nextSchedule.emailType,
      nextAttempt
    );

    // Update dunning_history
    await supabase
      .from('dunning_history')
      .update({
        status: 'retry_failed',
        attempt_number: nextAttempt,
        result: failureCode as any,
        failure_code: failureCode,
        failure_message: failureMessage,
        next_retry_at: nextRetryAt.toISOString(),
      })
      .eq('payment_transaction_id', retry.payment_transaction_id);
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to handle retry failure');
  }
}

/**
 * Abandon payment retry
 * Called when max attempts reached or manually canceled
 */
async function abandonPaymentRetry(retryId: string, reason: string): Promise<void> {
  const supabase = createClient();

  try {
    const { data: retry } = await supabase
      .from('payment_retries')
      .select('*')
      .eq('id', retryId)
      .single();

    if (!retry) return;

    // Update retry record
    await supabase
      .from('payment_retries')
      .update({
        status: 'abandoned',
        abandoned_reason: reason,
        updated_at: new Date().toISOString(),
      })
      .eq('id', retryId);

    // Send final abandonment email
    await sendDunningEmail(
      retryId,
      retry.customer_id,
      retry.invoice_id,
      'payment_abandoned',
      retry.attempt_number
    );

    // Update invoice to overdue
    if (retry.invoice_id) {
      await supabase
        .from('invoices')
        .update({
          status: 'overdue',
          updated_at: new Date().toISOString(),
        })
        .eq('id', retry.invoice_id);
    }

    // Suspend subscription or payment plan if applicable
    const { data: transaction } = await supabase
      .from('payment_transactions')
      .select('recurring_billing_schedule_id, payment_plan_id')
      .eq('id', retry.payment_transaction_id)
      .single();

    if (transaction?.recurring_billing_schedule_id) {
      await supabase
        .from('recurring_billing_schedules')
        .update({
          status: 'suspended',
          cancellation_reason: 'Payment failure after multiple retry attempts',
        })
        .eq('id', transaction.recurring_billing_schedule_id);
    }

    if (transaction?.payment_plan_id) {
      await supabase
        .from('payment_plans')
        .update({
          status: 'defaulted',
        })
        .eq('id', transaction.payment_plan_id);
    }

    // Update dunning_history
    await supabase
      .from('dunning_history')
      .update({
        status: 'abandoned',
        result: 'failed' as any,
      })
      .eq('payment_transaction_id', retry.payment_transaction_id);
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to abandon payment retry');
  }
}

/**
 * Send dunning email notification
 * Logs email in dunning_emails table
 */
async function sendDunningEmail(
  retryId: string,
  customerId: string,
  invoiceId: string | null,
  emailType: string,
  sequenceStep: number
): Promise<void> {
  const supabase = createClient();

  try {
    // Get customer email
    const { data: customer } = await supabase
      .from('customers')
      .select('email, first_name, last_name')
      .eq('id', customerId)
      .single();

    if (!customer?.email) {
      logger.error('Customer email not found');
      return;
    }

    // TODO: Integrate with actual email service (Resend, SendGrid, etc.)
    // For now, just log the email

    const subject = getEmailSubject(emailType, sequenceStep);

    // Log dunning email
    await supabase.from('dunning_emails').insert({
      customer_id: customerId,
      invoice_id: invoiceId,
      payment_retry_id: retryId,
      sequence_step: sequenceStep,
      email_type: emailType,
      to_email: customer.email,
      subject: subject,
      sent_at: new Date().toISOString(),
      metadata: {
        customer_name: `${customer.first_name} ${customer.last_name}`,
      },
    });

    // Update retry notification count
    await supabase
      .from('payment_retries')
      .update({
        customer_notified: true,
        last_notification_at: new Date().toISOString(),
        notification_count: supabase.sql`notification_count + 1`,
      })
      .eq('id', retryId);

    if (process.env.NODE_ENV === 'development') {
      logger.debug(`Dunning email sent: ${emailType} to ${customer.email} (Step ${sequenceStep})`);
    }
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to send dunning email');
  }
}

/**
 * Get email subject based on type
 */
function getEmailSubject(emailType: string, sequenceStep: number): string {
  const subjects: Record<string, string> = {
    payment_failed: 'Payment Failed - Action Required',
    first_retry_notice: 'Payment Retry Scheduled - Please Review',
    second_retry_notice: 'Important: Payment Retry Reminder',
    final_notice: 'URGENT: Final Payment Attempt Notice',
    payment_abandoned: 'Payment Failed - Account Action Required',
    payment_recovered: 'Payment Successful - Thank You!',
  };

  return subjects[emailType] || 'Payment Notification';
}

/**
 * Process all pending payment retries
 * Called by cron job
 */
export async function processPendingPaymentRetries(): Promise<{
  processed: number;
  succeeded: number;
  failed: number;
  errors: string[];
}> {
  const supabase = createClient();
  let processed = 0;
  let succeeded = 0;
  let failed = 0;
  const errors: string[] = [];

  try {
    // Get all retries due for processing
    const { data: dueRetries, error } = await supabase
      .from('payment_retries')
      .select('id, attempt_number, customer_id')
      .in('status', ['pending', 'retrying'])
      .lte('next_retry_at', new Date().toISOString())
      .order('next_retry_at', { ascending: true })
      .limit(50); // Process in batches of 50

    if (error) {
      errors.push(`Failed to fetch due retries: ${error.message}`);
      return { processed, succeeded, failed, errors };
    }

    if (!dueRetries || dueRetries.length === 0) {
      if (process.env.NODE_ENV === 'development') { logger.debug('No payment retries due for processing'); };
      return { processed, succeeded, failed, errors };
    }

    if (process.env.NODE_ENV === 'development') { logger.debug(`Processing ${dueRetries.length} payment retries...`); };

    // Process each retry
    for (const retry of dueRetries) {
      try {
        const result = await executePaymentRetry(retry.id);
        processed++;

        if (result.success) {
          succeeded++;
          if (process.env.NODE_ENV === 'development') { logger.debug(`Retry ${retry.id} succeeded for customer ${retry.customer_id}`
          ); };
        } else {
          failed++;
          if (process.env.NODE_ENV === 'development') { logger.debug(`Retry ${retry.id} failed for customer ${retry.customer_id}: ${result.error}`
          ); };
        }

        // Small delay to avoid rate limits
        await new Promise((resolve) => setTimeout(resolve, 1000));
      } catch (error) {
        failed++;
        const errorMsg = `Retry ${retry.id} error: ${error instanceof Error ? error.message : 'Unknown error'}`;
        errors.push(errorMsg);
        logger.error({ error: errorMsg });
      }
    }

    return { processed, succeeded, failed, errors };
  } catch (error) {
    const errorMsg = `Fatal error processing retries: ${error instanceof Error ? error.message : 'Unknown error'}`;
    errors.push(errorMsg);
    logger.error({ error: errorMsg });
    return { processed, succeeded, failed, errors };
  }
}

/**
 * Get retry statistics
 */
export async function getRetryStatistics(
  customerId?: string
): Promise<{
  total_retries: number;
  succeeded: number;
  pending: number;
  abandoned: number;
  success_rate: number;
}> {
  const supabase = createClient();

  try {
    let query = supabase.from('payment_retries').select('status');

    if (customerId) {
      query = query.eq('customer_id', customerId);
    }

    const { data: retries } = await query;

    if (!retries || retries.length === 0) {
      return {
        total_retries: 0,
        succeeded: 0,
        pending: 0,
        abandoned: 0,
        success_rate: 0,
      };
    }

    const total_retries = retries.length;
    const succeeded = retries.filter((r) => r.status === 'succeeded').length;
    const pending = retries.filter((r) =>
      ['pending', 'retrying'].includes(r.status)
    ).length;
    const abandoned = retries.filter((r) => r.status === 'abandoned').length;
    const success_rate = total_retries > 0 ? (succeeded / total_retries) * 100 : 0;

    return {
      total_retries,
      succeeded,
      pending,
      abandoned,
      success_rate: Number(success_rate.toFixed(2)),
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to get retry statistics');
    return {
      total_retries: 0,
      succeeded: 0,
      pending: 0,
      abandoned: 0,
      success_rate: 0,
    };
  }
}
