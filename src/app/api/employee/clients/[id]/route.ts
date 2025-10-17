import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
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

    // Fetch customer with related data
    const { data: customer, error } = await supabase
      .from('customers')
      .select(`
        *,
        addresses:addresses(*),
        equipment:customer_equipment(
          *,
          installer:installed_by(id, first_name, last_name)
        ),
        work_history:work_history(
          *,
          invoice:invoices(*)
        )
      `)
      .eq('id', id)
      .is('deleted_at', null)
      .single();

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching customer');
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    return NextResponse.json(customer);
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in client GET');

    if (error.message === 'Insufficient permissions') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

const UpdateCustomerSchema = z.object({
  first_name: z.string().min(1, 'First name is required').max(100, 'First name must be at most 100 characters').optional(),
  last_name: z.string().min(1, 'Last name is required').max(100, 'Last name must be at most 100 characters').optional(),
  email: z.string().email('Invalid email format').optional().or(z.literal('')),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format').optional().or(z.literal('')),
  opted_in_sms: z.boolean().optional(),
  opted_in_email: z.boolean().optional(),
  opted_in_marketing: z.boolean().optional(),
  notes: z.string().optional(),
  tags: z.array(z.string()).optional()
});

export async function PUT(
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

    // Validate request body
    const validationResult = UpdateCustomerSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: validationResult.error.errors },
        { status: 400 }
      );
    }

    const validatedData = validationResult.data;
    const supabase = getSupabaseAdmin();

    // Get old values for audit
    const { data: oldCustomer } = await supabase
      .from('customers')
      .select('*')
      .eq('id', id)
      .single();

    // Update customer
    const updateData: any = {};
    if (validatedData.first_name !== undefined) updateData.first_name = validatedData.first_name;
    if (validatedData.last_name !== undefined) updateData.last_name = validatedData.last_name;
    if (validatedData.email !== undefined) updateData.email = validatedData.email;
    if (validatedData.phone !== undefined) updateData.phone = validatedData.phone;
    if (validatedData.opted_in_sms !== undefined) updateData.opted_in_sms = validatedData.opted_in_sms;
    if (validatedData.opted_in_email !== undefined) updateData.opted_in_email = validatedData.opted_in_email;
    if (validatedData.opted_in_marketing !== undefined) updateData.opted_in_marketing = validatedData.opted_in_marketing;
    if (validatedData.notes !== undefined) updateData.notes = validatedData.notes;
    if (validatedData.tags !== undefined) updateData.tags = validatedData.tags;

    const { data: customer, error } = await supabase
      .from('customers')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error updating customer');
      return NextResponse.json({ error: 'Failed to update customer' }, { status: 500 });
    }

    // Log the action
    await logAudit({
      employeeId: session.employee.id,
      employeeName: `${session.employee.first_name} ${session.employee.last_name}`,
      employeePosition: session.employee.position,
      action: 'update',
      tableName: 'customers',
      recordId: (customer as any).id,
      oldValues: oldCustomer as any || undefined,
      newValues: customer as any,
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || undefined,
      userAgent: request.headers.get('user-agent') || undefined
    });

    return NextResponse.json(customer);
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in client PUT');

    if (error.message === 'Insufficient permissions') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!session.permissions.can_delete_records) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    const supabase = getSupabaseAdmin();

    // Get customer for audit
    const { data: customer } = await supabase
      .from('customers')
      .select('*')
      .eq('id', id)
      .single();

    // Soft delete
    const { error } = await supabase
      .from('customers')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error deleting customer');
      return NextResponse.json({ error: 'Failed to delete customer' }, { status: 500 });
    }

    // Log the action
    await logAudit({
      employeeId: session.employee.id,
      employeeName: `${session.employee.first_name} ${session.employee.last_name}`,
      employeePosition: session.employee.position,
      action: 'delete',
      tableName: 'customers',
      recordId: id,
      oldValues: customer || undefined,
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || undefined,
      userAgent: request.headers.get('user-agent') || undefined
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in client DELETE');

    if (error.message === 'Insufficient permissions') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
