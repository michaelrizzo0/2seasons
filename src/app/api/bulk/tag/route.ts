import { NextRequest, NextResponse } from 'next/server';
import { getSession, logAudit, requirePermission } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

const MAX_ITEMS = parseInt(process.env.BULK_OPERATION_MAX_ITEMS || '1000');

interface BulkTagRequest {
  targetIds: string[];
  entityType: 'customers' | 'bookings';
  action: 'add' | 'remove';
  tags: string[];
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    requirePermission(session.permissions, 'client_database_access', 'write');

    const body: BulkTagRequest = await request.json();

    // Validation
    if (!body.targetIds || body.targetIds.length === 0) {
      return NextResponse.json({ error: 'No target items specified' }, { status: 400 });
    }

    if (body.targetIds.length > MAX_ITEMS) {
      return NextResponse.json(
        { error: `Maximum ${MAX_ITEMS} items allowed per bulk operation` },
        { status: 400 }
      );
    }

    if (!body.tags || body.tags.length === 0) {
      return NextResponse.json({ error: 'No tags specified' }, { status: 400 });
    }

    if (!['add', 'remove'].includes(body.action)) {
      return NextResponse.json({ error: 'Invalid action. Must be "add" or "remove"' }, { status: 400 });
    }

    if (!['customers', 'bookings'].includes(body.entityType)) {
      return NextResponse.json({ error: 'Invalid entity type' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    // Create the bulk operation
    const { data: bulkOperation, error: bulkOpError } = await supabase
      .from('bulk_operations')
      .insert({
        type: 'tag',
        status: 'pending',
        employee_id: session.employee.id,
        employee_name: `${session.employee.first_name} ${session.employee.last_name}`,
        operation_config: {
          action: body.action,
          tags: body.tags
        },
        target_entity_type: body.entityType,
        target_ids: body.targetIds
      })
      .select()
      .single();

    if (bulkOpError || !bulkOperation) {
      logger.error({ data: bulkOpError }, 'Error creating bulk operation');
      return NextResponse.json({ error: 'Failed to create bulk operation' }, { status: 500 });
    }

    // Create items for each target
    const items = body.targetIds.map((id, index) => ({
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
      await supabase.from('bulk_operations').delete().eq('id', bulkOperation.id);
      return NextResponse.json({ error: 'Failed to create bulk operation items' }, { status: 500 });
    }

    // Start processing asynchronously
    processBulkTag(bulkOperation.id, body).catch(err => {
      logger.error({ error: err.message || err, stack: err.stack }, 'Error processing bulk tag');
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
      totalItems: body.targetIds.length,
      message: `Bulk tag ${body.action} operation started`
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in bulk tag API');

    if (error.message === 'Insufficient permissions') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// Background processing function
async function processBulkTag(operationId: string, config: BulkTagRequest) {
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

    // Determine the table name
    const tableName = config.entityType;

    // Process each item
    for (const item of items) {
      try {
        // Update item to processing
        await supabase
          .from('bulk_operation_items')
          .update({
            status: 'processing',
            started_at: new Date().toISOString()
          })
          .eq('id', item.id);

        const startTime = Date.now();

        // Get current record
        const { data: record, error: fetchError } = await supabase
          .from(tableName)
          .select('id, tags')
          .eq('id', item.target_id)
          .single();

        if (fetchError || !record) {
          throw new Error(`Record not found: ${item.target_id}`);
        }

        let currentTags: string[] = record.tags || [];
        let newTags: string[];
        let tagsModified = 0;

        if (config.action === 'add') {
          // Add new tags (avoid duplicates)
          const tagsToAdd = config.tags.filter(tag => !currentTags.includes(tag));
          newTags = [...currentTags, ...tagsToAdd];
          tagsModified = tagsToAdd.length;
        } else {
          // Remove tags
          newTags = currentTags.filter(tag => !config.tags.includes(tag));
          tagsModified = currentTags.length - newTags.length;
        }

        // Update the record only if tags changed
        if (tagsModified > 0) {
          const { error: updateError } = await supabase
            .from(tableName)
            .update({ tags: newTags })
            .eq('id', item.target_id);

          if (updateError) {
            throw new Error(`Failed to update tags: ${updateError.message}`);
          }
        }

        const processingTime = Date.now() - startTime;

        // Mark as success
        await supabase
          .from('bulk_operation_items')
          .update({
            status: 'success',
            completed_at: new Date().toISOString(),
            processing_time_ms: processingTime,
            success: true,
            result_data: {
              tags_modified: tagsModified,
              old_tags: currentTags,
              new_tags: newTags
            }
          })
          .eq('id', item.id);

        await supabase.from('bulk_operation_results').insert({
          bulk_operation_id: operationId,
          bulk_operation_item_id: item.id,
          success: true,
          action_taken: config.action === 'add' ? 'tags_added' : 'tags_removed',
          result_data: {
            tags_modified: tagsModified,
            tags: config.tags
          },
          processing_time_ms: processingTime
        });

        // Small delay to avoid overwhelming the database
        await new Promise(resolve => setTimeout(resolve, 10));
      } catch (error: any) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Error processing tag operation for ${item.target_id}');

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
          action_taken: 'tag_operation_failed',
          error_message: error.message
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
            records_updated: finalStats.items_succeeded,
            records_failed: finalStats.items_failed,
            records_skipped: finalStats.items_skipped,
            action: config.action,
            tags: config.tags
          }
        })
        .eq('id', operationId);
    }
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error processing bulk tag operation');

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
