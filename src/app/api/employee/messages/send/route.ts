/**
 * Send SMS Message API
 * Send an SMS message to a customer in a conversation
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { sendSMS } from '@/lib/notifications/sms';
import { logger } from '@/lib/logger';

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();

    // Check auth
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check employee status
    const { data: employee } = await supabase
      .from('employees')
      .select('role, status, first_name, last_name')
      .eq('id', user.id)
      .single();

    if (!employee || employee.status !== 'active') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Parse request body
    const { conversationId, customerId, to, body } = await request.json();

    if (!conversationId || !customerId || !to || !body) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Validate message body
    if (body.trim().length === 0) {
      return NextResponse.json({ error: 'Message body cannot be empty' }, { status: 400 });
    }

    if (body.length > 1600) {
      return NextResponse.json({ error: 'Message too long (max 1600 characters)' }, { status: 400 });
    }

    const adminSupabase = getSupabaseAdmin();

    // Get conversation to verify it exists and get company phone
    const { data: conversation, error: convError } = await adminSupabase
      .from('sms_conversations')
      .select('id, company_phone, customer_id')
      .eq('id', conversationId)
      .single();

    if (convError || !conversation) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }

    // Verify customer ID matches
    if (conversation.customer_id !== customerId) {
      return NextResponse.json({ error: 'Customer ID mismatch' }, { status: 400 });
    }

    // Send SMS via Twilio
    const smsResult = await sendSMS({
      to,
      from: conversation.company_phone,
      body,
    });

    if (!smsResult.success) {
      return NextResponse.json(
        { error: `Failed to send SMS: ${smsResult.error}` },
        { status: 500 }
      );
    }

    // Save message to database
    const { data: message, error: messageError } = await adminSupabase
      .from('sms_messages')
      .insert({
        conversation_id: conversationId,
        twilio_sid: smsResult.messageId,
        from_number: conversation.company_phone,
        to_number: to,
        customer_id: customerId,
        employee_id: user.id,
        body,
        direction: 'outbound',
        status: 'sent',
        sent_at: new Date().toISOString(),
        is_automated: false,
        requires_response: false,
        message_type: 'general',
      })
      .select()
      .single();

    if (messageError) {
      logger.error({ data: messageError }, 'Failed to save message to database');
      // SMS was sent, but failed to log - don't return error
      // The message will still appear in Twilio logs
    }

    return NextResponse.json({
      success: true,
      message: message || {
        id: smsResult.messageId,
        body,
        direction: 'outbound',
        status: 'sent',
        created_at: new Date().toISOString(),
        sent_at: new Date().toISOString(),
        employee_id: user.id,
        is_automated: false,
      },
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Send message API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
