/**
 * SMS Conversation Thread API Endpoint
 * GET /api/sms/conversations/[id] - Get single conversation with messages
 * PATCH /api/sms/conversations/[id] - Update conversation (assign, close, etc.)
 */

import { NextRequest, NextResponse } from 'next/server';
import { getConversation, assignConversation, closeConversation } from '@/lib/sms-threading';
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

    const { id } = await params;

    // Get conversation
    const conversation = await getConversation(id);

    if (!conversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      );
    }

    logger.info({
      conversationId: id,
      employeeId: employee.id,
      messageCount: conversation.messages?.length || 0
    }, 'Conversation retrieved');

    return NextResponse.json({ conversation });
  } catch (error) {
    const { id } = await params;
    logger.error({ error, conversationId: id }, 'Error in conversation get endpoint');
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(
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

    // Parse request body
    const body = await request.json();
    const { action, assignedTo } = body;

    if (!action) {
      return NextResponse.json(
        { error: 'Missing required field: action' },
        { status: 400 }
      );
    }

    const { id } = await params;
    let success = false;

    switch (action) {
      case 'assign':
        if (!assignedTo) {
          return NextResponse.json(
            { error: 'Missing required field: assignedTo' },
            { status: 400 }
          );
        }
        success = await assignConversation(id, assignedTo);
        break;

      case 'close':
        success = await closeConversation(id, employee.id);
        break;

      case 'reopen':
        const { error: reopenError } = await supabase
          .from('sms_conversations')
          .update({ status: 'active', closed_at: null })
          .eq('id', id);

        success = !reopenError;
        break;

      default:
        return NextResponse.json(
          { error: 'Invalid action. Must be: assign, close, or reopen' },
          { status: 400 }
        );
    }

    if (!success) {
      return NextResponse.json(
        { error: 'Failed to update conversation' },
        { status: 500 }
      );
    }

    logger.info({
      conversationId: id,
      action,
      employeeId: employee.id
    }, 'Conversation updated');

    return NextResponse.json({ success: true });
  } catch (error) {
    const { id } = await params;
    logger.error({ error, conversationId: id }, 'Error in conversation update endpoint');
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
