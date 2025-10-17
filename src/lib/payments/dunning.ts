/**
 * 2SEASONS HVAC - DUNNING MANAGEMENT LIBRARY
 *
 * Comprehensive failed payment recovery with:
 * - Automatic retry logic (3 attempts over 7 days)
 * - Exponential backoff strategy
 * - Customer notifications (email/SMS)
 * - Account suspension rules
 * - Dunning metrics tracking
 * - Recovery workflows
 */

import { createClient } from '@/lib/supabase-client';
import {
  DunningHistory,
  DunningConfig,
  DunningStatus,
  RetryStrategy,
  PaymentError,
} from './types';
import { stripe } from './stripe-integration';
import { logger } from '@/lib/logger';

// Default dunning configuration
const DEFAULT_DUNNING_CONFIG: DunningConfig = {
  max_attempts: 3,
  retry_strategy: 'exponential_backoff',
  retry_intervals_hours: [24, 72, 168], // 1 day, 3 days, 7 days
  send_notifications: true,
  suspend_account_after_attempts: 3,
  notification_templates: {
    first_failure: 'payment_failed_first',
    second_failure: 'payment_failed_second',
    final_failure: 'payment_failed_final',
  },
};

/**
 * Initialize dunning process for failed payment
 * Creates dunning record and schedules first retry
 */
export async function initiateDunning(
  transactionId: string,
  config: Partial<DunningConfig> = {}
): Promise<{ success: boolean; dunning_id?: string; error?: string }> {
  const supabase = createClient();
  const dunningConfig = { ...DEFAULT_DUNNING_CONFIG, ...config };

  try {
    // Get transaction details
    const { data: transaction, error: txError } = await supabase
      .from('payment_transactions')
      .select('*')
      .eq('id', transactionId)
      .single();

    if (txError || !transaction) {
      throw new Error('Transaction not found');
    }

    // Check if transaction actually failed
    if (transaction.status !== 'failed') {
      return {
        success: false,
        error: 'Transaction did not fail',
      };
    }

    // Check if dunning already exists
    const { data: existingDunning } = await supabase
      .from('dunning_history')
      .select('id')
      .eq('payment_transaction_id', transactionId)
      .eq('status', 'pending')
      .single();

    if (existingDunning) {
      return {
        success: true,
        dunning_id: existingDunning.id,
      };
    }

    // Calculate first retry time
    const firstRetryHours = dunningConfig.retry_intervals_hours[0];
    const scheduledRetryAt = new Date();
    scheduledRetryAt.setHours(scheduledRetryAt.getHours() + firstRetryHours);

    // Create dunning record
    const { data: dunning, error: dunningError } = await supabase
      .from('dunning_history')
      .insert({
        customer_id: transaction.customer_id,
        payment_transaction_id: transactionId,
        recurring_billing_schedule_id: transaction.recurring_billing_schedule_id,
        payment_plan_id: transaction.payment_plan_id,
        attempt_number: 1,
        max_attempts: dunningConfig.max_attempts,
        status: 'pending',
        scheduled_retry_at: scheduledRetryAt.toISOString(),
        retry_strategy: dunningConfig.retry_strategy,
        retry_interval_hours: firstRetryHours,
        payment_method_id: transaction.payment_method_id,
        original_payment_method_id: transaction.payment_method_id,
        original_amount: transaction.amount,
        attempted_amount: transaction.amount,
        total_amount: transaction.amount,
      })
      .select()
      .single();

    if (dunningError) {
      throw new Error('Failed to create dunning record');
    }

    // Send initial failure notification
    if (dunningConfig.send_notifications) {
      await sendDunningNotification(dunning.id, 'first_failure');
    }

    return {
      success: true,
      dunning_id: dunning.id,
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Dunning initiation failed');
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Initiation failed',
    };
  }
}

/**
 * Retry failed payment
 * Attempts to charge again with same or updated payment method
 */
export async function retryPayment(
  dunningId: string,
  newPaymentMethodId?: string
): Promise<{ success: boolean; transaction_id?: string; error?: string }> {
  const supabase = createClient();

  try {
    // Get dunning record
    const { data: dunning, error: dunningError } = await supabase
      .from('dunning_history')
      .select('*')
      .eq('id', dunningId)
      .single();

    if (dunningError || !dunning) {
      throw new Error('Dunning record not found');
    }

    // Check if retry is due
    const now = new Date();
    const scheduledRetry = new Date(dunning.scheduled_retry_at);

    if (now < scheduledRetry) {
      return {
        success: false,
        error: 'Retry not yet scheduled',
      };
    }

    // Check if max attempts reached
    if (dunning.attempt_number >= dunning.max_attempts) {
      await updateDunningStatus(dunningId, 'abandoned');
      return {
        success: false,
        error: 'Max retry attempts reached',
      };
    }

    // Update dunning to in_progress
    await supabase
      .from('dunning_history')
      .update({
        status: 'in_progress',
        attempted_at: new Date().toISOString(),
      })
      .eq('id', dunningId);

    // Get payment method (new or original)
    const paymentMethodId = newPaymentMethodId || dunning.payment_method_id;
    const { data: paymentMethod } = await supabase
      .from('payment_methods')
      .select('stripe_payment_method_id, stripe_customer_id')
      .eq('id', paymentMethodId)
      .single();

    if (!paymentMethod?.stripe_payment_method_id) {
      await handleRetryFailure(dunningId, 'payment_method_error', 'Invalid payment method');
      return {
        success: false,
        error: 'Invalid payment method',
      };
    }

    // Calculate any late fees
    let lateFees = 0;
    if (dunning.recurring_billing_schedule_id || dunning.payment_plan_id) {
      lateFees = calculateLateFees(dunning);
    }

    const totalAmount = dunning.original_amount + lateFees;

    // Attempt payment with Stripe
    const idempotencyKey = `retry_${dunningId}_${dunning.attempt_number}_${Date.now()}`;

    try {
      const paymentIntent = await stripe.paymentIntents.create(
        {
          amount: Math.round(totalAmount * 100),
          currency: 'usd',
          customer: paymentMethod.stripe_customer_id,
          payment_method: paymentMethod.stripe_payment_method_id,
          confirm: true,
          off_session: true,
          metadata: {
            dunning_id: dunningId,
            retry_attempt: dunning.attempt_number,
            customer_id: dunning.customer_id,
          },
        },
        { idempotencyKey }
      );

      // Create transaction record
      const { data: transaction } = await supabase
        .from('payment_transactions')
        .insert({
          customer_id: dunning.customer_id,
          payment_method_id: paymentMethodId,
          recurring_billing_schedule_id: dunning.recurring_billing_schedule_id,
          payment_plan_id: dunning.payment_plan_id,
          stripe_payment_intent_id: paymentIntent.id,
          type: dunning.recurring_billing_schedule_id ? 'recurring' : 'installment',
          amount: totalAmount,
          currency: 'usd',
          status: paymentIntent.status === 'succeeded' ? 'succeeded' : 'failed',
          idempotency_key: idempotencyKey,
          initiated_at: new Date().toISOString(),
          processed_at:
            paymentIntent.status === 'succeeded' ? new Date().toISOString() : undefined,
        })
        .select()
        .single();

      if (paymentIntent.status === 'succeeded') {
        // Payment succeeded!
        await handleRetrySuccess(
          dunningId,
          transaction?.id,
          newPaymentMethodId !== undefined
        );

        return {
          success: true,
          transaction_id: transaction?.id,
        };
      } else {
        // Payment failed again
        await handleRetryFailure(
          dunningId,
          'failed',
          paymentIntent.last_payment_error?.message
        );

        return {
          success: false,
          error: paymentIntent.last_payment_error?.message || 'Payment failed',
        };
      }
    } catch (stripeError: any) {
      // Stripe error
      const errorCode =
        stripeError.decline_code || stripeError.code || 'unknown_error';
      await handleRetryFailure(dunningId, errorCode, stripeError.message);

      return {
        success: false,
        error: stripeError.message,
      };
    }
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Payment retry failed');

    await supabase
      .from('dunning_history')
      .update({
        status: 'retry_failed',
        result: 'failed',
      })
      .eq('id', dunningId);

    return {
      success: false,
      error: error instanceof Error ? error.message : 'Retry failed',
    };
  }
}

/**
 * Handle successful retry
 * Updates dunning status and related records
 */
async function handleRetrySuccess(
  dunningId: string,
  transactionId?: string,
  paymentMethodChanged: boolean = false
): Promise<void> {
  const supabase = createClient();

  try {
    const { data: dunning } = await supabase
      .from('dunning_history')
      .select('*')
      .eq('id', dunningId)
      .single();

    if (!dunning) return;

    const recoveryTime = calculateRecoveryTime(
      new Date(dunning.created_at),
      new Date()
    );

    // Update dunning record
    await supabase
      .from('dunning_history')
      .update({
        status: 'recovered',
        result: 'success',
        payment_method_changed: paymentMethodChanged,
        time_to_recovery_hours: recoveryTime,
        recovery_method: paymentMethodChanged ? 'customer_initiated' : 'auto_retry',
      })
      .eq('id', dunningId);

    // Update related schedule if applicable
    if (dunning.recurring_billing_schedule_id) {
      await supabase
        .from('recurring_billing_schedules')
        .update({
          status: 'active',
          retry_attempts: 0,
          successful_payments: supabase.rpc('increment', {
            x: 1,
            field: 'successful_payments',
          }) as any,
        })
        .eq('id', dunning.recurring_billing_schedule_id);
    }

    // Send success notification
    await sendDunningNotification(dunningId, 'recovery_success');
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to handle retry success');
  }
}

/**
 * Handle retry failure
 * Schedules next retry or abandons if max attempts reached
 */
async function handleRetryFailure(
  dunningId: string,
  errorCode: string,
  errorMessage?: string
): Promise<void> {
  const supabase = createClient();

  try {
    const { data: dunning } = await supabase
      .from('dunning_history')
      .select('*')
      .eq('id', dunningId)
      .single();

    if (!dunning) return;

    const nextAttempt = dunning.attempt_number + 1;

    if (nextAttempt > dunning.max_attempts) {
      // Max attempts reached - abandon
      await supabase
        .from('dunning_history')
        .update({
          status: 'abandoned',
          result: errorCode as any,
          failure_code: errorCode,
          failure_message: errorMessage,
        })
        .eq('id', dunningId);

      // Suspend account if configured
      await suspendAccount(dunning.customer_id, dunningId);

      // Send final failure notification
      await sendDunningNotification(dunningId, 'final_failure');

      // Update related schedule
      if (dunning.recurring_billing_schedule_id) {
        await supabase
          .from('recurring_billing_schedules')
          .update({
            status: 'suspended',
          })
          .eq('id', dunning.recurring_billing_schedule_id);
      }

      if (dunning.payment_plan_id) {
        await supabase
          .from('payment_plans')
          .update({
            status: 'defaulted',
          })
          .eq('id', dunning.payment_plan_id);
      }
    } else {
      // Schedule next retry
      const retryIntervals =
        DEFAULT_DUNNING_CONFIG.retry_intervals_hours;
      const nextRetryHours = retryIntervals[nextAttempt - 1] || retryIntervals[retryIntervals.length - 1];

      const nextRetryAt = new Date();
      nextRetryAt.setHours(nextRetryAt.getHours() + nextRetryHours);

      await supabase
        .from('dunning_history')
        .update({
          status: 'retry_failed',
          result: errorCode as any,
          failure_code: errorCode,
          failure_message: errorMessage,
          attempt_number: nextAttempt,
          next_retry_at: nextRetryAt.toISOString(),
          retry_interval_hours: nextRetryHours,
        })
        .eq('id', dunningId);

      // Send retry notification
      const notificationType =
        nextAttempt === 2 ? 'second_failure' : 'retry_scheduled';
      await sendDunningNotification(dunningId, notificationType);
    }
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to handle retry failure');
  }
}

/**
 * Send dunning notification
 * Sends email/SMS to customer about payment failure
 */
async function sendDunningNotification(
  dunningId: string,
  type: string
): Promise<boolean> {
  const supabase = createClient();

  try {
    const { data: dunning } = await supabase
      .from('dunning_history')
      .select('*, customers(*)')
      .eq('id', dunningId)
      .single();

    if (!dunning) return false;

    // TODO: Implement notification sending via email/SMS
    // This would integrate with your notification system (e.g., Resend, Twilio)

    // For now, just log and update record
    if (process.env.NODE_ENV === 'development') { logger.debug(`Sending ${type} notification to customer ${dunning.customer_id}`); };

    await supabase
      .from('dunning_history')
      .update({
        notification_sent: true,
        notification_type: 'email',
        notification_sent_at: new Date().toISOString(),
      })
      .eq('id', dunningId);

    return true;
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to send dunning notification');
    return false;
  }
}

/**
 * Suspend customer account
 * Marks account as suspended due to failed payments
 */
async function suspendAccount(
  customerId: string,
  dunningId: string
): Promise<void> {
  const supabase = createClient();

  try {
    await supabase
      .from('dunning_history')
      .update({
        account_suspended: true,
        account_suspended_at: new Date().toISOString(),
        suspension_reason: 'Max payment retry attempts exceeded',
      })
      .eq('id', dunningId);

    // TODO: Implement actual account suspension logic
    // This might involve updating customer status, revoking access, etc.
    if (process.env.NODE_ENV === 'development') { logger.debug(`Account suspended for customer: ${customerId}`); };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to suspend account');
  }
}

/**
 * Process pending dunning retries
 * Called by scheduled job to process all due retries
 */
export async function processPendingRetries(): Promise<{
  processed: number;
  successful: number;
  failed: number;
}> {
  const supabase = createClient();
  let processed = 0;
  let successful = 0;
  let failed = 0;

  try {
    // Get all pending retries that are due
    const { data: pendingRetries, error } = await supabase
      .from('dunning_history')
      .select('id')
      .in('status', ['pending', 'retry_failed'])
      .lte('scheduled_retry_at', new Date().toISOString())
      .order('scheduled_retry_at', { ascending: true })
      .limit(50); // Process in batches

    if (error || !pendingRetries) {
      throw new Error('Failed to fetch pending retries');
    }

    // Process each retry
    for (const retry of pendingRetries) {
      const result = await retryPayment(retry.id);
      processed++;

      if (result.success) {
        successful++;
      } else {
        failed++;
      }

      // Add small delay between retries to avoid rate limits
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    return { processed, successful, failed };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to process pending retries');
    return { processed, successful, failed };
  }
}

/**
 * Get dunning metrics for customer
 * Returns comprehensive dunning statistics
 */
export async function getDunningMetrics(customerId: string): Promise<{
  total_failures: number;
  total_recoveries: number;
  total_abandoned: number;
  recovery_rate: number;
  average_recovery_time_hours: number;
  current_suspended: boolean;
}> {
  const supabase = createClient();

  try {
    const { data: metrics } = await supabase
      .from('dunning_history')
      .select('status, time_to_recovery_hours, account_suspended')
      .eq('customer_id', customerId);

    if (!metrics || metrics.length === 0) {
      return {
        total_failures: 0,
        total_recoveries: 0,
        total_abandoned: 0,
        recovery_rate: 0,
        average_recovery_time_hours: 0,
        current_suspended: false,
      };
    }

    const total_failures = metrics.length;
    const total_recoveries = metrics.filter((m) => m.status === 'recovered').length;
    const total_abandoned = metrics.filter((m) => m.status === 'abandoned').length;
    const recovery_rate =
      total_failures > 0 ? (total_recoveries / total_failures) * 100 : 0;

    const recoveryTimes = metrics
      .filter((m) => m.time_to_recovery_hours !== null)
      .map((m) => m.time_to_recovery_hours);

    const average_recovery_time_hours =
      recoveryTimes.length > 0
        ? recoveryTimes.reduce((sum, time) => sum + time, 0) / recoveryTimes.length
        : 0;

    const current_suspended = metrics.some((m) => m.account_suspended);

    return {
      total_failures,
      total_recoveries,
      total_abandoned,
      recovery_rate: Number(recovery_rate.toFixed(2)),
      average_recovery_time_hours: Number(average_recovery_time_hours.toFixed(2)),
      current_suspended,
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to get dunning metrics');
    return {
      total_failures: 0,
      total_recoveries: 0,
      total_abandoned: 0,
      recovery_rate: 0,
      average_recovery_time_hours: 0,
      current_suspended: false,
    };
  }
}

/**
 * Update dunning status
 */
async function updateDunningStatus(
  dunningId: string,
  status: DunningStatus
): Promise<void> {
  const supabase = createClient();

  await supabase
    .from('dunning_history')
    .update({
      status,
      updated_at: new Date().toISOString(),
    })
    .eq('id', dunningId);
}

/**
 * Helper: Calculate late fees
 */
function calculateLateFees(dunning: any): number {
  // TODO: Implement late fee calculation based on schedule/plan settings
  // For now, return 0
  return 0;
}

/**
 * Helper: Calculate recovery time in hours
 */
function calculateRecoveryTime(startDate: Date, endDate: Date): number {
  const diffMs = endDate.getTime() - startDate.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60));
}

/**
 * Cancel dunning process
 * Stops retry attempts for a failed payment
 */
export async function cancelDunning(
  dunningId: string,
  reason?: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = createClient();

  try {
    await supabase
      .from('dunning_history')
      .update({
        status: 'abandoned',
        result: 'cancelled',
        notes: reason,
        updated_at: new Date().toISOString(),
      })
      .eq('id', dunningId);

    return { success: true };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to cancel dunning');
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Cancellation failed',
    };
  }
}
