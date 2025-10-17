import { NextRequest, NextResponse } from 'next/server';
import { getSession, logAudit, requirePermission } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { Resend } from 'resend';
import { logger } from '@/lib/logger';

const resend = new Resend(process.env.RESEND_API_KEY);
const MAX_ITEMS = parseInt(process.env.BULK_OPERATION_MAX_ITEMS || '1000');

interface BulkEmailRequest {
  recipientIds: string[];
  entityType: 'customers' | 'bookings' | 'invoices';
  subject: string;
  body: string;
  templateId?: string;
  variables?: Record<string, any>;
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    requirePermission(session.permissions, 'client_database_access', 'write');

    const body: BulkEmailRequest = await request.json();

    // Validation
    if (!body.recipientIds || body.recipientIds.length === 0) {
      return NextResponse.json({ error: 'No recipients specified' }, { status: 400 });
    }

    if (body.recipientIds.length > MAX_ITEMS) {
      return NextResponse.json(
        { error: `Maximum ${MAX_ITEMS} recipients allowed per bulk operation` },
        { status: 400 }
      );
    }

    if (!body.subject || !body.body) {
      return NextResponse.json({ error: 'Subject and body are required' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    // Create the bulk operation
    const { data: bulkOperation, error: bulkOpError } = await supabase
      .from('bulk_operations')
      .insert({
        type: 'email',
        status: 'pending',
        employee_id: session.employee.id,
        employee_name: `${session.employee.first_name} ${session.employee.last_name}`,
        operation_config: {
          subject: body.subject,
          body: body.body,
          template_id: body.templateId,
          variables: body.variables || {}
        },
        target_entity_type: body.entityType,
        target_ids: body.recipientIds
      })
      .select()
      .single();

    if (bulkOpError || !bulkOperation) {
      logger.error({ data: bulkOpError }, 'Error creating bulk operation');
      return NextResponse.json({ error: 'Failed to create bulk operation' }, { status: 500 });
    }

    // Create items for each recipient
    const items = body.recipientIds.map((id, index) => ({
      bulk_operation_id: bulkOperation.id,
      target_id: id,
      target_entity_type: body.entityType,
      processing_order: index + 1
    }));

    const { error: itemsError } = await supabase
      .from('bulk_operation_items')
      .insert(items);

    if (itemsError) {
      logger.error({ data: itemsError }, 'Error creating bulk operation items');
      // Clean up the bulk operation if items failed
      await supabase.from('bulk_operations').delete().eq('id', bulkOperation.id);
      return NextResponse.json({ error: 'Failed to create bulk operation items' }, { status: 500 });
    }

    // Start processing asynchronously (don't await)
    processBulkEmail(bulkOperation.id, body).catch(err => {
      logger.error({ error: err.message || err, stack: err.stack }, 'Error processing bulk email');
    });

    // Log the action
    await logAudit({
      employeeId: session.employee.id,
      employeeName: `${session.employee.first_name} ${session.employee.last_name}`,
      employeePosition: session.employee.position,
      action: 'create',
      tableName: 'bulk_operations',
      recordId: bulkOperation.id,
      newValues: bulkOperation,
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || undefined,
      userAgent: request.headers.get('user-agent') || undefined
    });

    return NextResponse.json({
      operationId: bulkOperation.id,
      status: 'pending',
      totalItems: body.recipientIds.length,
      message: 'Bulk email operation started'
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in bulk email API');

    if (error.message === 'Insufficient permissions') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// Background processing function
async function processBulkEmail(operationId: string, config: BulkEmailRequest) {
  const supabase = getSupabaseAdmin();

  try {
    // Start the operation
    await supabase.rpc('start_bulk_operation', { p_operation_id: operationId });

    // Get all pending items
    const { data: items, error: itemsError } = await supabase
      .from('bulk_operation_items')
      .select('*')
      .eq('bulk_operation_id', operationId)
      .eq('status', 'pending')
      .order('processing_order');

    if (itemsError || !items) {
      throw new Error('Failed to fetch bulk operation items');
    }

    // Get recipient data based on entity type
    let recipientsData: any[] = [];
    if (config.entityType === 'customers') {
      const { data } = await supabase
        .from('customers')
        .select('id, first_name, last_name, email')
        .in('id', config.recipientIds)
        .not('email', 'is', null);
      recipientsData = data || [];
    } else if (config.entityType === 'bookings') {
      const { data } = await supabase
        .from('bookings')
        .select(`
          id,
          customers!inner(id, first_name, last_name, email)
        `)
        .in('id', config.recipientIds);
      recipientsData = (data || []).map((b: any) => ({
        id: b.id,
        first_name: b.customers.first_name,
        last_name: b.customers.last_name,
        email: b.customers.email
      }));
    } else if (config.entityType === 'invoices') {
      const { data } = await supabase
        .from('invoices')
        .select(`
          id,
          customers!inner(id, first_name, last_name, email)
        `)
        .in('id', config.recipientIds);
      recipientsData = (data || []).map((inv: any) => ({
        id: inv.id,
        first_name: inv.customers.first_name,
        last_name: inv.customers.last_name,
        email: inv.customers.email
      }));
    }

    // Process each item
    for (const item of items) {
      const recipient = recipientsData.find(r => r.id === item.target_id);

      if (!recipient || !recipient.email) {
        // Skip if no email
        await supabase
          .from('bulk_operation_items')
          .update({
            status: 'skipped',
            completed_at: new Date().toISOString(),
            error_message: 'No email address available'
          })
          .eq('id', item.id);

        await supabase.from('bulk_operation_results').insert({
          bulk_operation_id: operationId,
          bulk_operation_item_id: item.id,
          success: false,
          action_taken: 'email_skipped',
          error_message: 'No email address available'
        });

        continue;
      }

      try {
        // Update item to processing
        await supabase
          .from('bulk_operation_items')
          .update({
            status: 'processing',
            started_at: new Date().toISOString()
          })
          .eq('id', item.id);

        // Replace variables in subject and body
        let subject = config.subject;
        let body = config.body;
        const variables = {
          first_name: recipient.first_name,
          last_name: recipient.last_name,
          email: recipient.email,
          ...(config.variables || {})
        };

        for (const [key, value] of Object.entries(variables)) {
          const regex = new RegExp(`{{${key}}}`, 'g');
          subject = subject.replace(regex, String(value));
          body = body.replace(regex, String(value));
        }

        const startTime = Date.now();

        // Send email via Resend
        const { data: emailData, error: emailError } = await resend.emails.send({
          from: `${process.env.RESEND_FROM_NAME} <${process.env.RESEND_FROM_EMAIL}>`,
          to: recipient.email,
          subject,
          html: body
        });

        const processingTime = Date.now() - startTime;

        if (emailError) {
          throw new Error(emailError.message);
        }

        // Mark as success
        await supabase
          .from('bulk_operation_items')
          .update({
            status: 'success',
            completed_at: new Date().toISOString(),
            processing_time_ms: processingTime,
            success: true,
            result_data: { email_id: emailData?.id }
          })
          .eq('id', item.id);

        await supabase.from('bulk_operation_results').insert({
          bulk_operation_id: operationId,
          bulk_operation_item_id: item.id,
          success: true,
          action_taken: 'email_sent',
          result_data: { email_id: emailData?.id, recipient: recipient.email },
          processing_time_ms: processingTime
        });

        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error: any) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Error sending email to ${recipient.email}');

        // Mark as failed
        await supabase
          .from('bulk_operation_items')
          .update({
            status: 'failed',
            completed_at: new Date().toISOString(),
            success: false,
            error_message: error.message
          })
          .eq('id', item.id);

        await supabase.from('bulk_operation_results').insert({
          bulk_operation_id: operationId,
          bulk_operation_item_id: item.id,
          success: false,
          action_taken: 'email_failed',
          error_message: error.message,
          error_details: { recipient: recipient.email }
        });
      }
    }

    // Update result summary
    const { data: finalStats } = await supabase
      .from('bulk_operations')
      .select('items_succeeded, items_failed, items_skipped')
      .eq('id', operationId)
      .single();

    if (finalStats) {
      await supabase
        .from('bulk_operations')
        .update({
          result_summary: {
            emails_sent: finalStats.items_succeeded,
            emails_failed: finalStats.items_failed,
            emails_skipped: finalStats.items_skipped
          }
        })
        .eq('id', operationId);
    }
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error processing bulk email operation');

    // Mark operation as failed
    await supabase
      .from('bulk_operations')
      .update({
        status: 'failed',
        error_message: error.message,
        completed_at: new Date().toISOString()
      })
      .eq('id', operationId);
  }
}
