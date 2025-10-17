import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { logger } from '@/lib/logger';
import {
  getCustomerThreads,
  sendMessage,
  getUnreadMessageCount,
} from '@/lib/messaging/threads';
import { routeMessage } from '@/lib/communications/hub';

/**
 * GET /api/customer/messages
 * Get all message threads for the authenticated customer
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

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

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '50');
    const status = searchParams.get('status') as 'active' | 'archived' | 'closed' | undefined;

    // Get threads
    const result = await getCustomerThreads(customer.id, {
      limit,
      status,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to fetch threads' },
        { status: 500 }
      );
    }

    // Get unread count
    const unreadResult = await getUnreadMessageCount(customer.id, 'customer');
    const unreadCount = unreadResult.success ? unreadResult.count : 0;

    logger.info(`Retrieved ${result.threads?.length || 0} threads for customer ${customer.id}`);

    return NextResponse.json({
      threads: result.threads || [],
      unread_count: unreadCount,
    });
  } catch (error) {
    logger.error(`Error fetching customer messages: ${error}`);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/customer/messages
 * Send a new message (creates thread if needed)
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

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

    // Parse request body
    const body = await request.json();
    const { service_request_id, content, attachments } = body;

    if (!service_request_id) {
      return NextResponse.json(
        { error: 'service_request_id is required' },
        { status: 400 }
      );
    }

    if (!content || !content.trim()) {
      return NextResponse.json(
        { error: 'Message content is required' },
        { status: 400 }
      );
    }

    // Verify service request belongs to customer
    const { data: serviceRequest, error: serviceError } = await supabase
      .from('service_requests')
      .select('id, customer_id')
      .eq('id', service_request_id)
      .single();

    if (serviceError || !serviceRequest) {
      return NextResponse.json(
        { error: 'Service request not found' },
        { status: 404 }
      );
    }

    if (serviceRequest.customer_id !== customer.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Route message (creates thread if needed and sends notifications)
    const senderName = `${customer.first_name} ${customer.last_name}`;
    const result = await routeMessage(
      service_request_id,
      customer.id,
      'customer',
      senderName,
      content
    );

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to send message' },
        { status: 500 }
      );
    }

    logger.info(`Message sent by customer ${customer.id} in thread ${result.threadId}`);

    return NextResponse.json({
      success: true,
      thread_id: result.threadId,
      message_id: result.messageId,
    });
  } catch (error) {
    logger.error(`Error sending customer message: ${error}`);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
