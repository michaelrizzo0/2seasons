import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();

    const { data: addresses, error } = await supabase
      .from('addresses')
      .select('*')
      .eq('customer_id', id)
      .order('is_primary', { ascending: false });

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching addresses');
      return NextResponse.json({ error: 'Failed to fetch addresses' }, { status: 500 });
    }

    return NextResponse.json(addresses || []);
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in addresses API');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
