/**
 * Process Refund API
 * Actually process the refund via Stripe
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { sendEmail } from '@/lib/email/send';
import { logger } from '@/lib/logger';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: employee } = await supabase
      .from('employees')
      .select('id, status, role')
      .eq('id', user.id)
      .single();

    if (!employee || employee.status !== 'active') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // TODO: Add role check for processing permissions
    // Only certain roles should be able to process refunds

    const adminSupabase = getSupabaseAdmin();

    // Get refund details
    const { data: refund } = await adminSupabase
      .from('refund_requests_detail')
      .select('*')
      .eq('id', id)
      .single();

    if (!refund) {
      return NextResponse.json({ error: 'Refund not found' }, { status: 404 });
    }

    if (refund.status !== 'approved') {
      return NextResponse.json({ error: 'Refund must be approved before processing' }, { status: 400 });
    }

    let stripeRefundId: string | null = null;
    let processingError: string | null = null;

    try {
      // Process Stripe refund
      if (process.env.STRIPE_SECRET_KEY) {
        // Get the payment intent ID from booking or invoice
        let paymentIntentId: string | null = null;

        if (refund.booking_id) {
          const { data: booking } = await adminSupabase
            .from('bookings')
            .select('stripe_payment_intent_id')
            .eq('id', refund.booking_id)
            .single();

          paymentIntentId = booking?.stripe_payment_intent_id;
        }

        if (!paymentIntentId && refund.invoice_id) {
          const { data: invoice } = await adminSupabase
            .from('invoices')
            .select('stripe_payment_intent_id')
            .eq('id', refund.invoice_id)
            .single();

          paymentIntentId = invoice?.stripe_payment_intent_id;
        }

        if (paymentIntentId) {
          // Call Stripe API to create refund
          const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

          const refundResponse = await stripe.refunds.create({
            payment_intent: paymentIntentId,
            amount: Math.round(Number(refund.refund_amount) * 100), // Convert to cents
            reason: 'requested_by_customer',
            metadata: {
              refund_request_id: id,
              employee_id: user.id,
            },
          });

          stripeRefundId = refundResponse.id;
        } else {
          processingError = 'No payment intent ID found for this booking/invoice';
        }
      } else {
        processingError = 'Stripe not configured';
      }
    } catch (stripeError: any) {
      logger.error({ data: stripeError }, 'Stripe refund error');
      processingError = stripeError.message || 'Stripe refund failed';
    }

    // Mark refund as processed
    const { error } = await adminSupabase.rpc('mark_refund_processed', {
      p_request_id: id,
      p_processed_by: user.id,
      p_stripe_refund_id: stripeRefundId,
      p_processing_error: processingError,
    });

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to mark refund processed');
      return NextResponse.json({ error: error.message || 'Failed to mark refund processed' }, { status: 500 });
    }

    // Get updated refund
    const { data: updatedRefund } = await adminSupabase
      .from('refund_requests_detail')
      .select('*')
      .eq('id', id)
      .single();

    // Send notification email
    if (updatedRefund && !processingError) {
      try {
        await sendEmail({
          to: updatedRefund.customer_email,
          subject: 'Refund Processed - 2 Seasons Heating & Cooling',
          html: `
            <h2>Your refund has been processed</h2>
            <p>Hi ${updatedRefund.customer_name},</p>
            <p>Great news! Your refund has been successfully processed.</p>
            <p><strong>Refund Amount:</strong> $${Number(updatedRefund.refund_amount).toFixed(2)}</p>
            <p>The funds should appear in your account within 5-7 business days, depending on your bank.</p>
            ${stripeRefundId ? `<p><strong>Reference ID:</strong> ${stripeRefundId}</p>` : ''}
            <p>Thank you for your patience.</p>
          `,
          text: `Your refund of $${Number(updatedRefund.refund_amount).toFixed(2)} has been processed. Funds will appear in 5-7 business days.`,
        });
      } catch (emailError) {
        logger.error({ data: emailError }, 'Failed to send processed email');
      }
    }

    return NextResponse.json({
      success: true,
      refund: updatedRefund,
      stripeRefundId,
      processingError,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Process refund API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
