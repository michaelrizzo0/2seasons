/**
 * Employee Subscriptions Management API
 * List and manage all customer subscriptions
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: employee } = await supabase
      .from('employees')
      .select('role, status')
      .eq('id', user.id)
      .single();

    if (!employee || employee.status !== 'active') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const adminSupabase = getSupabaseAdmin();

    let query = adminSupabase
      .from('customer_subscriptions_detail')
      .select('*')
      .order('created_at', { ascending: false });

    if (status) {
      query = query.eq('status', status);
    }

    const { data: subscriptions, error } = await query.limit(200);

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to fetch subscriptions');
      return NextResponse.json({ error: 'Failed to fetch subscriptions' }, { status: 500 });
    }

    // Calculate statistics
    const stats = {
      active: subscriptions?.filter(s => s.status === 'active').length || 0,
      pending: subscriptions?.filter(s => s.status === 'pending').length || 0,
      paused: subscriptions?.filter(s => s.status === 'paused').length || 0,
      canceled: subscriptions?.filter(s => s.status === 'canceled').length || 0,
      totalRevenue: subscriptions
        ?.filter(s => s.status === 'active')
        .reduce((sum, s) => sum + Number(s.effective_price || s.price), 0) || 0,
    };

    return NextResponse.json({
      success: true,
      subscriptions: subscriptions || [],
      stats,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Employee subscriptions API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
