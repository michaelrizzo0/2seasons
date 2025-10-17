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

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');

    if (!query || query.length < 2) {
      return NextResponse.json([]);
    }

    const supabase = getSupabaseAdmin();

    // Search by name, email, or phone
    const { data: customers, error } = await supabase
      .from('customers')
      .select('id, first_name, last_name, email, phone')
      .or(`first_name.ilike.%${query}%,last_name.ilike.%${query}%,email.ilike.%${query}%,phone.ilike.%${query}%`)
      .is('deleted_at', null)
      .limit(10);

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error searching customers');
      return NextResponse.json({ error: 'Search failed' }, { status: 500 });
    }

    return NextResponse.json(customers || []);
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in customer search');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
