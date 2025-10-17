import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const start = searchParams.get('start');
    const end = searchParams.get('end');
    const techId = searchParams.get('techId');

    const supabase = getSupabaseAdmin();

    let query = supabase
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
          zip
        )
      `)
      .order('scheduled_start', { ascending: true });

    // Filter by date range if provided
    if (start) {
      query = query.gte('scheduled_start', start);
    }
    if (end) {
      query = query.lte('scheduled_start', end);
    }

    // Filter by technician if provided
    if (techId) {
      // Check if the user is a tech viewing only their schedule
      if (session.employee.position === 'hvac_tech' || session.employee.position === 'apprentice') {
        // Techs can only see their own bookings
        const technicianId = session.employee.technician_id;
        if (technicianId) {
          query = query.contains('tech_ids', [technicianId]);
        }
      } else {
        // Admins/managers can filter by any tech
        query = query.contains('tech_ids', [techId]);
      }
    } else if (session.employee.position === 'hvac_tech' || session.employee.position === 'apprentice') {
      // If no tech specified and user is a tech, only show their bookings
      const technicianId = session.employee.technician_id;
      if (technicianId) {
        query = query.contains('tech_ids', [technicianId]);
      }
    }

    const { data: bookings, error } = await query;

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching bookings');
      return NextResponse.json({ error: 'Failed to fetch bookings' }, { status: 500 });
    }

    return NextResponse.json(bookings || []);
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in bookings API');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

const CreateBookingSchema = z.object({
  customer_id: z.string().uuid('Invalid customer ID format'),
  address_id: z.string().uuid('Invalid address ID format'),
  service_category: z.string().min(1, 'Service category is required'),
  subservices: z.array(z.string()).optional(),
  description: z.string().optional(),
  scheduled_start: z.string().datetime('Invalid scheduled start date format'),
  scheduled_end: z.string().datetime('Invalid scheduled end date format'),
  tech_ids: z.array(z.string().uuid('Invalid tech ID format')).optional(),
  primary_tech_id: z.string().uuid('Invalid primary tech ID format').optional(),
  is_emergency: z.boolean().optional(),
  priority: z.number().int().min(1).max(10).optional(),
  estimated_cost: z.number().nonnegative('Estimated cost must be non-negative').optional(),
  internal_notes: z.string().optional(),
  customer_notes: z.string().optional()
}).refine(data => new Date(data.scheduled_end) > new Date(data.scheduled_start), {
  message: "Scheduled end time must be after start time",
  path: ["scheduled_end"]
});

export async function POST(request: NextRequest) {
  try {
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
    const validationResult = CreateBookingSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: validationResult.error.errors },
        { status: 400 }
      );
    }

    const validatedData = validationResult.data;
    const supabase = getSupabaseAdmin();

    // Create the booking
    const { data: booking, error } = await supabase
      .from('bookings')
      .insert({
        customer_id: validatedData.customer_id,
        address_id: validatedData.address_id,
        service_category: validatedData.service_category,
        subservices: validatedData.subservices || [],
        description: validatedData.description,
        scheduled_start: validatedData.scheduled_start,
        scheduled_end: validatedData.scheduled_end,
        tech_ids: validatedData.tech_ids || [],
        primary_tech_id: validatedData.primary_tech_id,
        is_emergency: validatedData.is_emergency || false,
        priority: validatedData.priority || 5,
        estimated_cost: validatedData.estimated_cost,
        internal_notes: validatedData.internal_notes,
        customer_notes: validatedData.customer_notes,
        status: 'confirmed'
      })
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
      logger.error({ error: error.message || error, stack: error.stack }, 'Error creating booking');
      return NextResponse.json({ error: 'Failed to create booking' }, { status: 500 });
    }

    // Log the action
    const { logAudit } = await import('@/lib/auth');
    await logAudit({
      employeeId: session.employee.id,
      employeeName: `${session.employee.first_name} ${session.employee.last_name}`,
      employeePosition: session.employee.position,
      action: 'create',
      tableName: 'bookings',
      recordId: (booking as any).id,
      newValues: booking as any,
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || undefined,
      userAgent: request.headers.get('user-agent') || undefined
    });

    return NextResponse.json(booking);
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in bookings POST');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
