/**
 * Dunning Dashboard API
 * Provides dunning records and statistics for employee dashboard
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();

    // Check auth and role
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is employee
    const { data: employee } = await supabase
      .from('employees')
      .select('role, status')
      .eq('id', user.id)
      .single();

    if (!employee || employee.status !== 'active') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const filter = searchParams.get('filter') || 'all';

    const adminSupabase = getSupabaseAdmin();

    // Build query based on filter
    let query = adminSupabase
      .from('dunning_history')
      .select(`
        id,
        customer_id,
        attempt_number,
        max_attempts,
        status,
        original_amount,
        scheduled_retry_at,
        next_retry_at,
        created_at,
        customer:customers (
          first_name,
          last_name,
          email,
          phone
        ),
        payment_transaction:payment_transactions (
          invoice_id,
          failure_message
        )
      `)
      .order('created_at', { ascending: false })
      .limit(100);

    // Apply filters
    if (filter === 'pending') {
      query = query.eq('status', 'pending');
    } else if (filter === 'active') {
      query = query.in('status', ['pending', 'in_progress', 'retry_failed']);
    } else if (filter === 'recovered') {
      query = query.in('status', ['retry_successful', 'recovered']);
    } else if (filter === 'abandoned') {
      query = query.eq('status', 'abandoned');
    }

    const { data: records, error: recordsError } = await query;

    if (recordsError) {
      logger.error({ data: recordsError }, 'Failed to fetch dunning records');
      return NextResponse.json({ error: 'Failed to fetch records' }, { status: 500 });
    }

    // Calculate statistics
    const { data: statsData } = await adminSupabase
      .from('dunning_history')
      .select('status, original_amount');

    const stats = {
      pending: statsData?.filter((r) => r.status === 'pending').length || 0,
      inProgress: statsData?.filter((r) => r.status === 'in_progress').length || 0,
      recovered:
        statsData?.filter((r) => ['retry_successful', 'recovered'].includes(r.status)).length || 0,
      abandoned: statsData?.filter((r) => r.status === 'abandoned').length || 0,
      totalAmount:
        statsData
          ?.filter((r) => ['pending', 'in_progress', 'retry_failed'].includes(r.status))
          .reduce((sum, r) => sum + Number(r.original_amount), 0) || 0,
      recoveryRate:
        statsData && statsData.length > 0
          ? (statsData.filter((r) => ['retry_successful', 'recovered'].includes(r.status)).length /
              statsData.length) *
            100
          : 0,
    };

    return NextResponse.json({
      success: true,
      records: records || [],
      stats,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Dunning dashboard error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
