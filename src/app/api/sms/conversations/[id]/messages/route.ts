/**
 * SMS Conversation Messages API Endpoint
 * GET /api/sms/conversations/[id]/messages - Get messages in conversation thread
 * POST /api/sms/conversations/[id]/messages - Send message in conversation
 */

import { NextRequest, NextResponse } from 'next/server';
import { sendSMS } from '@/lib/sms-threading';
import { logger } from '@/lib/logger';
import { createClient } from '@/utils/supabase/server';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();

    // Verify employee authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Verify employee exists and is active
    const { data: employee, error: empError } = await supabase
      .from('employees')
      .select('id, status')
      .eq('id', user.id)
      .single();

    if (empError || !employee || employee.status !== 'active') {
      return NextResponse.json(
        { error: 'Unauthorized - Employee not found or inactive' },
        { status: 401 }
      );
    }

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '100');
    const offset = parseInt(searchParams.get('offset') || '0');

    const { id } = await params;

    // Get messages
    const { data: messages, error: msgError } = await supabase
      .from('sms_messages')
      .select('*')
      .eq('conversation_id', id)
      .order('created_at', { ascending: true })
      .range(offset, offset + limit - 1);

    if (msgError) {
      logger.error({ error: msgError, conversationId: id }, 'Failed to get messages');
      return NextResponse.json(
        { error: 'Failed to retrieve messages' },
        { status: 500 }
      );
    }

    logger.info({
      conversationId: id,
      employeeId: employee.id,
      count: messages?.length || 0
    }, 'Messages retrieved');

    return NextResponse.json({
      messages: messages || [],
      count: messages?.length || 0,
      limit,
      offset,
    });
  } catch (error) {
    const { id } = await params;
    logger.error({ error, conversationId: id }, 'Error in messages get endpoint');
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();

    // Verify employee authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Verify employee exists and is active
    const { data: employee, error: empError } = await supabase
      .from('employees')
      .select('id, status')
      .eq('id', user.id)
      .single();

    if (empError || !employee || employee.status !== 'active') {
      return NextResponse.json(
        { error: 'Unauthorized - Employee not found or inactive' },
        { status: 401 }
      );
    }

    const { id } = await params;

    // Get conversation details
    const { data: conversation, error: convError } = await supabase
      .from('sms_conversations')
      .select('customer_id, customer_phone, company_phone, booking_id, invoice_id')
      .eq('id', id)
      .single();

    if (convError || !conversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      );
    }

    // Parse request body
    const body = await request.json();
    const { message, requiresResponse } = body;

    if (!message) {
      return NextResponse.json(
        { error: 'Missing required field: message' },
        { status: 400 }
      );
    }

    // Send SMS
    const result = await sendSMS({
      to: conversation.customer_phone,
      from: conversation.company_phone,
      body: message,
      customerId: conversation.customer_id,
      employeeId: employee.id,
      bookingId: conversation.booking_id || undefined,
      invoiceId: conversation.invoice_id || undefined,
      messageType: 'general',
      requiresResponse: requiresResponse || false,
      isAutomated: false,
    });

    if (!result.success) {
      logger.error({
        error: result.error,
        conversationId: id,
        employeeId: employee.id
      }, 'Failed to send message');
      return NextResponse.json(
        { error: result.error || 'Failed to send message' },
        { status: 500 }
      );
    }

    logger.info({
      messageId: result.messageId,
      conversationId: id,
      employeeId: employee.id
    }, 'Message sent in conversation');

    return NextResponse.json({
      success: true,
      messageId: result.messageId,
    });
  } catch (error) {
    const { id } = await params;
    logger.error({ error, conversationId: id }, 'Error in messages post endpoint');
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
