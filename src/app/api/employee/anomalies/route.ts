/**
 * Anomaly Detection API
 * View and manage detected anomalies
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
    const severity = searchParams.get('severity');
    const category = searchParams.get('category');
    const unacknowledged = searchParams.get('unacknowledged') === 'true';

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

    let query = adminSupabase
      .from('detected_anomalies')
      .select('*')
      .order('detected_at', { ascending: false })
      .limit(100);

    if (status) query = query.eq('status', status);
    if (severity) query = query.eq('severity', severity);
    if (category) query = query.eq('category', category);
    if (unacknowledged) query = query.eq('acknowledged', false);

    const { data: anomalies, error } = await query;

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to fetch anomalies');
      return NextResponse.json({ error: 'Failed to fetch anomalies' }, { status: 500 });
    }

    // Get summary
    const { data: summary } = await adminSupabase.rpc('get_anomalies_summary');

    return NextResponse.json({
      success: true,
      anomalies: anomalies || [],
      summary: summary || {},
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Anomalies API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
