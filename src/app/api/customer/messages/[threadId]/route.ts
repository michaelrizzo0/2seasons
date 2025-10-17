import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { logger } from '@/lib/logger';
import {
  getMessageThread,
  getThreadMessages,
  sendMessage,
  markThreadMessagesRead,
} from '@/lib/messaging/threads';
import { sendMessageNotification } from '@/lib/communications/hub';

/**
 * GET /api/customer/messages/[threadId]
 * Get messages in a specific thread
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> }
) {
  try {
    const supabase = await createClient();
    const { threadId } = await params;

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get customer profile
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (customerError || !customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    // Get thread and verify ownership
    const threadResult = await getMessageThread(threadId);

    if (!threadResult.success || !threadResult.thread) {
      return NextResponse.json(
        { error: 'Thread not found' },
        { status: 404 }
      );
    }

    if (threadResult.thread.customer_id !== customer.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '100');
    const offset = parseInt(searchParams.get('offset') || '0');
    const order = (searchParams.get('order') as 'asc' | 'desc') || 'asc';

    // Get messages
    const messagesResult = await getThreadMessages(threadId, {
      limit,
      offset,
      order,
    });

    if (!messagesResult.success) {
      return NextResponse.json(
        { error: messagesResult.error || 'Failed to fetch messages' },
        { status: 500 }
      );
    }

    // Mark messages as read
    await markThreadMessagesRead(threadId, 'customer');

    logger.info(`Retrieved ${messagesResult.messages?.length || 0} messages for thread ${threadId}`);

    return NextResponse.json({
      thread: threadResult.thread,
      messages: messagesResult.messages || [],
    });
  } catch (error) {
    logger.error(`Error fetching thread messages: ${error}`);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/customer/messages/[threadId]
 * Send a reply in an existing thread
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> }
) {
  try {
    const supabase = await createClient();
    const { threadId } = await params;

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get customer profile
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('id, first_name, last_name')
      .eq('user_id', user.id)
      .single();

    if (customerError || !customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    // Get thread and verify ownership
    const threadResult = await getMessageThread(threadId);

    if (!threadResult.success || !threadResult.thread) {
      return NextResponse.json(
        { error: 'Thread not found' },
        { status: 404 }
      );
    }

    if (threadResult.thread.customer_id !== customer.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Check if thread is closed
    if (threadResult.thread.status === 'closed') {
      return NextResponse.json(
        { error: 'Cannot send messages in a closed thread' },
        { status: 400 }
      );
    }

    // Parse request body
    const body = await request.json();
    const { content, attachments } = body;

    if (!content || !content.trim()) {
      return NextResponse.json(
        { error: 'Message content is required' },
        { status: 400 }
      );
    }

    // Send message
    const messageResult = await sendMessage(
      threadId,
      customer.id,
      'customer',
      content,
      attachments
    );

    if (!messageResult.success || !messageResult.message) {
      return NextResponse.json(
        { error: messageResult.error || 'Failed to send message' },
        { status: 500 }
      );
    }

    // Send notification to employee if assigned
    if (threadResult.thread.employee_id) {
      const senderName = `${customer.first_name} ${customer.last_name}`;
      await sendMessageNotification(
        threadResult.thread.employee_id,
        'employee',
        senderName,
        content,
        threadId
      );
    }

    logger.info(`Message sent by customer ${customer.id} in thread ${threadId}`);

    return NextResponse.json({
      success: true,
      message: messageResult.message,
    });
  } catch (error) {
    logger.error(`Error sending message: ${error}`);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
