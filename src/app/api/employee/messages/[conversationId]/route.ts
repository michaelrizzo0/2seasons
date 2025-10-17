/**
 * SMS Messages API
 * Get messages for a specific conversation
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function GET(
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

    // Get messages for conversation
    const { data: messages, error } = await adminSupabase
      .from('sms_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to fetch messages');
      return NextResponse.json({ error: 'Failed to fetch messages' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      messages: messages || [],
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Messages API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
