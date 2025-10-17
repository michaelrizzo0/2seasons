import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { createRefund } from '@/lib/payments/refunds';
import { sendBookingCancelledNotification } from '@/lib/notifications/booking-notifications';
import { logger } from '@/lib/logger';

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

/**
 * GET /api/customer/bookings/[id]/cancel
 * Get cancellation information including refund calculation
 */
export async function GET(
  req: NextRequest,
  { params }: RouteParams
) {
  try {
    const supabase = getSupabaseAdmin();
    const { id: bookingId } = await params;

    // Get customer ID from session/auth
    const customerId = req.headers.get('x-customer-id');
    if (!customerId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get booking details
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select(`
        id,
        customer_id,
        scheduled_start,
        scheduled_end,
        status,
        service_category,
        description,
        deposit_paid,
        estimated_cost,
        stripe_payment_intent_id,
        customer:customers!customer_id (
          id,
          first_name,
          last_name,
          email,
          phone
        )
      `)
      .eq('id', bookingId)
      .eq('customer_id', customerId)
      .single();

    if (bookingError || !booking) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      );
    }

    // Check if booking can be cancelled
    if (['cancelled', 'completed'].includes(booking.status)) {
      return NextResponse.json(
        { error: `Cannot cancel ${booking.status} booking` },
        { status: 400 }
      );
    }

    // Calculate refund using database function
    const { data: refundCalc, error: refundError } = await supabase
      .rpc('calculate_booking_refund', {
        p_booking_id: bookingId
      });

    if (refundError) {
      logger.error({ data: refundError }, 'Refund calculation error');
      return NextResponse.json(
        { error: 'Failed to calculate refund' },
        { status: 500 }
      );
    }

    const refundInfo = refundCalc[0];

    // Determine policy message
    let policyMessage = '';
    let policyClass = '';

    switch (refundInfo.policy_applied) {
      case 'full_refund':
        policyMessage = 'You will receive a full refund of your deposit.';
        policyClass = 'success';
        break;
      case 'cancellation_fee':
        policyMessage = `A $50 cancellation fee will be deducted from your deposit. You will receive $${refundInfo.refund_amount}.`;
        policyClass = 'warning';
        break;
      case 'no_refund':
        policyMessage = 'No refund available due to late cancellation (less than 2 hours notice).';
        policyClass = 'error';
        break;
    }

    return NextResponse.json({
      success: true,
      booking: {
        id: booking.id,
        scheduledStart: booking.scheduled_start,
        scheduledEnd: booking.scheduled_end,
        serviceCategory: booking.service_category,
        description: booking.description,
        status: booking.status,
        depositPaid: booking.deposit_paid || 0,
        estimatedCost: booking.estimated_cost
      },
      refund: {
        amount: refundInfo.refund_amount,
        fee: refundInfo.cancellation_fee,
        policy: refundInfo.policy_applied,
        hoursUntil: refundInfo.hours_until_booking,
        message: policyMessage,
        messageClass: policyClass,
        depositPaid: booking.deposit_paid || 0,
        hasPayment: !!booking.stripe_payment_intent_id
      },
      policy: {
        fullRefundHours: 24,
        cancellationFeeHours: 2,
        cancellationFeeAmount: 50,
        terms: [
          'Cancellations more than 24 hours in advance receive a full refund',
          'Cancellations between 2-24 hours incur a $50 cancellation fee',
          'Cancellations less than 2 hours before appointment are non-refundable',
          'Refunds are processed within 5-7 business days to your original payment method'
        ]
      }
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Get cancel info error');
    return NextResponse.json(
      { error: 'Failed to get cancellation information' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/customer/bookings/[id]/cancel
 * Cancel a booking and process refund if applicable
 */
export async function POST(
  req: NextRequest,
  { params }: RouteParams
) {
  try {
    const supabase = getSupabaseAdmin();
    const { id: bookingId } = await params;
    const body = await req.json();

    const { reason, acknowledgePolicy } = body;

    // Validate policy acknowledgment
    if (!acknowledgePolicy) {
      return NextResponse.json(
        { error: 'You must acknowledge the cancellation policy' },
        { status: 400 }
      );
    }

    // Get customer ID from session/auth
    const customerId = req.headers.get('x-customer-id');
    if (!customerId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get IP address for audit log
    const ipAddress = req.headers.get('x-forwarded-for') ||
                      req.headers.get('x-real-ip') ||
                      'unknown';

    // Get booking details before cancellation
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select(`
        id,
        customer_id,
        scheduled_start,
        scheduled_end,
        status,
        service_category,
        deposit_paid,
        stripe_payment_intent_id,
        customer:customers!customer_id (
          id,
          first_name,
          last_name,
          email,
          phone
        )
      `)
      .eq('id', bookingId)
      .eq('customer_id', customerId)
      .single();

    if (bookingError || !booking) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      );
    }

    // Check if already cancelled
    if (booking.status === 'cancelled') {
      return NextResponse.json(
        { error: 'Booking is already cancelled' },
        { status: 400 }
      );
    }

    // Process cancellation using database function
    const { data: cancellationResult, error: cancelError } = await supabase
      .rpc('process_booking_cancellation', {
        p_booking_id: bookingId,
        p_customer_id: customerId,
        p_reason: reason || null,
        p_ip_address: ipAddress
      });

    if (cancelError) {
      logger.error({ data: cancelError }, 'Cancellation function error');
      return NextResponse.json(
        { error: 'Failed to process cancellation' },
        { status: 500 }
      );
    }

    const result = cancellationResult[0];

    if (!result.success) {
      return NextResponse.json(
        { error: result.message },
        { status: 400 }
      );
    }

    // Process Stripe refund if applicable and payment exists
    let stripeRefundId = null;
    let refundProcessed = false;

    if (result.refund_amount > 0 && booking.stripe_payment_intent_id) {
      try {
        // Find the payment transaction
        const { data: transaction } = await supabase
          .from('payment_transactions')
          .select('id')
          .eq('stripe_payment_intent_id', booking.stripe_payment_intent_id)
          .eq('status', 'succeeded')
          .single();

        if (transaction) {
          // Create refund through Stripe
          const refundResponse = await createRefund({
            payment_transaction_id: transaction.id,
            customer_id: customerId,
            amount: result.refund_amount,
            reason: 'requested_by_customer',
            reason_details: reason || 'Booking cancelled by customer',
            destination: 'original_payment_method',
            requires_approval: false,
            metadata: {
              booking_id: bookingId,
              cancellation_policy: result.policy_applied
            }
          });

          if (refundResponse.success && refundResponse.stripe_refund) {
            stripeRefundId = refundResponse.stripe_refund.id;
            refundProcessed = true;

            // Update booking with refund information
            await supabase
              .from('bookings')
              .update({
                stripe_refund_id: stripeRefundId,
                refund_processed: true,
                refund_processed_at: new Date().toISOString()
              })
              .eq('id', bookingId);
          }
        }
      } catch (refundError) {
        logger.error({ data: refundError }, 'Stripe refund error');
        // Don't fail the cancellation if refund fails
        // Refund can be processed manually
      }
    } else if (result.refund_amount > 0) {
      // Mark refund as needing manual processing if no Stripe payment
      await supabase
        .from('bookings')
        .update({
          refund_processed: false
        })
        .eq('id', bookingId);
    }

    // Send cancellation notification
    try {
      await sendBookingCancelledNotification({
        bookingId: booking.id,
        customerId: booking.customer.id,
        customerEmail: booking.customer.email,
        customerName: `${booking.customer.first_name} ${booking.customer.last_name}`,
        customerPhone: booking.customer.phone,
        scheduledStart: new Date(booking.scheduled_start),
        scheduledEnd: new Date(booking.scheduled_end),
        serviceCategory: booking.service_category,
        refundAmount: result.refund_amount,
        cancellationFee: result.refund_amount < (booking.deposit_paid || 0)
          ? (booking.deposit_paid || 0) - result.refund_amount
          : 0,
        policyApplied: result.policy_applied,
        reason: reason || null
      });
    } catch (notifError) {
      logger.error({ data: notifError }, 'Failed to send cancellation notification');
      // Don't fail the request if notification fails
    }

    // Generate confirmation number
    const confirmationNumber = `CANC-${bookingId.substring(0, 8).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;

    return NextResponse.json({
      success: true,
      message: result.message,
      confirmationNumber,
      refund: {
        amount: result.refund_amount,
        policy: result.policy_applied,
        processed: refundProcessed,
        stripeRefundId,
        estimatedDays: refundProcessed ? 7 : null
      },
      booking: {
        id: bookingId,
        status: 'cancelled'
      }
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Cancel booking error');
    return NextResponse.json(
      { error: 'Failed to cancel booking' },
      { status: 500 }
    );
  }
}
