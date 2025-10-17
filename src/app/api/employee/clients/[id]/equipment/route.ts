import { NextRequest, NextResponse } from 'next/server';
import { getSession, logAudit, requirePermission } from '@/lib/auth';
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

    requirePermission(session.permissions, 'client_database_access', 'read');

    const supabase = getSupabaseAdmin();

    const { data: equipment, error } = await supabase
      .from('customer_equipment')
      .select(`
        *,
        installer:installed_by(id, first_name, last_name)
      `)
      .eq('customer_id', id)
      .order('installation_date', { ascending: false });

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching equipment');
      return NextResponse.json({ error: 'Failed to fetch equipment' }, { status: 500 });
    }

    return NextResponse.json(equipment || []);
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in equipment GET');

    if (error.message === 'Insufficient permissions') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    requirePermission(session.permissions, 'client_database_access', 'write');

    const body = await request.json();
    const supabase = getSupabaseAdmin();

    const { data: equipment, error } = await supabase
      .from('customer_equipment')
      .insert({
        customer_id: id,
        address_id: body.address_id,
        equipment_type: body.equipment_type,
        brand: body.brand,
        model_number: body.model_number,
        serial_number: body.serial_number,
        installation_date: body.installation_date,
        installed_by: body.installed_by,
        warranty_start: body.warranty_start,
        warranty_end: body.warranty_end,
        warranty_type: body.warranty_type,
        warranty_terms: body.warranty_terms,
        requires_maintenance: body.requires_maintenance || false,
        maintenance_frequency_days: body.maintenance_frequency_days,
        filter_size: body.filter_size,
        filter_type: body.filter_type,
        filter_replacement_frequency_days: body.filter_replacement_frequency_days || 90,
        notes: body.notes,
        additional_info: body.additional_info || {}
      })
      .select()
      .single();

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error creating equipment');
      return NextResponse.json({ error: 'Failed to create equipment' }, { status: 500 });
    }

    // Log the action
    await logAudit({
      employeeId: session.employee.id,
      employeeName: `${session.employee.first_name} ${session.employee.last_name}`,
      employeePosition: session.employee.position,
      action: 'create',
      tableName: 'customer_equipment',
      recordId: (equipment as any).id,
      newValues: equipment as any,
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || undefined,
      userAgent: request.headers.get('user-agent') || undefined
    });

    return NextResponse.json(equipment);
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in equipment POST');

    if (error.message === 'Insufficient permissions') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
