/**
 * 2SEASONS HVAC - PAYMENT RETRY & DUNNING SYSTEM
 *
 * Complete payment retry and dunning management with:
 * - Automatic retry scheduling with exponential backoff
 * - Smart dunning level escalation
 * - Email and SMS notifications
 * - Late fee calculation
 * - Service suspension after max retries
 * - Recovery tracking and metrics
 */

import { createClient } from '@/lib/supabase-client';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { stripe } from '@/lib/payments/stripe-integration';
import { sendEmail } from '@/lib/email/send';
import { sendSMS } from '@/lib/notifications/sms';
import { COMPANY_INFO } from '@/lib/company-info';
import { logger } from '@/lib/logger';

// =====================================================
// TYPES
// =====================================================

export type DunningLevel = 1 | 2 | 3 | 4;
export type RetryStrategy = 'immediate' | 'linear' | 'exponential_backoff';

export interface RetryConfig {
  max_attempts: number;
  retry_strategy: RetryStrategy;
  retry_intervals_hours: number[]; // [24, 72, 168] = 1 day, 3 days, 7 days
  send_email_notifications: boolean;
  send_sms_notifications: boolean;
  late_fee_per_attempt: number;
  suspend_after_max_attempts: boolean;
}

export interface DunningEmailTemplate {
  subject: string;
  html: string;
  text: string;
}

// =====================================================
// CONFIGURATION
// =====================================================

const DEFAULT_RETRY_CONFIG: RetryConfig = {
  max_attempts: 3,
  retry_strategy: 'exponential_backoff',
  retry_intervals_hours: [24, 72, 168], // 1 day, 3 days, 7 days
  send_email_notifications: true,
  send_sms_notifications: true,
  late_fee_per_attempt: 10.0, // $10 per failed attempt
  suspend_after_max_attempts: true,
};

// =====================================================
// RETRY SCHEDULING
// =====================================================

/**
 * Schedule automatic payment retry with exponential backoff
 * Creates retry record and schedules first attempt
 */
export async function schedulePaymentRetry(
  transactionId: string,
  config: Partial<RetryConfig> = {}
): Promise<{ success: boolean; retry_id?: string; next_retry_at?: string; error?: string }> {
  const supabase = getSupabaseAdmin();
  const retryConfig = { ...DEFAULT_RETRY_CONFIG, ...config };

  try {
    // Get transaction details
    const { data: transaction, error: txError } = await supabase
      .from('payment_transactions')
      .select('*, customers(*), invoices(*), payment_methods(*)')
      .eq('id', transactionId)
      .single();

    if (txError || !transaction) {
      throw new Error('Transaction not found');
    }

    // Only schedule retry for failed transactions
    if (transaction.status !== 'failed') {
      return {
        success: false,
        error: 'Transaction must have failed status to schedule retry',
      };
    }

    // Check if retry already exists
    const { data: existingRetry } = await supabase
      .from('payment_retries')
      .select('id, next_retry_at')
      .eq('payment_transaction_id', transactionId)
      .in('status', ['pending', 'retrying'])
      .single();

    if (existingRetry) {
      return {
        success: true,
        retry_id: existingRetry.id,
        next_retry_at: existingRetry.next_retry_at,
      };
    }

    // Calculate first retry time
    const firstRetryHours = retryConfig.retry_intervals_hours[0];
    const nextRetryAt = new Date();
    nextRetryAt.setHours(nextRetryAt.getHours() + firstRetryHours);

    // Create payment retry record
    const { data: retry, error: retryError } = await supabase
      .from('payment_retries')
      .insert({
        payment_transaction_id: transactionId,
        invoice_id: transaction.invoice_id,
        customer_id: transaction.customer_id,
        attempt_number: 1,
        max_attempts: retryConfig.max_attempts,
        next_retry_at: nextRetryAt.toISOString(),
        failure_reason: transaction.failure_message,
        failure_code: transaction.failure_code,
        status: 'pending',
        retry_strategy: retryConfig.retry_strategy,
        metadata: {
          original_amount: transaction.amount,
          currency: transaction.currency,
          config: retryConfig,
        },
      })
      .select()
      .single();

    if (retryError) {
      throw new Error(`Failed to create retry record: ${retryError.message}`);
    }

    // Send initial failure notification (Dunning Level 1)
    if (retryConfig.send_email_notifications) {
      await sendDunningEmail(retry.id, 1);
    }

    logger.info({
      retry_id: retry.id,
      transaction_id: transactionId,
      customer_id: transaction.customer_id,
      next_retry_at: nextRetryAt.toISOString(),
    }, 'Payment retry scheduled');

    return {
      success: true,
      retry_id: retry.id,
      next_retry_at: nextRetryAt.toISOString(),
    };
  } catch (error) {
    logger.error({ error, transactionId }, 'Failed to schedule payment retry');
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Retry a failed payment
 * Attempts to charge the payment method again
 */
export async function retryPayment(
  retryId: string,
  manualPaymentMethodId?: string
): Promise<{ success: boolean; transaction_id?: string; error?: string }> {
  const supabase = getSupabaseAdmin();

  try {
    // Get retry record with related data
    const { data: retry, error: retryError } = await supabase
      .from('payment_retries')
      .select(`
        *,
        customers(*),
        invoices(*),
        payment_transactions(*)
      `)
      .eq('id', retryId)
      .single();

    if (retryError || !retry) {
      throw new Error('Retry record not found');
    }

    // Check if max attempts reached
    if (retry.attempt_number > retry.max_attempts) {
      await updateRetryStatus(retryId, 'abandoned', 'Max retry attempts reached');
      return {
        success: false,
        error: 'Maximum retry attempts exceeded',
      };
    }

    // Update status to retrying
    await supabase
      .from('payment_retries')
      .update({
        status: 'retrying',
        last_attempt_at: new Date().toISOString(),
      })
      .eq('id', retryId);

    // Get payment method (manual override or original)
    let paymentMethodId = manualPaymentMethodId;
    if (!paymentMethodId) {
      // Use customer's default payment method
      const { data: defaultPM } = await supabase
        .from('payment_methods')
        .select('id, stripe_payment_method_id, stripe_customer_id')
        .eq('customer_id', retry.customer_id)
        .eq('is_default', true)
        .eq('status', 'active')
        .single();

      if (!defaultPM) {
        await handleRetryFailure(retryId, 'no_payment_method', 'No active payment method found');
        return {
          success: false,
          error: 'No active payment method found',
        };
      }

      paymentMethodId = defaultPM.id;
    }

    const { data: paymentMethod } = await supabase
      .from('payment_methods')
      .select('stripe_payment_method_id, stripe_customer_id')
      .eq('id', paymentMethodId)
      .single();

    if (!paymentMethod?.stripe_payment_method_id) {
      await handleRetryFailure(retryId, 'invalid_payment_method', 'Invalid payment method');
      return {
        success: false,
        error: 'Invalid payment method',
      };
    }

    // Calculate late fees
    const lateFees = calculateLateFees(retry.attempt_number, DEFAULT_RETRY_CONFIG.late_fee_per_attempt);
    const originalAmount = retry.metadata?.original_amount || retry.payment_transactions.amount;
    const totalAmount = originalAmount + lateFees;

    // Attempt payment with Stripe
    const idempotencyKey = `retry_${retryId}_attempt_${retry.attempt_number}_${Date.now()}`;

    try {
      const paymentIntent = await stripe.paymentIntents.create(
        {
          amount: Math.round(totalAmount * 100), // Convert to cents
          currency: retry.metadata?.currency || 'usd',
          customer: paymentMethod.stripe_customer_id,
          payment_method: paymentMethod.stripe_payment_method_id,
          confirm: true,
          off_session: true, // Indicates customer is not present
          metadata: {
            retry_id: retryId,
            attempt_number: retry.attempt_number.toString(),
            customer_id: retry.customer_id,
            invoice_id: retry.invoice_id || '',
            late_fees: lateFees.toString(),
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
          payment_method_id: paymentMethodId,
          stripe_payment_intent_id: paymentIntent.id,
          stripe_charge_id: paymentIntent.charges?.data[0]?.id,
          type: 'one_time',
          amount: totalAmount,
          currency: retry.metadata?.currency || 'usd',
          status: paymentIntent.status === 'succeeded' ? 'succeeded' : 'failed',
          failure_code: paymentIntent.last_payment_error?.code,
          failure_message: paymentIntent.last_payment_error?.message,
          idempotency_key: idempotencyKey,
          initiated_at: new Date().toISOString(),
          processed_at: paymentIntent.status === 'succeeded' ? new Date().toISOString() : undefined,
          metadata: {
            is_retry: true,
            retry_id: retryId,
            attempt_number: retry.attempt_number,
            late_fees: lateFees,
          },
        })
        .select()
        .single();

      if (paymentIntent.status === 'succeeded') {
        // Payment succeeded!
        await handleRetrySuccess(retryId, newTransaction?.id, lateFees);
        return {
          success: true,
          transaction_id: newTransaction?.id,
        };
      } else {
        // Payment failed again
        await handleRetryFailure(
          retryId,
          paymentIntent.last_payment_error?.code || 'payment_failed',
          paymentIntent.last_payment_error?.message
        );
        return {
          success: false,
          error: paymentIntent.last_payment_error?.message || 'Payment failed',
        };
      }
    } catch (stripeError: any) {
      // Stripe API error
      const errorCode = stripeError.decline_code || stripeError.code || 'stripe_error';
      await handleRetryFailure(retryId, errorCode, stripeError.message);
      return {
        success: false,
        error: stripeError.message || 'Stripe error',
      };
    }
  } catch (error) {
    logger.error({ error, retryId }, 'Payment retry failed');
    await updateRetryStatus(retryId, 'failed', error instanceof Error ? error.message : 'Unknown error');
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Retry failed',
    };
  }
}

// =====================================================
// DUNNING NOTIFICATIONS
// =====================================================

/**
 * Send dunning email notification
 * Level 1: Friendly reminder
 * Level 2: Warning
 * Level 3: Final notice
 * Level 4: Service suspended
 */
export async function sendDunningEmail(
  retryId: string,
  level: DunningLevel
): Promise<{ success: boolean; email_id?: string; error?: string }> {
  const supabase = getSupabaseAdmin();

  try {
    const { data: retry, error: retryError } = await supabase
      .from('payment_retries')
      .select(`
        *,
        customers(
          id,
          first_name,
          last_name,
          email,
          phone
        ),
        invoices(
          id,
          invoice_number,
          total,
          due_date
        ),
        payment_transactions(
          amount,
          failure_message,
          failure_code
        )
      `)
      .eq('id', retryId)
      .single();

    if (retryError || !retry) {
      throw new Error('Retry record not found');
    }

    const customer = retry.customers;
    const invoice = retry.invoices;
    const transaction = retry.payment_transactions;

    // Generate email template based on dunning level
    const template = generateDunningEmailTemplate(level, {
      customerName: `${customer.first_name} ${customer.last_name}`,
      amount: transaction.amount,
      failureReason: getHumanReadableFailureReason(transaction.failure_code, transaction.failure_message),
      invoiceNumber: invoice?.invoice_number,
      dueDate: invoice?.due_date,
      attemptNumber: retry.attempt_number,
      nextRetryDate: retry.next_retry_at,
      updatePaymentUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/customer/payment-methods`,
      payManuallyUrl: invoice ? `${process.env.NEXT_PUBLIC_BASE_URL}/customer/invoices/${invoice.id}/pay` : undefined,
      contactEmail: COMPANY_INFO.email,
      contactPhone: COMPANY_INFO.phone,
    });

    // Send email
    const emailResult = await sendEmail({
      to: customer.email,
      subject: template.subject,
      html: template.html,
      text: template.text,
    });

    if (!emailResult.success) {
      throw new Error(emailResult.error || 'Failed to send email');
    }

    // Log dunning email
    const { data: emailLog } = await supabase
      .from('dunning_emails')
      .insert({
        customer_id: retry.customer_id,
        invoice_id: retry.invoice_id,
        payment_retry_id: retryId,
        sequence_step: level,
        email_type: getDunningEmailType(level),
        to_email: customer.email,
        subject: template.subject,
        provider_message_id: emailResult.messageId,
      })
      .select()
      .single();

    // Update retry notification status
    await supabase
      .from('payment_retries')
      .update({
        customer_notified: true,
        last_notification_at: new Date().toISOString(),
        notification_count: retry.notification_count + 1,
      })
      .eq('id', retryId);

    logger.info({
      retry_id: retryId,
      level,
      customer_id: customer.id,
      email: customer.email,
    }, 'Dunning email sent');

    return {
      success: true,
      email_id: emailLog?.id,
    };
  } catch (error) {
    logger.error({ error, retryId, level }, 'Failed to send dunning email');
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Send dunning SMS notification
 * Sends text message reminder about failed payment
 */
export async function sendDunningSMS(
  retryId: string,
  level: DunningLevel
): Promise<{ success: boolean; error?: string }> {
  const supabase = getSupabaseAdmin();

  try {
    const { data: retry, error: retryError } = await supabase
      .from('payment_retries')
      .select(`
        *,
        customers(first_name, last_name, phone),
        payment_transactions(amount)
      `)
      .eq('id', retryId)
      .single();

    if (retryError || !retry) {
      throw new Error('Retry record not found');
    }

    const customer = retry.customers;
    if (!customer.phone) {
      return { success: false, error: 'Customer phone number not available' };
    }

    // Generate SMS message based on level
    const message = generateDunningSMSMessage(level, {
      customerName: customer.first_name,
      amount: retry.payment_transactions.amount,
      attemptNumber: retry.attempt_number,
    });

    // Send SMS
    const smsResult = await sendSMS({
      to: customer.phone,
      body: message,
    });

    if (!smsResult.success) {
      throw new Error(smsResult.error || 'Failed to send SMS');
    }

    logger.info({
      retry_id: retryId,
      level,
      customer_id: customer.id,
      phone: customer.phone,
    }, 'Dunning SMS sent');

    return { success: true };
  } catch (error) {
    logger.error({ error, retryId, level }, 'Failed to send dunning SMS');
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Escalate dunning level
 * Moves to next dunning level and sends appropriate notifications
 */
export async function escalateDunning(
  retryId: string
): Promise<{ success: boolean; new_level: DunningLevel; error?: string }> {
  const supabase = getSupabaseAdmin();

  try {
    const { data: retry } = await supabase
      .from('payment_retries')
      .select('attempt_number, max_attempts')
      .eq('id', retryId)
      .single();

    if (!retry) {
      throw new Error('Retry record not found');
    }

    // Determine dunning level based on attempt number
    const level = Math.min(retry.attempt_number, 4) as DunningLevel;

    // Send notifications
    await sendDunningEmail(retryId, level);

    // Send SMS for levels 2 and 3 (warning and final notice)
    if (level >= 2 && level <= 3) {
      await sendDunningSMS(retryId, level);
    }

    return {
      success: true,
      new_level: level,
    };
  } catch (error) {
    logger.error({ error, retryId }, 'Failed to escalate dunning');
    return {
      success: false,
      new_level: 1,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// =====================================================
// SERVICE SUSPENSION
// =====================================================

/**
 * Suspend service after max retries failed
 * Marks customer account as suspended due to payment failure
 */
export async function suspendService(
  customerId: string,
  retryId: string,
  reason: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = getSupabaseAdmin();

  try {
    // Update any active subscriptions to suspended
    await supabase
      .from('subscriptions')
      .update({
        status: 'past_due',
        updated_at: new Date().toISOString(),
      })
      .eq('customer_id', customerId)
      .eq('status', 'active');

    // Update retry record
    await supabase
      .from('payment_retries')
      .update({
        status: 'abandoned',
        abandoned_reason: reason,
        metadata: {
          ...((await supabase.from('payment_retries').select('metadata').eq('id', retryId).single()).data?.metadata || {}),
          service_suspended: true,
          suspended_at: new Date().toISOString(),
        },
      })
      .eq('id', retryId);

    // Send final suspension notification
    await sendDunningEmail(retryId, 4);

    logger.info({ customer_id: customerId, retry_id: retryId, reason }, 'Service suspended');

    return { success: true };
  } catch (error) {
    logger.error({ error, customerId, retryId }, 'Failed to suspend service');
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// =====================================================
// LATE FEES
// =====================================================

/**
 * Calculate late fees based on attempt number
 * Returns late fee amount to be added to payment
 */
export function calculateLateFees(attemptNumber: number, feePerAttempt: number): number {
  if (attemptNumber <= 1) return 0;
  return (attemptNumber - 1) * feePerAttempt;
}

// =====================================================
// HELPER FUNCTIONS
// =====================================================

/**
 * Handle successful retry
 */
async function handleRetrySuccess(
  retryId: string,
  transactionId?: string,
  lateFees: number = 0
): Promise<void> {
  const supabase = getSupabaseAdmin();

  try {
    await supabase
      .from('payment_retries')
      .update({
        status: 'succeeded',
        succeeded_at: new Date().toISOString(),
        metadata: {
          ...((await supabase.from('payment_retries').select('metadata').eq('id', retryId).single()).data?.metadata || {}),
          recovery_transaction_id: transactionId,
          late_fees_collected: lateFees,
          recovered_at: new Date().toISOString(),
        },
      })
      .eq('id', retryId);

    // Send success notification
    const { data: retry } = await supabase
      .from('payment_retries')
      .select('customer_id, customers(email, first_name, last_name)')
      .eq('id', retryId)
      .single();

    if (retry) {
      await sendEmail({
        to: retry.customers.email,
        subject: 'Payment Successful - Thank You!',
        html: `
          <p>Hi ${retry.customers.first_name},</p>
          <p>Great news! Your payment has been successfully processed.</p>
          <p>Thank you for updating your payment information.</p>
          <p>If you have any questions, please contact us at ${COMPANY_INFO.phone}.</p>
          <p>Best regards,<br>${COMPANY_INFO.name}</p>
        `,
        text: `Hi ${retry.customers.first_name}, your payment has been successfully processed. Thank you!`,
      });
    }

    logger.info({ retry_id: retryId, transaction_id: transactionId }, 'Retry succeeded');
  } catch (error) {
    logger.error({ error, retryId }, 'Failed to handle retry success');
  }
}

/**
 * Handle retry failure
 */
async function handleRetryFailure(
  retryId: string,
  errorCode: string,
  errorMessage?: string
): Promise<void> {
  const supabase = getSupabaseAdmin();

  try {
    const { data: retry } = await supabase
      .from('payment_retries')
      .select('*')
      .eq('id', retryId)
      .single();

    if (!retry) return;

    const nextAttempt = retry.attempt_number + 1;

    if (nextAttempt > retry.max_attempts) {
      // Max attempts reached - suspend service
      await updateRetryStatus(retryId, 'abandoned', 'Maximum retry attempts exceeded');
      await suspendService(retry.customer_id, retryId, 'Max payment retry attempts exceeded');
    } else {
      // Schedule next retry
      const retryIntervals = DEFAULT_RETRY_CONFIG.retry_intervals_hours;
      const nextRetryHours = retryIntervals[nextAttempt - 1] || retryIntervals[retryIntervals.length - 1];
      const nextRetryAt = new Date();
      nextRetryAt.setHours(nextRetryAt.getHours() + nextRetryHours);

      await supabase
        .from('payment_retries')
        .update({
          status: 'pending',
          attempt_number: nextAttempt,
          next_retry_at: nextRetryAt.toISOString(),
          failure_code: errorCode,
          failure_reason: errorMessage,
        })
        .eq('id', retryId);

      // Escalate dunning level
      await escalateDunning(retryId);
    }
  } catch (error) {
    logger.error({ error, retryId }, 'Failed to handle retry failure');
  }
}

/**
 * Update retry status
 */
async function updateRetryStatus(
  retryId: string,
  status: string,
  reason?: string
): Promise<void> {
  const supabase = getSupabaseAdmin();

  await supabase
    .from('payment_retries')
    .update({
      status,
      abandoned_reason: reason,
      updated_at: new Date().toISOString(),
    })
    .eq('id', retryId);
}

/**
 * Generate dunning email template
 */
function generateDunningEmailTemplate(
  level: DunningLevel,
  data: any
): DunningEmailTemplate {
  const templates: Record<DunningLevel, DunningEmailTemplate> = {
    1: {
      subject: 'Payment Failed - Please Update Your Payment Method',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Payment Issue - Action Required</h2>
          <p>Hi ${data.customerName},</p>
          <p>We attempted to process your payment of <strong>$${data.amount.toFixed(2)}</strong>, but it was unsuccessful.</p>
          <p><strong>Reason:</strong> ${data.failureReason}</p>
          ${data.invoiceNumber ? `<p><strong>Invoice:</strong> ${data.invoiceNumber}</p>` : ''}
          <p>We'll automatically retry your payment in 1 day. To avoid any service interruption, please update your payment method:</p>
          <p style="margin: 20px 0;">
            <a href="${data.updatePaymentUrl}" style="background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">Update Payment Method</a>
          </p>
          ${data.payManuallyUrl ? `<p>Or <a href="${data.payManuallyUrl}">pay manually</a> now.</p>` : ''}
          <p>If you have questions, contact us at ${data.contactPhone} or ${data.contactEmail}.</p>
          <p>Thank you,<br>${COMPANY_INFO.name}</p>
        </div>
      `,
      text: `Payment Failed - Please Update Your Payment Method\n\nHi ${data.customerName},\n\nWe attempted to process your payment of $${data.amount.toFixed(2)}, but it was unsuccessful.\n\nReason: ${data.failureReason}\n\nWe'll automatically retry in 1 day. Please update your payment method: ${data.updatePaymentUrl}\n\nContact: ${data.contactPhone} or ${data.contactEmail}`,
    },
    2: {
      subject: 'Warning: Second Payment Attempt Failed',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #ff9800;">⚠️ Payment Warning</h2>
          <p>Hi ${data.customerName},</p>
          <p>This is our second attempt to process your payment of <strong>$${data.amount.toFixed(2)}</strong>, and it has failed again.</p>
          <p><strong>Reason:</strong> ${data.failureReason}</p>
          <p><strong>⚠️ Important:</strong> Your service may be suspended if payment is not received. We'll make one final attempt in 7 days.</p>
          <p style="margin: 20px 0;">
            <a href="${data.updatePaymentUrl}" style="background-color: #ff9800; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">Update Payment Method Now</a>
          </p>
          ${data.payManuallyUrl ? `<p>Or <a href="${data.payManuallyUrl}">pay manually</a> to avoid suspension.</p>` : ''}
          <p><strong>Need help?</strong> Contact us immediately at ${data.contactPhone} or ${data.contactEmail}.</p>
          <p>Thank you,<br>${COMPANY_INFO.name}</p>
        </div>
      `,
      text: `WARNING: Second Payment Attempt Failed\n\nHi ${data.customerName},\n\nOur second attempt to process your payment of $${data.amount.toFixed(2)} has failed.\n\nYour service may be suspended if payment is not received. Please update your payment method immediately: ${data.updatePaymentUrl}\n\nContact: ${data.contactPhone}`,
    },
    3: {
      subject: 'FINAL NOTICE: Service Will Be Suspended in 48 Hours',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 3px solid #dc3545; padding: 20px;">
          <h2 style="color: #dc3545;">🚨 FINAL NOTICE</h2>
          <p>Hi ${data.customerName},</p>
          <p><strong>This is our final attempt to collect payment of $${data.amount.toFixed(2)}.</strong></p>
          <p><strong>⚠️ YOUR SERVICE WILL BE SUSPENDED IN 48 HOURS if payment is not received.</strong></p>
          <p><strong>Reason for failure:</strong> ${data.failureReason}</p>
          <p style="margin: 20px 0;">
            <a href="${data.updatePaymentUrl}" style="background-color: #dc3545; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block; font-weight: bold;">Update Payment Method Immediately</a>
          </p>
          ${data.payManuallyUrl ? `<p><a href="${data.payManuallyUrl}" style="font-weight: bold;">Pay manually now</a> to prevent service suspension.</p>` : ''}
          <p><strong>URGENT:</strong> Contact us immediately at ${data.contactPhone} or ${data.contactEmail} if you need assistance.</p>
          <p>Thank you,<br>${COMPANY_INFO.name}</p>
        </div>
      `,
      text: `FINAL NOTICE: Service Will Be Suspended in 48 Hours\n\nHi ${data.customerName},\n\nThis is our final attempt to collect payment of $${data.amount.toFixed(2)}.\n\nYOUR SERVICE WILL BE SUSPENDED IN 48 HOURS if payment is not received.\n\nUpdate payment method immediately: ${data.updatePaymentUrl}\n\nURGENT: Contact ${data.contactPhone}`,
    },
    4: {
      subject: 'Service Suspended - Immediate Action Required',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 3px solid #dc3545; padding: 20px; background-color: #fff3f3;">
          <h2 style="color: #dc3545;">🚫 SERVICE SUSPENDED</h2>
          <p>Hi ${data.customerName},</p>
          <p><strong>Your service has been suspended due to non-payment.</strong></p>
          <p>Outstanding amount: <strong>$${data.amount.toFixed(2)}</strong></p>
          <p><strong>To restore your service:</strong></p>
          <ol>
            <li>Update your payment method and pay the outstanding balance</li>
            <li>Contact us at ${data.contactPhone} to restore service</li>
          </ol>
          <p style="margin: 20px 0;">
            <a href="${data.updatePaymentUrl}" style="background-color: #dc3545; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block; font-weight: bold;">Pay Now to Restore Service</a>
          </p>
          <p><strong>Need help?</strong> Contact us at ${data.contactPhone} or ${data.contactEmail}.</p>
          <p>Thank you,<br>${COMPANY_INFO.name}</p>
        </div>
      `,
      text: `SERVICE SUSPENDED\n\nHi ${data.customerName},\n\nYour service has been suspended due to non-payment of $${data.amount.toFixed(2)}.\n\nTo restore service:\n1. Pay the outstanding balance: ${data.updatePaymentUrl}\n2. Contact us at ${data.contactPhone}\n\nThank you`,
    },
  };

  return templates[level];
}

/**
 * Generate dunning SMS message
 */
function generateDunningSMSMessage(level: DunningLevel, data: any): string {
  const messages: Record<DunningLevel, string> = {
    1: `Hi ${data.customerName}, your payment of $${data.amount.toFixed(2)} failed. We'll retry in 1 day. Update payment method: ${process.env.NEXT_PUBLIC_BASE_URL}/customer/payment-methods - ${COMPANY_INFO.name}`,
    2: `WARNING: ${data.customerName}, 2nd payment attempt of $${data.amount.toFixed(2)} failed. Service may be suspended. Update payment now: ${process.env.NEXT_PUBLIC_BASE_URL}/customer/payment-methods - ${COMPANY_INFO.name}`,
    3: `FINAL NOTICE: ${data.customerName}, service will be SUSPENDED in 48hrs if $${data.amount.toFixed(2)} is not paid. Update payment immediately: ${process.env.NEXT_PUBLIC_BASE_URL}/customer/payment-methods - ${COMPANY_INFO.name}`,
    4: `SERVICE SUSPENDED: ${data.customerName}, your service is suspended due to non-payment. Pay $${data.amount.toFixed(2)} to restore. Call ${COMPANY_INFO.phone} - ${COMPANY_INFO.name}`,
  };

  return messages[level];
}

/**
 * Get human-readable failure reason
 */
function getHumanReadableFailureReason(code?: string, message?: string): string {
  const reasons: Record<string, string> = {
    card_declined: 'Your card was declined',
    insufficient_funds: 'Insufficient funds',
    expired_card: 'Your card has expired',
    incorrect_cvc: 'Incorrect security code',
    processing_error: 'Processing error occurred',
    card_not_supported: 'Card type not supported',
  };

  return reasons[code || ''] || message || 'Payment processing failed';
}

/**
 * Get dunning email type
 */
function getDunningEmailType(level: DunningLevel): string {
  const types: Record<DunningLevel, string> = {
    1: 'first_retry_notice',
    2: 'second_retry_notice',
    3: 'final_notice',
    4: 'payment_abandoned',
  };

  return types[level];
}

/**
 * Export all functions
 */
export default {
  schedulePaymentRetry,
  retryPayment,
  sendDunningEmail,
  sendDunningSMS,
  escalateDunning,
  suspendService,
  calculateLateFees,
};
