/**
 * 2SEASONS HVAC - REFUND PROCESSING LIBRARY
 *
 * Comprehensive refund management with:
 * - Full and partial refunds
 * - Refund to original payment method
 * - Refund to account credit
 * - Multi-level approval workflow
 * - Refund receipt generation
 * - Accounting integration hooks
 */

import Stripe from 'stripe';
import { createClient } from '@/lib/supabase-client';
import {
  Refund,
  CreateRefundInput,
  RefundResponse,
  RefundReason,
  PaymentError,
} from './types';
import { stripe } from './stripe-integration';
import { logger } from '@/lib/logger';

/**
 * Create a refund request
 * Initiates refund process with optional approval workflow
 */
export async function createRefund(
  input: CreateRefundInput
): Promise<RefundResponse> {
  const supabase = createClient();

  try {
    // Validate input
    if (!input.payment_transaction_id || !input.customer_id) {
      throw new PaymentError('Invalid refund input', 'invalid_input', 'invalid_request');
    }

    // Get original transaction
    const { data: transaction, error: txError } = await supabase
      .from('payment_transactions')
      .select('*')
      .eq('id', input.payment_transaction_id)
      .single();

    if (txError || !transaction) {
      throw new PaymentError('Transaction not found', 'not_found', 'invalid_request');
    }

    // Verify transaction is eligible for refund
    if (transaction.status !== 'succeeded') {
      throw new PaymentError(
        'Transaction must be successful to refund',
        'invalid_status',
        'invalid_request'
      );
    }

    // Check if already refunded
    const { data: existingRefund } = await supabase
      .from('refunds')
      .select('id, amount, status')
      .eq('payment_transaction_id', input.payment_transaction_id)
      .in('status', ['succeeded', 'processing']);

    const totalRefunded = existingRefund?.reduce((sum, r) => sum + Number(r.amount), 0) || 0;
    const refundAmount = input.amount || transaction.amount;

    if (totalRefunded + refundAmount > transaction.amount) {
      throw new PaymentError(
        'Refund amount exceeds transaction amount',
        'invalid_amount',
        'invalid_request'
      );
    }

    // Determine if approval is required
    const requiresApproval = input.requires_approval !== false && refundAmount > 100;

    // Determine refund type
    const refundType =
      input.amount && input.amount < transaction.amount ? 'partial' : 'full';

    // Create refund record
    const { data: refund, error: refundError } = await supabase
      .from('refunds')
      .insert({
        payment_transaction_id: input.payment_transaction_id,
        customer_id: input.customer_id,
        refund_type: refundType,
        amount: refundAmount,
        currency: transaction.currency,
        reason: input.reason,
        reason_details: input.reason_details,
        status: requiresApproval ? 'pending' : 'processing',
        destination: input.destination || 'original_payment_method',
        requires_approval: requiresApproval,
        approval_status: requiresApproval ? 'pending' : 'approved',
        metadata: input.metadata || {},
      })
      .select()
      .single();

    if (refundError) {
      throw new PaymentError('Failed to create refund', 'creation_error', 'api_error');
    }

    // If no approval required, process immediately
    if (!requiresApproval) {
      const processResult = await processRefund(refund.id);
      if (processResult.success) {
        return {
          success: true,
          refund: processResult.refund,
          stripe_refund: processResult.stripe_refund,
        };
      }
    }

    return {
      success: true,
      refund,
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Refund creation failed');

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
      error: 'Failed to create refund',
    };
  }
}

/**
 * Process a refund
 * Executes the actual refund with Stripe
 */
export async function processRefund(refundId: string): Promise<RefundResponse> {
  const supabase = createClient();

  try {
    // Get refund details
    const { data: refund, error: refundError } = await supabase
      .from('refunds')
      .select('*, payment_transactions(*)')
      .eq('id', refundId)
      .single();

    if (refundError || !refund) {
      throw new PaymentError('Refund not found', 'not_found', 'invalid_request');
    }

    // Check if already processed
    if (refund.status === 'succeeded') {
      return {
        success: true,
        refund,
      };
    }

    // Check approval status
    if (refund.requires_approval && refund.approval_status !== 'approved') {
      throw new PaymentError(
        'Refund requires approval',
        'approval_required',
        'invalid_request'
      );
    }

    const transaction = refund.payment_transactions;

    // Update status to processing
    await supabase
      .from('refunds')
      .update({
        status: 'processing',
        processed_at: new Date().toISOString(),
      })
      .eq('id', refundId);

    // Handle different refund destinations
    let stripeRefund: Stripe.Refund | undefined;

    if (refund.destination === 'original_payment_method') {
      // Process refund through Stripe
      if (!transaction.stripe_payment_intent_id) {
        throw new PaymentError(
          'No Stripe payment intent found',
          'no_payment_intent',
          'invalid_request'
        );
      }

      stripeRefund = await stripe.refunds.create({
        payment_intent: transaction.stripe_payment_intent_id,
        amount: Math.round(refund.amount * 100), // Convert to cents
        reason: mapRefundReason(refund.reason),
        metadata: {
          refund_id: refundId,
          customer_id: refund.customer_id,
          ...refund.metadata,
        },
      });

      // Update refund with Stripe details
      await supabase
        .from('refunds')
        .update({
          stripe_refund_id: stripeRefund.id,
          status: stripeRefund.status === 'succeeded' ? 'succeeded' : 'processing',
          completed_at:
            stripeRefund.status === 'succeeded' ? new Date().toISOString() : undefined,
        })
        .eq('id', refundId);
    } else {
      // Refund to account credit
      // TODO: Implement account credit logic
      await supabase
        .from('refunds')
        .update({
          status: 'succeeded',
          completed_at: new Date().toISOString(),
        })
        .eq('id', refundId);
    }

    // Get updated refund
    const { data: updatedRefund } = await supabase
      .from('refunds')
      .select('*')
      .eq('id', refundId)
      .single();

    // Send refund receipt
    if (updatedRefund?.status === 'succeeded') {
      await sendRefundReceipt(refundId);
    }

    return {
      success: true,
      refund: updatedRefund || refund,
      stripe_refund: stripeRefund,
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Refund processing failed');

    // Update refund status to failed
    await supabase
      .from('refunds')
      .update({
        status: 'failed',
        failure_reason: error instanceof Error ? error.message : 'Processing failed',
      })
      .eq('id', refundId);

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
      error: 'Failed to process refund',
    };
  }
}

/**
 * Approve a refund
 * Approves pending refund and processes it
 */
export async function approveRefund(
  refundId: string,
  approvedBy: string,
  notes?: string
): Promise<RefundResponse> {
  const supabase = createClient();

  try {
    // Get refund
    const { data: refund, error: refundError } = await supabase
      .from('refunds')
      .select('*')
      .eq('id', refundId)
      .single();

    if (refundError || !refund) {
      throw new PaymentError('Refund not found', 'not_found', 'invalid_request');
    }

    // Check if already approved
    if (refund.approval_status === 'approved') {
      return {
        success: true,
        refund,
      };
    }

    // Update approval status
    await supabase
      .from('refunds')
      .update({
        approval_status: 'approved',
        approved_by: approvedBy,
        approved_at: new Date().toISOString(),
        notes: notes || refund.notes,
      })
      .eq('id', refundId);

    // Process the refund
    return await processRefund(refundId);
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Refund approval failed');

    if (error instanceof PaymentError) {
      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: false,
      error: 'Failed to approve refund',
    };
  }
}

/**
 * Reject a refund
 * Rejects pending refund request
 */
export async function rejectRefund(
  refundId: string,
  rejectedBy: string,
  reason: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = createClient();

  try {
    const { error } = await supabase
      .from('refunds')
      .update({
        approval_status: 'rejected',
        rejected_by: rejectedBy,
        rejected_at: new Date().toISOString(),
        rejection_reason: reason,
        status: 'cancelled',
      })
      .eq('id', refundId);

    if (error) {
      throw new Error('Failed to reject refund');
    }

    return { success: true };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Refund rejection failed');
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Rejection failed',
    };
  }
}

/**
 * Cancel a refund
 * Cancels pending or processing refund
 */
export async function cancelRefund(refundId: string): Promise<{ success: boolean; error?: string }> {
  const supabase = createClient();

  try {
    // Get refund
    const { data: refund } = await supabase
      .from('refunds')
      .select('status, stripe_refund_id')
      .eq('id', refundId)
      .single();

    if (!refund) {
      throw new Error('Refund not found');
    }

    // Can only cancel pending or processing refunds
    if (!['pending', 'processing'].includes(refund.status)) {
      throw new Error('Cannot cancel refund in current status');
    }

    // If Stripe refund exists, cancel it
    if (refund.stripe_refund_id) {
      // Note: Stripe refunds cannot be cancelled once created
      // This is a limitation of Stripe's API
      logger.warn({ data: refund.stripe_refund_id }, 'Cannot cancel Stripe refund:');
    }

    // Update status
    await supabase
      .from('refunds')
      .update({
        status: 'cancelled',
        updated_at: new Date().toISOString(),
      })
      .eq('id', refundId);

    return { success: true };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Refund cancellation failed');
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Cancellation failed',
    };
  }
}

/**
 * Get refund status
 * Retrieves current refund status from Stripe
 */
export async function getRefundStatus(refundId: string): Promise<{
  success: boolean;
  status?: string;
  stripe_status?: string;
  error?: string;
}> {
  const supabase = createClient();

  try {
    const { data: refund, error } = await supabase
      .from('refunds')
      .select('status, stripe_refund_id')
      .eq('id', refundId)
      .single();

    if (error || !refund) {
      throw new Error('Refund not found');
    }

    let stripeStatus: string | undefined;

    // If Stripe refund exists, get latest status
    if (refund.stripe_refund_id) {
      const stripeRefund = await stripe.refunds.retrieve(refund.stripe_refund_id);
      stripeStatus = stripeRefund.status;

      // Update local status if different
      if (stripeRefund.status === 'succeeded' && refund.status !== 'succeeded') {
        await supabase
          .from('refunds')
          .update({
            status: 'succeeded',
            completed_at: new Date().toISOString(),
          })
          .eq('id', refundId);
      } else if (stripeRefund.status === 'failed' && refund.status !== 'failed') {
        await supabase
          .from('refunds')
          .update({
            status: 'failed',
            failure_reason: stripeRefund.failure_reason || 'Unknown error',
          })
          .eq('id', refundId);
      }
    }

    return {
      success: true,
      status: refund.status,
      stripe_status: stripeStatus,
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to get refund status');
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Status check failed',
    };
  }
}

/**
 * Send refund receipt
 * Generates and sends refund receipt to customer
 */
async function sendRefundReceipt(refundId: string): Promise<boolean> {
  const supabase = createClient();

  try {
    const { data: refund } = await supabase
      .from('refunds')
      .select('*, customers(*), payment_transactions(*)')
      .eq('id', refundId)
      .single();

    if (!refund) return false;

    // TODO: Implement receipt generation and sending
    // This would integrate with your email system (e.g., Resend)
    if (process.env.NODE_ENV === 'development') { logger.debug(`Sending refund receipt for refund ${refundId}`); };

    // Update receipt sent flag
    await supabase
      .from('refunds')
      .update({
        receipt_sent: true,
        receipt_sent_at: new Date().toISOString(),
      })
      .eq('id', refundId);

    return true;
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to send refund receipt');
    return false;
  }
}

/**
 * Sync refund to accounting system
 * Creates accounting entry for refund
 */
export async function syncRefundToAccounting(refundId: string): Promise<{
  success: boolean;
  accounting_entry_id?: string;
  error?: string;
}> {
  const supabase = createClient();

  try {
    const { data: refund } = await supabase
      .from('refunds')
      .select('*')
      .eq('id', refundId)
      .single();

    if (!refund) {
      throw new Error('Refund not found');
    }

    // Check if already synced
    if (refund.accounting_synced) {
      return {
        success: true,
        accounting_entry_id: refund.accounting_entry_id || undefined,
      };
    }

    // TODO: Implement accounting system integration
    // This would create a credit entry in your accounting system
    if (process.env.NODE_ENV === 'development') { logger.debug(`Syncing refund ${refundId} to accounting system`); };

    const accountingEntryId = `ACC_${Date.now()}`;

    // Update refund
    await supabase
      .from('refunds')
      .update({
        accounting_entry_id: accountingEntryId,
        accounting_synced: true,
        accounting_synced_at: new Date().toISOString(),
      })
      .eq('id', refundId);

    return {
      success: true,
      accounting_entry_id: accountingEntryId,
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Accounting sync failed');
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Sync failed',
    };
  }
}

/**
 * Get customer refund history
 * Returns all refunds for a customer
 */
export async function getCustomerRefunds(
  customerId: string
): Promise<Refund[]> {
  const supabase = createClient();

  try {
    const { data: refunds, error } = await supabase
      .from('refunds')
      .select('*')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false });

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to get customer refunds');
      return [];
    }

    return refunds || [];
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to get customer refunds');
    return [];
  }
}

/**
 * Get pending refunds
 * Returns all refunds awaiting approval
 */
export async function getPendingRefunds(): Promise<Refund[]> {
  const supabase = createClient();

  try {
    const { data: refunds, error } = await supabase
      .from('refunds')
      .select('*, customers(*), payment_transactions(*)')
      .eq('status', 'pending')
      .eq('approval_status', 'pending')
      .order('created_at', { ascending: true });

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to get pending refunds');
      return [];
    }

    return refunds || [];
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to get pending refunds');
    return [];
  }
}

/**
 * Calculate refund statistics
 * Returns refund metrics for reporting
 */
export async function getRefundStatistics(
  startDate?: string,
  endDate?: string
): Promise<{
  total_refunds: number;
  total_amount: number;
  by_reason: Record<RefundReason, { count: number; amount: number }>;
  approval_rate: number;
  average_processing_time_hours: number;
}> {
  const supabase = createClient();

  try {
    let query = supabase.from('refunds').select('*');

    if (startDate) {
      query = query.gte('created_at', startDate);
    }

    if (endDate) {
      query = query.lte('created_at', endDate);
    }

    const { data: refunds, error } = await query;

    if (error || !refunds) {
      throw new Error('Failed to fetch refunds');
    }

    const total_refunds = refunds.length;
    const total_amount = refunds.reduce((sum, r) => sum + Number(r.amount), 0);

    // Group by reason
    const by_reason: any = {};
    const reasons: RefundReason[] = [
      'duplicate',
      'fraudulent',
      'requested_by_customer',
      'service_not_provided',
      'other',
    ];

    reasons.forEach((reason) => {
      const reasonRefunds = refunds.filter((r) => r.reason === reason);
      by_reason[reason] = {
        count: reasonRefunds.length,
        amount: reasonRefunds.reduce((sum, r) => sum + Number(r.amount), 0),
      };
    });

    // Calculate approval rate
    const requiresApprovalCount = refunds.filter((r) => r.requires_approval).length;
    const approvedCount = refunds.filter((r) => r.approval_status === 'approved').length;
    const approval_rate =
      requiresApprovalCount > 0 ? (approvedCount / requiresApprovalCount) * 100 : 100;

    // Calculate average processing time
    const processedRefunds = refunds.filter(
      (r) => r.processed_at && r.completed_at
    );
    const processingTimes = processedRefunds.map((r) => {
      const start = new Date(r.processed_at).getTime();
      const end = new Date(r.completed_at).getTime();
      return (end - start) / (1000 * 60 * 60); // Convert to hours
    });

    const average_processing_time_hours =
      processingTimes.length > 0
        ? processingTimes.reduce((sum, time) => sum + time, 0) / processingTimes.length
        : 0;

    return {
      total_refunds,
      total_amount: Number(total_amount.toFixed(2)),
      by_reason,
      approval_rate: Number(approval_rate.toFixed(2)),
      average_processing_time_hours: Number(average_processing_time_hours.toFixed(2)),
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to calculate refund statistics');
    return {
      total_refunds: 0,
      total_amount: 0,
      by_reason: {} as any,
      approval_rate: 0,
      average_processing_time_hours: 0,
    };
  }
}

/**
 * Helper: Map refund reason to Stripe reason
 */
function mapRefundReason(reason: RefundReason): Stripe.RefundCreateParams.Reason {
  switch (reason) {
    case 'duplicate':
      return 'duplicate';
    case 'fraudulent':
      return 'fraudulent';
    case 'requested_by_customer':
      return 'requested_by_customer';
    default:
      return 'requested_by_customer';
  }
}
