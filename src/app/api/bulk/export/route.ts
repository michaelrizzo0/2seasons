import { NextRequest, NextResponse } from 'next/server';
import { getSession, logAudit, requirePermission } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { stringify } from 'csv-stringify/sync';
import { logger } from '@/lib/logger';

const MAX_ITEMS = parseInt(process.env.BULK_OPERATION_MAX_ITEMS || '1000');

interface BulkExportRequest {
  targetIds: string[];
  entityType: 'customers' | 'bookings' | 'invoices';
  format: 'csv' | 'json' | 'xlsx';
  fields?: string[];
  includeRelations?: boolean;
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    requirePermission(session.permissions, 'client_database_access', 'read');

    const body: BulkExportRequest = await request.json();

    // Validation
    if (!body.targetIds || body.targetIds.length === 0) {
      return NextResponse.json({ error: 'No items specified for export' }, { status: 400 });
    }

    if (body.targetIds.length > MAX_ITEMS) {
      return NextResponse.json(
        { error: `Maximum ${MAX_ITEMS} items allowed per export` },
        { status: 400 }
      );
    }

    if (!['csv', 'json', 'xlsx'].includes(body.format)) {
      return NextResponse.json({ error: 'Invalid format. Must be csv, json, or xlsx' }, { status: 400 });
    }

    if (!['customers', 'bookings', 'invoices'].includes(body.entityType)) {
      return NextResponse.json({ error: 'Invalid entity type' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    // Create the bulk operation
    const { data: bulkOperation, error: bulkOpError } = await supabase
      .from('bulk_operations')
      .insert({
        type: 'export',
        status: 'pending',
        employee_id: session.employee.id,
        employee_name: `${session.employee.first_name} ${session.employee.last_name}`,
        operation_config: {
          format: body.format,
          entity_type: body.entityType,
          fields: body.fields || [],
          include_relations: body.includeRelations || false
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
    processBulkExport(bulkOperation.id, body).catch(err => {
      logger.error({ error: err.message || err, stack: err.stack }, 'Error processing bulk export');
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
      message: `Bulk export operation started`
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in bulk export API');

    if (error.message === 'Insufficient permissions') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// Background processing function
async function processBulkExport(operationId: string, config: BulkExportRequest) {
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

    const exportData: any[] = [];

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

        // Fetch data based on entity type
        let record: any = null;

        if (config.entityType === 'customers') {
          const selectFields = config.includeRelations
            ? `*, addresses(*), bookings(count)`
            : '*';

          const { data, error } = await supabase
            .from('customers')
            .select(selectFields)
            .eq('id', item.target_id)
            .single();

          if (error) throw error;
          record = data;
        } else if (config.entityType === 'bookings') {
          const selectFields = config.includeRelations
            ? `*, customers(*), addresses(*)`
            : '*';

          const { data, error } = await supabase
            .from('bookings')
            .select(selectFields)
            .eq('id', item.target_id)
            .single();

          if (error) throw error;
          record = data;
        } else if (config.entityType === 'invoices') {
          const selectFields = config.includeRelations
            ? `*, customers(*), bookings(*)`
            : '*';

          const { data, error } = await supabase
            .from('invoices')
            .select(selectFields)
            .eq('id', item.target_id)
            .single();

          if (error) throw error;
          record = data;
        }

        if (!record) {
          throw new Error('Record not found');
        }

        // Filter fields if specified
        if (config.fields && config.fields.length > 0) {
          const filteredRecord: any = {};
          config.fields.forEach(field => {
            if (field in record) {
              filteredRecord[field] = record[field];
            }
          });
          record = filteredRecord;
        }

        exportData.push(record);

        const processingTime = Date.now() - startTime;

        // Mark as success
        await supabase
          .from('bulk_operation_items')
          .update({
            status: 'success',
            completed_at: new Date().toISOString(),
            processing_time_ms: processingTime,
            success: true
          })
          .eq('id', item.id);

        await supabase.from('bulk_operation_results').insert({
          bulk_operation_id: operationId,
          bulk_operation_item_id: item.id,
          success: true,
          action_taken: 'record_exported',
          processing_time_ms: processingTime
        });
      } catch (error: any) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Error exporting record ${item.target_id}');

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
          action_taken: 'export_failed',
          error_message: error.message
        });
      }
    }

    // Generate export file
    let fileContent: string;
    let fileName: string;
    let mimeType: string;

    if (config.format === 'csv') {
      fileContent = stringify(exportData, {
        header: true,
        quoted: true
      });
      fileName = `${config.entityType}_export_${Date.now()}.csv`;
      mimeType = 'text/csv';
    } else if (config.format === 'json') {
      fileContent = JSON.stringify(exportData, null, 2);
      fileName = `${config.entityType}_export_${Date.now()}.json`;
      mimeType = 'application/json';
    } else {
      // For xlsx, we'll fall back to JSON for now
      // In production, you'd use a library like xlsx or exceljs
      fileContent = JSON.stringify(exportData, null, 2);
      fileName = `${config.entityType}_export_${Date.now()}.json`;
      mimeType = 'application/json';
    }

    // Upload to Supabase Storage
    const filePath = `bulk-exports/${operationId}/${fileName}`;
    const { data: uploadData, error: uploadError } = await supabase
      .storage
      .from('customer-documents')
      .upload(filePath, Buffer.from(fileContent), {
        contentType: mimeType,
        upsert: false
      });

    if (uploadError) {
      throw new Error(`Failed to upload export file: ${uploadError.message}`);
    }

    // Get public URL
    const { data: urlData } = supabase
      .storage
      .from('customer-documents')
      .getPublicUrl(filePath);

    const fileUrl = urlData.publicUrl;

    // Update operation with result file URL and summary
    const { data: finalStats } = await supabase
      .from('bulk_operations')
      .select('items_succeeded, items_failed, items_skipped')
      .eq('id', operationId)
      .single();

    if (finalStats) {
      await supabase
        .from('bulk_operations')
        .update({
          result_file_url: fileUrl,
          result_summary: {
            records_exported: finalStats.items_succeeded,
            records_failed: finalStats.items_failed,
            file_name: fileName,
            file_format: config.format,
            file_size_bytes: Buffer.byteLength(fileContent)
          }
        })
        .eq('id', operationId);
    }
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error processing bulk export operation');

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
