/**
 * Pause Subscription API
 * Allows customers to pause their subscriptions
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

    const body = await request.json();
    const { pauseReason } = body;

    const adminSupabase = getSupabaseAdmin();

    // Get subscription details
    const { data: subscription } = await adminSupabase
      .from('customer_subscriptions_detail')
      .select('*')
      .eq('id', id)
      .eq('customer_id', user.id)
      .single();

    if (!subscription) {
      return NextResponse.json({ error: 'Subscription not found' }, { status: 404 });
    }

    if (subscription.status !== 'active') {
      return NextResponse.json({ error: 'Only active subscriptions can be paused' }, { status: 400 });
    }

    // Pause subscription in database
    const { error } = await adminSupabase.rpc('pause_subscription', {
      p_subscription_id: id,
      p_pause_reason: pauseReason,
    });

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to pause subscription');
      return NextResponse.json({ error: error.message || 'Failed to pause subscription' }, { status: 500 });
    }

    // Get updated subscription
    const { data: updatedSubscription } = await adminSupabase
      .from('customer_subscriptions_detail')
      .select('*')
      .eq('id', id)
      .single();

    // Send pause confirmation email
    try {
      await sendEmail({
        to: subscription.customer_email,
        subject: 'Subscription Paused - 2 Seasons Heating & Cooling',
        html: `
          <h2>Subscription Paused</h2>
          <p>Hi ${subscription.customer_name},</p>
          <p>Your ${subscription.plan_name} subscription has been paused.</p>
          <p>You will not be charged while your subscription is paused. You can resume it anytime from your account.</p>
          <p>If you have any questions, please don't hesitate to contact us.</p>
        `,
        text: `Your ${subscription.plan_name} subscription has been paused.`,
      });
    } catch (emailError) {
      logger.error({ data: emailError }, 'Failed to send pause email');
    }

    return NextResponse.json({
      success: true,
      subscription: updatedSubscription,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Pause subscription API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
