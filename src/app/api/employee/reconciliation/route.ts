/**
 * Reconciliation Jobs API
 * View and manage data reconciliation
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();
    const { searchParams } = new URL(request.url);
    const jobType = searchParams.get('jobType');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: employee } = await supabase
      .from('employees')
      .select('status')
      .eq('id', user.id)
      .single();

    if (!employee || employee.status !== 'active') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const adminSupabase = getSupabaseAdmin();

    // Get jobs
    let jobsQuery = adminSupabase
      .from('reconciliation_jobs')
      .select('*')
      .order('created_at', { ascending: false });

    if (jobType) jobsQuery = jobsQuery.eq('job_type', jobType);

    const { data: jobs, error: jobsError } = await jobsQuery;

    if (jobsError) {
      logger.error({ error: jobsError.message || jobsError, stack: jobsError.stack }, 'Failed to fetch reconciliation jobs');
      return NextResponse.json({ error: 'Failed to fetch jobs' }, { status: 500 });
    }

    // Get recent runs
    const { data: runs, error: runsError } = await adminSupabase
      .from('reconciliation_runs')
      .select('*')
      .order('started_at', { ascending: false })
      .limit(20);

    if (runsError) {
      logger.error({ error: runsError.message || runsError, stack: runsError.stack }, 'Failed to fetch reconciliation runs');
    }

    // Get summary
    const { data: summary } = await adminSupabase.rpc('get_reconciliation_summary');

    // Get unresolved discrepancies
    const { data: discrepancies } = await adminSupabase
      .from('discrepancy_records')
      .select('*')
      .in('status', ['detected', 'investigating'])
      .order('severity', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(50);

    return NextResponse.json({
      success: true,
      jobs: jobs || [],
      runs: runs || [],
      discrepancies: discrepancies || [],
      summary: summary?.[0] || {},
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Reconciliation API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
