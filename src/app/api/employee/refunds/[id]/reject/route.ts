/**
 * Reject Refund Request API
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
      .select('id, status')
      .eq('id', user.id)
      .single();

    if (!employee || employee.status !== 'active') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { reason } = body;

    if (!reason || !reason.trim()) {
      return NextResponse.json({ error: 'Rejection reason is required' }, { status: 400 });
    }

    const adminSupabase = getSupabaseAdmin();

    // Reject the refund
    const { error } = await adminSupabase.rpc('reject_refund_request', {
      p_request_id: id,
      p_rejected_by: user.id,
      p_rejection_reason: reason,
    });

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to reject refund');
      return NextResponse.json({ error: error.message || 'Failed to reject refund' }, { status: 500 });
    }

    // Get updated refund details
    const { data: refund } = await adminSupabase
      .from('refund_requests_detail')
      .select('*')
      .eq('id', id)
      .single();

    // Send notification email
    if (refund) {
      try {
        await sendEmail({
          to: refund.customer_email,
          subject: 'Refund Request Update - 2 Seasons Heating & Cooling',
          html: `
            <h2>Refund Request Status Update</h2>
            <p>Hi ${refund.customer_name},</p>
            <p>We've reviewed your refund request and unfortunately we're unable to approve it at this time.</p>
            <p><strong>Requested Amount:</strong> $${Number(refund.refund_amount).toFixed(2)}</p>
            <p><strong>Reason:</strong> ${reason}</p>
            <p>If you have any questions or would like to discuss this further, please don't hesitate to contact us.</p>
            <p>Thank you for your understanding.</p>
          `,
          text: `Your refund request for $${Number(refund.refund_amount).toFixed(2)} has been declined. Reason: ${reason}`,
        });
      } catch (emailError) {
        logger.error({ data: emailError }, 'Failed to send rejection email');
      }
    }

    return NextResponse.json({
      success: true,
      refund,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Reject refund API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
