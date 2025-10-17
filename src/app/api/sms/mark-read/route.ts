/**
 * Mark SMS Conversation as Read API Endpoint
 * POST /api/sms/mark-read - Mark all messages in conversation as read
 */

import { NextRequest, NextResponse } from 'next/server';
import { markConversationRead } from '@/lib/sms-threading';
import { logger } from '@/lib/logger';
import { createClient } from '@/utils/supabase/server';

export async function POST(request: NextRequest) {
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
    const { conversationId } = body;

    if (!conversationId) {
      return NextResponse.json(
        { error: 'Missing required field: conversationId' },
        { status: 400 }
      );
    }

    // Mark conversation as read
    const success = await markConversationRead(conversationId, employee.id);

    if (!success) {
      return NextResponse.json(
        { error: 'Failed to mark conversation as read' },
        { status: 500 }
      );
    }

    logger.info({
      conversationId,
      employeeId: employee.id
    }, 'Conversation marked as read');

    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error({ error }, 'Error in mark-read endpoint');
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
