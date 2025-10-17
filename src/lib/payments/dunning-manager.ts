/**
 * Payment Dunning Manager
 * Handles failed payment recovery with smart retry sequences
 */

import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { sendEmail } from '@/lib/email/send-email';
import { sendSMS } from '@/lib/twilio';
import { generatePaymentFailedEmail } from '@/lib/email/templates/dunning/payment-failed';
import { generatePaymentRetry1Email } from '@/lib/email/templates/dunning/payment-retry-1';
import { generatePaymentRetry2Email } from '@/lib/email/templates/dunning/payment-final-notice';
import { generatePaymentFinalNoticeEmail } from '@/lib/email/templates/dunning/payment-final-notice';
import { generatePaymentAbandonedEmail } from '@/lib/email/templates/dunning/payment-abandoned';
import { generatePaymentRecoveredEmail } from '@/lib/email/templates/dunning/payment-recovered';
import { COMPANY_INFO } from '@/lib/company-info';
import { logger } from '@/lib/logger';

export interface DunningConfig {
  maxAttempts: number;
  retryIntervals: number[]; // hours between each retry
  sendSMS: boolean;
  sendEmail: boolean;
  suspendAccountAfterFinalAttempt: boolean;
}

export const DEFAULT_DUNNING_CONFIG: DunningConfig = {
  maxAttempts: 4,
  retryIntervals: [24, 72, 168, 336], // 1 day, 3 days, 7 days, 14 days
  sendSMS: true,
  sendEmail: true,
  suspendAccountAfterFinalAttempt: false,
};

export interface FailedPaymentInfo {
  transactionId: string;
  customerId: string;
  invoiceId: string | null;
  invoiceNumber?: string;
  amount: number;
  currency: string;
  failureCode: string | null;
  failureMessage: string | null;
  paymentMethodId: string | null;
}

export interface CustomerInfo {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
}

/**
 * Initialize dunning process for a failed payment
 */
export async function initiateDunningProcess(
  payment: FailedPaymentInfo,
  customer: CustomerInfo,
  config: DunningConfig = DEFAULT_DUNNING_CONFIG
): Promise<string> {
  const supabase = getSupabaseAdmin();

  // Create dunning history record
  const scheduledRetry = new Date();
  scheduledRetry.setHours(scheduledRetry.getHours() + config.retryIntervals[0]);

  const { data: dunningRecord, error } = await supabase
    .from('dunning_history')
    .insert({
      customer_id: customer.id,
      payment_transaction_id: payment.transactionId,
      attempt_number: 1,
      max_attempts: config.maxAttempts,
      status: 'pending',
      scheduled_retry_at: scheduledRetry.toISOString(),
      retry_strategy: 'exponential_backoff',
      retry_interval_hours: config.retryIntervals[0],
      payment_method_id: payment.paymentMethodId,
      original_payment_method_id: payment.paymentMethodId,
      original_amount: payment.amount,
      total_amount: payment.amount,
      failure_code: payment.failureCode,
      failure_message: payment.failureMessage,
      notification_type: config.sendSMS && config.sendEmail ? 'both' : config.sendEmail ? 'email' : 'sms',
    })
    .select()
    .single();

  if (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to create dunning record');
    throw new Error('Failed to initiate dunning process');
  }

  // Send initial payment failed notification
  await sendPaymentFailedNotification(
    payment,
    customer,
    1,
    config.maxAttempts,
    config
  );

  return dunningRecord.id;
}

/**
 * Process dunning retry attempt
 */
export async function processDunningRetry(dunningId: string): Promise<{
  success: boolean;
  recovered: boolean;
  shouldContinue: boolean;
  message: string;
}> {
  const supabase = getSupabaseAdmin();

  // Get dunning record
  const { data: dunning, error: dunningError } = await supabase
    .from('dunning_history')
    .select(`
      *,
      payment_transaction:payment_transactions (
        id,
        invoice_id,
        amount,
        currency,
        failure_code,
        failure_message
      ),
      customer:customers (
        id,
        first_name,
        last_name,
        email,
        phone
      ),
      payment_method:payment_methods (
        id,
        type,
        card_last4,
        card_brand,
        is_verified
      )
    `)
    .eq('id', dunningId)
    .single();

  if (dunningError || !dunning) {
    return {
      success: false,
      recovered: false,
      shouldContinue: false,
      message: 'Dunning record not found',
    };
  }

  // Check if already processed
  if (['retry_successful', 'abandoned', 'recovered'].includes(dunning.status)) {
    return {
      success: true,
      recovered: dunning.status === 'retry_successful' || dunning.status === 'recovered',
      shouldContinue: false,
      message: `Already processed with status: ${dunning.status}`,
    };
  }

  // Check if max attempts reached
  if (dunning.attempt_number >= dunning.max_attempts) {
    await markDunningAbandoned(dunningId, dunning);
    return {
      success: true,
      recovered: false,
      shouldContinue: false,
      message: 'Max retry attempts reached',
    };
  }

  // Update status to in_progress
  await supabase
    .from('dunning_history')
    .update({
      status: 'in_progress',
      attempted_at: new Date().toISOString(),
    })
    .eq('id', dunningId);

  // Attempt to retry payment
  const retryResult = await retryPayment(dunning);

  if (retryResult.success) {
    // Payment successful!
    await markDunningRecovered(dunningId, dunning);
    await sendPaymentRecoveredNotification(dunning);

    return {
      success: true,
      recovered: true,
      shouldContinue: false,
      message: 'Payment recovered successfully',
    };
  }

  // Payment still failed, schedule next retry
  const nextAttempt = dunning.attempt_number + 1;
  const shouldContinue = nextAttempt < dunning.max_attempts;

  if (shouldContinue) {
    const nextRetryInterval = getRetryInterval(nextAttempt);
    const nextRetry = new Date();
    nextRetry.setHours(nextRetry.getHours() + nextRetryInterval);

    await supabase
      .from('dunning_history')
      .update({
        status: 'retry_failed',
        attempt_number: nextAttempt,
        next_retry_at: nextRetry.toISOString(),
        result: retryResult.reason,
        failure_code: retryResult.failureCode,
        failure_message: retryResult.failureMessage,
      })
      .eq('id', dunningId);

    // Send retry notification
    await sendRetryNotification(
      dunning,
      nextAttempt,
      dunning.max_attempts
    );

    return {
      success: true,
      recovered: false,
      shouldContinue: true,
      message: `Retry ${nextAttempt} of ${dunning.max_attempts} scheduled`,
    };
  } else {
    await markDunningAbandoned(dunningId, dunning);
    return {
      success: true,
      recovered: false,
      shouldContinue: false,
      message: 'Max attempts reached, marked as abandoned',
    };
  }
}

/**
 * Retry payment with existing payment method
 */
async function retryPayment(dunning: any): Promise<{
  success: boolean;
  transactionId?: string;
  reason?: string;
  failureCode?: string | null;
  failureMessage?: string | null;
}> {
  // This would integrate with actual payment processor (Stripe)
  // For now, return a placeholder

  // In real implementation:
  // 1. Get payment method from dunning.payment_method_id
  // 2. Create new payment intent with Stripe
  // 3. Attempt charge
  // 4. Return result

  // Placeholder response
  return {
    success: false,
    reason: 'payment_method_error',
    failureCode: 'card_declined',
    failureMessage: 'Payment method declined',
  };
}

/**
 * Mark dunning as abandoned (max attempts reached)
 */
async function markDunningAbandoned(dunningId: string, dunning: any): Promise<void> {
  const supabase = getSupabaseAdmin();

  await supabase
    .from('dunning_history')
    .update({
      status: 'abandoned',
      account_suspended: DEFAULT_DUNNING_CONFIG.suspendAccountAfterFinalAttempt,
      account_suspended_at: DEFAULT_DUNNING_CONFIG.suspendAccountAfterFinalAttempt
        ? new Date().toISOString()
        : null,
      suspension_reason: 'Failed payment recovery after maximum attempts',
    })
    .eq('id', dunningId);

  // Send abandoned notification
  await sendAbandonedNotification(dunning);
}

/**
 * Mark dunning as recovered (payment successful)
 */
async function markDunningRecovered(dunningId: string, dunning: any): Promise<void> {
  const supabase = getSupabaseAdmin();

  const timeToRecovery = Math.floor(
    (new Date().getTime() - new Date(dunning.created_at).getTime()) / (1000 * 60 * 60)
  );

  await supabase
    .from('dunning_history')
    .update({
      status: 'recovered',
      result: 'success',
      time_to_recovery_hours: timeToRecovery,
      recovery_method: 'auto_retry',
    })
    .eq('id', dunningId);
}

/**
 * Get retry interval for attempt number
 */
function getRetryInterval(attemptNumber: number): number {
  const intervals = DEFAULT_DUNNING_CONFIG.retryIntervals;
  return intervals[Math.min(attemptNumber - 1, intervals.length - 1)];
}

/**
 * Send payment failed notification
 */
async function sendPaymentFailedNotification(
  payment: FailedPaymentInfo,
  customer: CustomerInfo,
  attemptNumber: number,
  maxAttempts: number,
  config: DunningConfig
): Promise<void> {
  const customerName = `${customer.firstName} ${customer.lastName}`;
  const updatePaymentUrl = `${process.env.NEXT_PUBLIC_APP_URL}/customer/payment-methods`;

  // Send email
  if (config.sendEmail) {
    const emailHtml = generatePaymentFailedEmail({
      customerName,
      invoiceNumber: payment.invoiceNumber || 'N/A',
      amount: payment.amount,
      currency: payment.currency,
      failureReason: payment.failureMessage || 'Payment method declined',
      updatePaymentUrl,
      attemptNumber,
      maxAttempts,
      nextRetryDate: new Date(Date.now() + config.retryIntervals[0] * 3600000),
    });

    await sendEmail({
      to: customer.email,
      subject: 'Payment Failed - Action Required',
      html: emailHtml,
    });
  }

  // Send SMS
  if (config.sendSMS && customer.phone) {
    const smsMessage = `${COMPANY_INFO.name}: Payment of $${payment.amount.toFixed(2)} failed. Please update your payment method at ${updatePaymentUrl}`;

    await sendSMS({
      to: customer.phone,
      message: smsMessage,
    });
  }
}

/**
 * Send retry notification
 */
async function sendRetryNotification(
  dunning: any,
  attemptNumber: number,
  maxAttempts: number
): Promise<void> {
  const customer = dunning.customer;
  const customerName = `${customer.first_name} ${customer.last_name}`;
  const updatePaymentUrl = `${process.env.NEXT_PUBLIC_APP_URL}/customer/payment-methods`;

  let emailHtml: string;
  let subject: string;

  if (attemptNumber === 2) {
    // First retry (24 hours later)
    emailHtml = generatePaymentRetry1Email({
      customerName,
      invoiceNumber: dunning.payment_transaction?.invoice?.invoice_number || 'N/A',
      amount: dunning.original_amount,
      currency: dunning.payment_transaction?.currency || 'USD',
      updatePaymentUrl,
      attemptNumber,
      maxAttempts,
      nextRetryDate: dunning.next_retry_at ? new Date(dunning.next_retry_at) : null,
    });
    subject = 'Payment Retry Reminder';
  } else if (attemptNumber === 3) {
    // Second retry (72 hours later)
    emailHtml = generatePaymentRetry2Email({
      customerName,
      invoiceNumber: dunning.payment_transaction?.invoice?.invoice_number || 'N/A',
      amount: dunning.original_amount,
      currency: dunning.payment_transaction?.currency || 'USD',
      updatePaymentUrl,
      attemptNumber,
      maxAttempts,
      nextRetryDate: dunning.next_retry_at ? new Date(dunning.next_retry_at) : null,
    });
    subject = 'Urgent: Payment Still Pending';
  } else {
    // Final notice
    emailHtml = generatePaymentFinalNoticeEmail({
      customerName,
      invoiceNumber: dunning.payment_transaction?.invoice?.invoice_number || 'N/A',
      amount: dunning.original_amount,
      currency: dunning.payment_transaction?.currency || 'USD',
      updatePaymentUrl,
      attemptNumber,
      maxAttempts,
      finalAttemptDate: dunning.next_retry_at ? new Date(dunning.next_retry_at) : new Date(),
    });
    subject = 'FINAL NOTICE: Payment Required';
  }

  // Send email
  if (dunning.notification_type === 'email' || dunning.notification_type === 'both') {
    await sendEmail({
      to: customer.email,
      subject,
      html: emailHtml,
    });
  }

  // Send SMS for urgent notifications
  if ((dunning.notification_type === 'sms' || dunning.notification_type === 'both') && customer.phone) {
    const urgencyLabel = attemptNumber >= 3 ? 'URGENT: ' : '';
    const smsMessage = `${urgencyLabel}${COMPANY_INFO.name}: Payment retry ${attemptNumber}/${maxAttempts} for $${dunning.original_amount.toFixed(2)}. Update payment method: ${updatePaymentUrl}`;

    await sendSMS({
      to: customer.phone,
      message: smsMessage,
    });
  }

  // Mark notification as sent
  const supabase = getSupabaseAdmin();
  await supabase
    .from('dunning_history')
    .update({
      notification_sent: true,
      notification_sent_at: new Date().toISOString(),
    })
    .eq('id', dunning.id);
}

/**
 * Send abandoned notification
 */
async function sendAbandonedNotification(dunning: any): Promise<void> {
  const customer = dunning.customer;
  const customerName = `${customer.first_name} ${customer.last_name}`;
  const contactUrl = `${process.env.NEXT_PUBLIC_APP_URL}/customer/support`;

  const emailHtml = generatePaymentAbandonedEmail({
    customerName,
    invoiceNumber: dunning.payment_transaction?.invoice?.invoice_number || 'N/A',
    amount: dunning.original_amount,
    currency: dunning.payment_transaction?.currency || 'USD',
    contactUrl,
    accountSuspended: dunning.account_suspended,
  });

  await sendEmail({
    to: customer.email,
    subject: 'Account Update Required - Payment Failed',
    html: emailHtml,
  });

  // Send SMS notification
  if (customer.phone) {
    const smsMessage = `${COMPANY_INFO.name}: IMPORTANT - Payment attempts failed. Please contact us immediately at ${COMPANY_INFO.phone} to resolve your account.`;

    await sendSMS({
      to: customer.phone,
      message: smsMessage,
    });
  }
}

/**
 * Send payment recovered notification
 */
async function sendPaymentRecoveredNotification(dunning: any): Promise<void> {
  const customer = dunning.customer;
  const customerName = `${customer.first_name} ${customer.last_name}`;
  const accountUrl = `${process.env.NEXT_PUBLIC_APP_URL}/customer/account`;

  const emailHtml = generatePaymentRecoveredEmail({
    customerName,
    invoiceNumber: dunning.payment_transaction?.invoice?.invoice_number || 'N/A',
    amount: dunning.original_amount,
    currency: dunning.payment_transaction?.currency || 'USD',
    paymentDate: new Date(),
    accountUrl,
  });

  await sendEmail({
    to: customer.email,
    subject: 'Payment Successful - Thank You!',
    html: emailHtml,
  });
}

/**
 * Get all pending dunning retries (cron job helper)
 */
export async function getPendingDunningRetries(): Promise<any[]> {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from('dunning_history')
    .select('*')
    .eq('status', 'pending')
    .lte('scheduled_retry_at', new Date().toISOString())
    .order('scheduled_retry_at', { ascending: true });

  if (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to get pending dunning retries');
    return [];
  }

  return data || [];
}

/**
 * Process all pending dunning retries (cron job)
 */
export async function processAllPendingRetries(): Promise<{
  processed: number;
  recovered: number;
  failed: number;
}> {
  const pending = await getPendingDunningRetries();

  let recovered = 0;
  let failed = 0;

  for (const dunning of pending) {
    try {
      const result = await processDunningRetry(dunning.id);
      if (result.recovered) {
        recovered++;
      } else if (!result.shouldContinue) {
        failed++;
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to process dunning retry ${dunning.id}');
      failed++;
    }
  }

  return {
    processed: pending.length,
    recovered,
    failed,
  };
}
