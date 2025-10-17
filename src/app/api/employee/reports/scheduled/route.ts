/**
 * Scheduled Reports API
 * Manage scheduled report configurations
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();
    const { searchParams } = new URL(request.url);
    const enabled = searchParams.get('enabled');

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

    // Only managers and admins can view report configs
    if (!['admin', 'manager', 'ceo'].includes(employee.role)) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    const adminSupabase = getSupabaseAdmin();

    let query = adminSupabase
      .from('report_configs')
      .select('*')
      .order('created_at', { ascending: false });

    if (enabled === 'true') {
      query = query.eq('enabled', true);
    } else if (enabled === 'false') {
      query = query.eq('enabled', false);
    }

    const { data: reports, error } = await query;

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to fetch report configs');
      return NextResponse.json({ error: 'Failed to fetch reports' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      reports: reports || [],
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Scheduled reports API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();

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

    if (!['admin', 'manager', 'ceo'].includes(employee.role)) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    const body = await request.json();
    const {
      name,
      description,
      reportType,
      frequency,
      scheduleTime,
      scheduleDayOfWeek,
      scheduleDayOfMonth,
      format,
      recipients,
      ccRecipients,
      filters,
      columns,
      sortBy,
      sortOrder,
      enabled,
    } = body;

    if (!name || !reportType || !frequency || !format || !recipients?.length) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const adminSupabase = getSupabaseAdmin();

    // Calculate next run time
    const { data: nextRunData } = await adminSupabase.rpc('calculate_next_report_run', {
      p_frequency: frequency,
      p_schedule_time: scheduleTime || '08:00:00',
      p_schedule_day_of_week: scheduleDayOfWeek,
      p_schedule_day_of_month: scheduleDayOfMonth,
    });

    const { data: report, error } = await adminSupabase
      .from('report_configs')
      .insert({
        name,
        description,
        report_type: reportType,
        frequency,
        schedule_time: scheduleTime || '08:00:00',
        schedule_day_of_week: scheduleDayOfWeek,
        schedule_day_of_month: scheduleDayOfMonth,
        format,
        recipients,
        cc_recipients: ccRecipients || [],
        filters: filters || {},
        columns: columns || [],
        sort_by: sortBy,
        sort_order: sortOrder || 'desc',
        enabled: enabled !== false,
        next_run_at: nextRunData,
        created_by: user.id,
      })
      .select()
      .single();

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to create report config');
      return NextResponse.json({ error: 'Failed to create report' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      report,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Create report config error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
