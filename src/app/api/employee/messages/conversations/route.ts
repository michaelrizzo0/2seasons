/**
 * SMS Conversations API
 * Get list of all SMS conversations
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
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
      .select('role, status')
      .eq('id', user.id)
      .single();

    if (!employee || employee.status !== 'active') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const adminSupabase = getSupabaseAdmin();

    // Get conversations from view
    const { data: conversations, error } = await adminSupabase
      .from('sms_conversation_list')
      .select('*')
      .in('status', ['active', 'closed'])
      .order('last_message_at', { ascending: false, nullsFirst: false })
      .limit(100);

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to fetch conversations');
      return NextResponse.json({ error: 'Failed to fetch conversations' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      conversations: conversations || [],
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Conversations API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
