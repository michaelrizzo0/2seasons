/**
 * Resume Subscription API
 * Allows customers to resume their paused subscriptions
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

    if (subscription.status !== 'paused') {
      return NextResponse.json({ error: 'Only paused subscriptions can be resumed' }, { status: 400 });
    }

    // Resume subscription in database
    const { error } = await adminSupabase.rpc('resume_subscription', {
      p_subscription_id: id,
    });

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to resume subscription');
      return NextResponse.json({ error: error.message || 'Failed to resume subscription' }, { status: 500 });
    }

    // Get updated subscription
    const { data: updatedSubscription } = await adminSupabase
      .from('customer_subscriptions_detail')
      .select('*')
      .eq('id', id)
      .single();

    // Send resume confirmation email
    try {
      await sendEmail({
        to: subscription.customer_email,
        subject: 'Subscription Resumed - 2 Seasons Heating & Cooling',
        html: `
          <h2>Subscription Resumed</h2>
          <p>Hi ${subscription.customer_name},</p>
          <p>Great news! Your ${subscription.plan_name} subscription has been resumed.</p>
          <p>Your benefits are now active again, and billing will resume on your next scheduled billing date.</p>
          <p><strong>Next Billing Date:</strong> ${new Date(updatedSubscription.next_billing_date).toLocaleDateString()}</p>
          <p>We're happy to have you back!</p>
        `,
        text: `Your ${subscription.plan_name} subscription has been resumed.`,
      });
    } catch (emailError) {
      logger.error({ data: emailError }, 'Failed to send resume email');
    }

    return NextResponse.json({
      success: true,
      subscription: updatedSubscription,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Resume subscription API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
