/**
 * Email Templates API
 * List and create email templates
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const status = searchParams.get('status');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: employee } = await supabase
      .from('employees')
      .select('role, active')
      .eq('id', user.id)
      .single();

    if (!employee || !employee.active) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const adminSupabase = getSupabaseAdmin();

    let query = adminSupabase
      .from('email_templates')
      .select('*')
      .order('created_at', { ascending: false });

    if (category) {
      query = query.eq('category', category);
    }

    if (status) {
      query = query.eq('status', status);
    }

    const { data: templates, error } = await query.limit(100);

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to fetch templates');
      return NextResponse.json({ error: 'Failed to fetch templates' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      templates: templates || [],
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Templates API error');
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
      .select('id, active')
      .eq('id', user.id)
      .single();

    if (!employee || !employee.active) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const {
      name,
      description,
      subject,
      category,
      htmlContent,
      jsonContent,
      textContent,
      variables,
      sampleData,
      fromName,
      fromEmail,
      replyTo,
    } = body;

    if (!name || !subject || !category) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const adminSupabase = getSupabaseAdmin();

    const { data: template, error } = await adminSupabase
      .from('email_templates')
      .insert({
        name,
        description,
        subject,
        category,
        html_content: htmlContent,
        json_content: jsonContent,
        text_content: textContent,
        variables: variables || [],
        sample_data: sampleData || {},
        from_name: fromName || '2 Seasons Heating & Cooling',
        from_email: fromEmail || 'noreply@2seasons.com',
        reply_to: replyTo,
        status: 'draft',
        created_by: user.id,
        updated_by: user.id,
      })
      .select()
      .single();

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to create template');
      return NextResponse.json({ error: 'Failed to create template' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      template,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Create template API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
