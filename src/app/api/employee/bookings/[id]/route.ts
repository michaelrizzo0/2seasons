import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, logAudit } from '@/lib/auth';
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

    const supabase = getSupabaseAdmin();

    const { data: booking, error } = await supabase
      .from('bookings')
      .select(`
        *,
        customer:customers(
          id,
          first_name,
          last_name,
          email,
          phone
        ),
        address:addresses(
          id,
          line1,
          line2,
          city,
          state,
          zip,
          lat,
          lng
        )
      `)
      .eq('id', id)
      .single();

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching booking');
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    return NextResponse.json(booking);
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in booking GET');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

const UpdateBookingSchema = z.object({
  customer_id: z.string().uuid('Invalid customer ID format').optional(),
  address_id: z.string().uuid('Invalid address ID format').optional(),
  service_category: z.string().min(1, 'Service category is required').optional(),
  subservices: z.array(z.string()).optional(),
  description: z.string().optional(),
  scheduled_start: z.string().datetime('Invalid scheduled start date format').optional(),
  scheduled_end: z.string().datetime('Invalid scheduled end date format').optional(),
  tech_ids: z.array(z.string().uuid('Invalid tech ID format')).optional(),
  primary_tech_id: z.string().uuid('Invalid primary tech ID format').optional(),
  is_emergency: z.boolean().optional(),
  priority: z.number().int().min(1).max(10).optional(),
  estimated_cost: z.number().nonnegative('Estimated cost must be non-negative').optional(),
  actual_cost: z.number().nonnegative('Actual cost must be non-negative').optional(),
  travel_fee: z.number().nonnegative('Travel fee must be non-negative').optional(),
  internal_notes: z.string().optional(),
  customer_notes: z.string().optional(),
  completion_notes: z.string().optional(),
  status: z.enum(['pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show']).optional(),
  actual_start: z.string().datetime('Invalid actual start date format').optional(),
  actual_end: z.string().datetime('Invalid actual end date format').optional()
}).refine(data => {
  if (data.scheduled_start && data.scheduled_end) {
    return new Date(data.scheduled_end) > new Date(data.scheduled_start);
  }
  return true;
}, {
  message: "Scheduled end time must be after start time",
  path: ["scheduled_end"]
}).refine(data => {
  if (data.actual_start && data.actual_end) {
    return new Date(data.actual_end) > new Date(data.actual_start);
  }
  return true;
}, {
  message: "Actual end time must be after start time",
  path: ["actual_end"]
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

    // Check write permission
    if (session.permissions.calendar_access !== 'write' && session.permissions.calendar_access !== 'admin') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    const body = await request.json();

    // Validate request body
    const validationResult = UpdateBookingSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: validationResult.error.errors },
        { status: 400 }
      );
    }

    const validatedData = validationResult.data;
    const supabase = getSupabaseAdmin();

    // Get old values for audit log
    const { data: oldBooking } = await supabase
      .from('bookings')
      .select('*')
      .eq('id', id)
      .single();

    // Update the booking
    const { data: booking, error } = await supabase
      .from('bookings')
      .update(validatedData)
      .eq('id', id)
      .select(`
        *,
        customer:customers(
          id,
          first_name,
          last_name,
          email,
          phone
        ),
        address:addresses(
          id,
          line1,
          line2,
          city,
          state,
          zip
        )
      `)
      .single();

    if (error || !booking) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error updating booking');
      return NextResponse.json({ error: 'Failed to update booking' }, { status: 500 });
    }

    // Log the action
    await logAudit({
      employeeId: session.employee.id,
      employeeName: `${session.employee.first_name} ${session.employee.last_name}`,
      employeePosition: session.employee.position,
      action: 'update',
      tableName: 'bookings',
      recordId: (booking as any).id,
      oldValues: oldBooking || undefined,
      newValues: booking as any,
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || undefined,
      userAgent: request.headers.get('user-agent') || undefined
    });

    return NextResponse.json(booking);
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in booking PUT');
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

    // Check delete permission
    if (!session.permissions.can_delete_records) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    const supabase = getSupabaseAdmin();

    // Get booking for audit log
    const { data: booking } = await supabase
      .from('bookings')
      .select('*')
      .eq('id', id)
      .single();

    // Mark as cancelled instead of deleting
    const { error } = await supabase
      .from('bookings')
      .update({
        status: 'cancelled',
        cancelled_at: new Date().toISOString(),
        cancelled_by: session.employee.id
      })
      .eq('id', id);

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error cancelling booking');
      return NextResponse.json({ error: 'Failed to cancel booking' }, { status: 500 });
    }

    // Log the action
    await logAudit({
      employeeId: session.employee.id,
      employeeName: `${session.employee.first_name} ${session.employee.last_name}`,
      employeePosition: session.employee.position,
      action: 'delete',
      tableName: 'bookings',
      recordId: id,
      oldValues: booking || undefined,
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || undefined,
      userAgent: request.headers.get('user-agent') || undefined
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in booking DELETE');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
