/**
 * Mark Conversation as Read API
 * Marks all unread messages in a conversation as read
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ conversationId: string }> }
) {
  try {
    const { conversationId } = await params;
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
      .select('role, status')
      .eq('id', user.id)
      .single();

    if (!employee || employee.status !== 'active') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const adminSupabase = getSupabaseAdmin();

    // Call database function to mark as read
    const { data, error } = await adminSupabase.rpc('mark_conversation_read', {
      p_conversation_id: conversationId,
      p_employee_id: user.id,
    });

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to mark conversation as read');
      return NextResponse.json({ error: 'Failed to mark as read' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Conversation marked as read',
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Mark as read API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
