import { NextRequest, NextResponse } from 'next/server';
import { getSession, logAudit, requirePermission } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

const MAX_ITEMS = parseInt(process.env.BULK_OPERATION_MAX_ITEMS || '1000');

interface BulkUpdateRequest {
  targetIds: string[];
  entityType: 'customers' | 'bookings' | 'invoices';
  updates: Record<string, any>;
  validationRules?: Record<string, any>;
}

// Allowed fields for each entity type (security measure)
const ALLOWED_FIELDS: Record<string, string[]> = {
  customers: [
    'first_name',
    'last_name',
    'email',
    'phone',
    'opted_in_sms',
    'opted_in_email',
    'opted_in_marketing',
    'notes',
    'tags'
  ],
  bookings: [
    'status',
    'priority',
    'internal_notes',
    'customer_notes',
    'estimated_cost',
    'is_emergency'
  ],
  invoices: [
    'status',
    'notes',
    'due_date',
    'payment_terms'
  ]
};

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    requirePermission(session.permissions, 'client_database_access', 'write');

    const body: BulkUpdateRequest = await request.json();

    // Validation
    if (!body.targetIds || body.targetIds.length === 0) {
      return NextResponse.json({ error: 'No items specified for update' }, { status: 400 });
    }

    if (body.targetIds.length > MAX_ITEMS) {
      return NextResponse.json(
        { error: `Maximum ${MAX_ITEMS} items allowed per bulk operation` },
        { status: 400 }
      );
    }

    if (!body.updates || Object.keys(body.updates).length === 0) {
      return NextResponse.json({ error: 'No update fields specified' }, { status: 400 });
    }

    if (!['customers', 'bookings', 'invoices'].includes(body.entityType)) {
      return NextResponse.json({ error: 'Invalid entity type' }, { status: 400 });
    }

    // Validate that only allowed fields are being updated
    const allowedFields = ALLOWED_FIELDS[body.entityType] || [];
    const invalidFields = Object.keys(body.updates).filter(
      field => !allowedFields.includes(field)
    );

    if (invalidFields.length > 0) {
      return NextResponse.json(
        { error: `Invalid fields for ${body.entityType}: ${invalidFields.join(', ')}` },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    // Create the bulk operation
    const { data: bulkOperation, error: bulkOpError } = await supabase
      .from('bulk_operations')
      .insert({
        type: 'update',
        status: 'pending',
        employee_id: session.employee.id,
        employee_name: `${session.employee.first_name} ${session.employee.last_name}`,
        operation_config: {
          fields: body.updates,
          validation_rules: body.validationRules || {}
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
    processBulkUpdate(bulkOperation.id, body).catch(err => {
      logger.error({ error: err.message || err, stack: err.stack }, 'Error processing bulk update');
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
      message: `Bulk update operation started`
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in bulk update API');

    if (error.message === 'Insufficient permissions') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// Background processing function
async function processBulkUpdate(operationId: string, config: BulkUpdateRequest) {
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

        // Get current record for audit trail
        const { data: oldRecord, error: fetchError } = await supabase
          .from(config.entityType)
          .select('*')
          .eq('id', item.target_id)
          .single();

        if (fetchError || !oldRecord) {
          throw new Error(`Record not found: ${item.target_id}`);
        }

        // Apply validation rules if specified
        if (config.validationRules) {
          for (const [field, rule] of Object.entries(config.validationRules)) {
            if (field in config.updates) {
              const value = config.updates[field];

              // Simple validation examples
              if (rule.required && (value === null || value === undefined || value === '')) {
                throw new Error(`Field ${field} is required`);
              }

              if (rule.minLength && typeof value === 'string' && value.length < rule.minLength) {
                throw new Error(`Field ${field} must be at least ${rule.minLength} characters`);
              }

              if (rule.maxLength && typeof value === 'string' && value.length > rule.maxLength) {
                throw new Error(`Field ${field} must be at most ${rule.maxLength} characters`);
              }
            }
          }
        }

        // Perform the update
        const { error: updateError } = await supabase
          .from(config.entityType)
          .update(config.updates)
          .eq('id', item.target_id);

        if (updateError) {
          throw new Error(`Failed to update record: ${updateError.message}`);
        }

        const processingTime = Date.now() - startTime;

        // Calculate what changed
        const changedFields = Object.keys(config.updates).filter(
          field => oldRecord[field] !== config.updates[field]
        );

        // Mark as success
        await supabase
          .from('bulk_operation_items')
          .update({
            status: 'success',
            completed_at: new Date().toISOString(),
            processing_time_ms: processingTime,
            success: true,
            result_data: {
              fields_updated: changedFields,
              old_values: changedFields.reduce((acc, field) => {
                acc[field] = oldRecord[field];
                return acc;
              }, {} as Record<string, any>),
              new_values: changedFields.reduce((acc, field) => {
                acc[field] = config.updates[field];
                return acc;
              }, {} as Record<string, any>)
            }
          })
          .eq('id', item.id);

        await supabase.from('bulk_operation_results').insert({
          bulk_operation_id: operationId,
          bulk_operation_item_id: item.id,
          success: true,
          action_taken: 'record_updated',
          result_data: {
            fields_updated: changedFields
          },
          processing_time_ms: processingTime
        });

        // Small delay to avoid overwhelming the database
        await new Promise(resolve => setTimeout(resolve, 10));
      } catch (error: any) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Error updating record ${item.target_id}');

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
          action_taken: 'update_failed',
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
            fields: Object.keys(config.updates)
          }
        })
        .eq('id', operationId);
    }
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error processing bulk update operation');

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
