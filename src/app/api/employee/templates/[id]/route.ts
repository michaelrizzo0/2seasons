/**
 * Individual Email Template API
 * Get, update, delete specific template
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function GET(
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

    const adminSupabase = getSupabaseAdmin();

    const { data: template, error } = await adminSupabase
      .from('email_templates')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !template) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      template,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Get template API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(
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
    const {
      name,
      description,
      subject,
      htmlContent,
      jsonContent,
      textContent,
      variables,
      sampleData,
      fromName,
      fromEmail,
      replyTo,
      status,
    } = body;

    const adminSupabase = getSupabaseAdmin();

    const { data: template, error } = await adminSupabase
      .from('email_templates')
      .update({
        name,
        description,
        subject,
        html_content: htmlContent,
        json_content: jsonContent,
        text_content: textContent,
        variables,
        sample_data: sampleData,
        from_name: fromName,
        from_email: fromEmail,
        reply_to: replyTo,
        status,
        updated_by: user.id,
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to update template');
      return NextResponse.json({ error: 'Failed to update template' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      template,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Update template API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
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

    const adminSupabase = getSupabaseAdmin();

    // Check if system template
    const { data: template } = await adminSupabase
      .from('email_templates')
      .select('is_system')
      .eq('id', id)
      .single();

    if (template?.is_system) {
      return NextResponse.json({ error: 'Cannot delete system template' }, { status: 400 });
    }

    const { error } = await adminSupabase
      .from('email_templates')
      .delete()
      .eq('id', id);

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to delete template');
      return NextResponse.json({ error: 'Failed to delete template' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Delete template API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
