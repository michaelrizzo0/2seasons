import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();

    // Get notifications for the employee
    const { data: notifications, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('employee_id', session.employee.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching notifications');
      return NextResponse.json({ notifications: [], unread_count: 0 });
    }

    const unreadCount = (notifications as any)?.filter((n: any) => !n.read).length || 0;

    return NextResponse.json({
      notifications: notifications || [],
      unread_count: unreadCount,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Notifications error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
