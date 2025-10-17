/**
 * Approve Refund Request API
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
      .select('id, status, role, first_name, last_name')
      .eq('id', user.id)
      .single();

    if (!employee || employee.status !== 'active') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { notes } = body;

    const adminSupabase = getSupabaseAdmin();

    // Approve the refund
    const { error } = await adminSupabase.rpc('approve_refund_request', {
      p_request_id: id,
      p_approved_by: user.id,
      p_approval_notes: notes || null,
    });

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to approve refund');
      return NextResponse.json({ error: error.message || 'Failed to approve refund' }, { status: 500 });
    }

    // Get updated refund details
    const { data: refund } = await adminSupabase
      .from('refund_requests_detail')
      .select('*')
      .eq('id', id)
      .single();

    // Send notification email if fully approved
    if (refund && refund.status === 'approved') {
      try {
        await sendEmail({
          to: refund.customer_email,
          subject: 'Refund Approved - 2 Seasons Heating & Cooling',
          html: `
            <h2>Your refund has been approved</h2>
            <p>Hi ${refund.customer_name},</p>
            <p>Good news! Your refund request has been approved.</p>
            <p><strong>Refund Amount:</strong> $${Number(refund.refund_amount).toFixed(2)}</p>
            <p><strong>Type:</strong> ${refund.refund_type}</p>
            <p>The refund will be processed to your original payment method within 5-7 business days.</p>
            <p>Thank you for your patience.</p>
          `,
          text: `Your refund of $${Number(refund.refund_amount).toFixed(2)} has been approved and will be processed within 5-7 business days.`,
        });
      } catch (emailError) {
        logger.error({ data: emailError }, 'Failed to send approval email');
      }
    }

    return NextResponse.json({
      success: true,
      refund,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Approve refund API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
