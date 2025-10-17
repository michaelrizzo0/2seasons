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

    const { data: technicians, error } = await supabase
      .from('technicians')
      .select('*')
      .eq('active', true)
      .is('deleted_at', null)
      .order('first_name');

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching technicians');
      return NextResponse.json({ error: 'Failed to fetch technicians' }, { status: 500 });
    }

    return NextResponse.json(technicians || []);
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in technicians API');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
