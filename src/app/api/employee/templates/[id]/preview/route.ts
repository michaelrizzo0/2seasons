/**
 * Preview Email Template API
 * Render template with sample data
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { variables } = body;

    const adminSupabase = getSupabaseAdmin();

    // Render template using database function
    const { data, error } = await adminSupabase.rpc('render_email_template', {
      p_template_id: id,
      p_variables: variables || {},
    });

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to render template');
      return NextResponse.json({ error: 'Failed to render template' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      rendered: data,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Preview template API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
