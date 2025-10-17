/**
 * Email Template Blocks API
 * List and create reusable email blocks
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();
    const { searchParams } = new URL(request.url);
    const blockType = searchParams.get('type');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const adminSupabase = getSupabaseAdmin();

    let query = adminSupabase
      .from('email_template_blocks')
      .select('*')
      .order('name', { ascending: true });

    if (blockType) {
      query = query.eq('block_type', blockType);
    }

    const { data: blocks, error } = await query;

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to fetch blocks');
      return NextResponse.json({ error: 'Failed to fetch blocks' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      blocks: blocks || [],
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Blocks API error');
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

    const body = await request.json();
    const {
      name,
      description,
      blockType,
      htmlTemplate,
      jsonConfig,
      previewImage,
      category,
    } = body;

    if (!name || !blockType || !htmlTemplate) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const adminSupabase = getSupabaseAdmin();

    const { data: block, error } = await adminSupabase
      .from('email_template_blocks')
      .insert({
        name,
        description,
        block_type: blockType,
        html_template: htmlTemplate,
        json_config: jsonConfig || {},
        preview_image: previewImage,
        category,
        created_by: user.id,
      })
      .select()
      .single();

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to create block');
      return NextResponse.json({ error: 'Failed to create block' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      block,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Create block API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
