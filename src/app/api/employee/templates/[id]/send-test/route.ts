/**
 * Send Test Email API
 * Send test email to specific address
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
    const { testEmail, variables } = body;

    if (!testEmail) {
      return NextResponse.json({ error: 'Test email address required' }, { status: 400 });
    }

    const adminSupabase = getSupabaseAdmin();

    // Render template
    const { data: rendered, error: renderError } = await adminSupabase.rpc('render_email_template', {
      p_template_id: id,
      p_variables: variables || {},
    });

    if (renderError) {
      logger.error({ data: renderError }, 'Failed to render template');
      return NextResponse.json({ error: 'Failed to render template' }, { status: 500 });
    }

    // Send test email
    const result = await sendEmail({
      to: testEmail,
      subject: `[TEST] ${rendered.subject}`,
      html: rendered.html,
      text: rendered.text,
      from: rendered.from_email ? `${rendered.from_name} <${rendered.from_email}>` : undefined,
      replyTo: rendered.reply_to || undefined,
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error || 'Failed to send test email' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      messageId: result.messageId,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Send test email API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
