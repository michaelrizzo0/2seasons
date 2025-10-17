/**
 * API Route: Process Refund
 * POST /api/payments/refund - Create refund
 * PUT /api/payments/refund - Approve/Reject refund
 */

import { NextRequest, NextResponse } from 'next/server';
import { createRefund, approveRefund, rejectRefund } from '@/lib/payments/refunds';
import { CreateRefundInput } from '@/lib/payments/types';
import { logger } from '@/lib/logger';

// Create refund
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate required fields
    if (!body.payment_transaction_id || !body.customer_id || !body.reason) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate reason
    const validReasons = ['duplicate', 'fraudulent', 'requested_by_customer', 'service_not_provided', 'other'];
    if (!validReasons.includes(body.reason)) {
      return NextResponse.json(
        { error: 'Invalid refund reason' },
        { status: 400 }
      );
    }

    const input: CreateRefundInput = {
      payment_transaction_id: body.payment_transaction_id,
      customer_id: body.customer_id,
      amount: body.amount, // Optional for partial refund
      reason: body.reason,
      reason_details: body.reason_details,
      destination: body.destination || 'original_payment_method',
      requires_approval: body.requires_approval,
      metadata: body.metadata || {},
    };

    const result = await createRefund(input);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to create refund' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      refund: result.refund,
      stripe_refund: result.stripe_refund,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Create refund API error');
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Approve or reject refund
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.refund_id || !body.action || !body.user_id) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    if (body.action === 'approve') {
      const result = await approveRefund(body.refund_id, body.user_id, body.notes);

      if (!result.success) {
        return NextResponse.json(
          { error: result.error || 'Failed to approve refund' },
          { status: 400 }
        );
      }

      return NextResponse.json({
        success: true,
        refund: result.refund,
      });
    } else if (body.action === 'reject') {
      if (!body.reason) {
        return NextResponse.json(
          { error: 'Rejection reason is required' },
          { status: 400 }
        );
      }

      const result = await rejectRefund(body.refund_id, body.user_id, body.reason);

      if (!result.success) {
        return NextResponse.json(
          { error: result.error || 'Failed to reject refund' },
          { status: 400 }
        );
      }

      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 }
      );
    }
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Refund action API error');
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
