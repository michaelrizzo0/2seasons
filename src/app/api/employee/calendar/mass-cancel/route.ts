/**
 * Mass Cancellation API
 * POST /api/employee/calendar/mass-cancel
 *
 * Cancels all bookings for a technician on a specific day
 * with automatic rescheduling options for customers
 */

import { NextRequest, NextResponse } from 'next/server';
import { massCancelTechnicianDay } from '@/lib/scheduling/mass-cancellation';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';
export const maxDuration = 300; // 5 minutes for processing

/**
 * POST - Cancel all bookings for technician on date
 */
export async function POST(request: NextRequest) {
  try {
    // Verify employee authentication
    const employeeId = request.headers.get('x-employee-id');
    if (!employeeId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Verify employee has permission (manager, admin, or CEO)
    const supabase = getSupabaseAdmin();
    const { data: employee, error: employeeError } = await supabase
      .from('employees')
      .select('role, permissions')
      .eq('id', employeeId)
      .single();

    if (employeeError || !employee) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check if employee has calendar management permission
    const allowedRoles = ['manager', 'admin', 'ceo'];
    const hasPermission =
      allowedRoles.includes(employee.role?.toLowerCase()) ||
      employee.permissions?.calendar_management === true;

    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    // Parse request body
    const body = await request.json();
    const { technician_id, date, reason } = body;

    // Validate required fields
    if (!technician_id || !date || !reason?.type) {
      return NextResponse.json(
        { error: 'Missing required fields: technician_id, date, reason.type' },
        { status: 400 }
      );
    }

    // Validate reason type
    const validReasons = ['sick', 'no_show', 'emergency', 'vacation', 'other'];
    if (!validReasons.includes(reason.type)) {
      return NextResponse.json(
        { error: `Invalid reason type. Must be one of: ${validReasons.join(', ')}` },
        { status: 400 }
      );
    }

    // Validate date format
    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) {
      return NextResponse.json(
        { error: 'Invalid date format. Use YYYY-MM-DD' },
        { status: 400 }
      );
    }

    // Verify technician exists
    const { data: technician, error: techError } = await supabase
      .from('employees')
      .select('id, first_name, last_name, role')
      .eq('id', technician_id)
      .single();

    if (techError || !technician) {
      return NextResponse.json(
        { error: 'Technician not found' },
        { status: 404 }
      );
    }

    if (technician.role?.toLowerCase() !== 'technician') {
      return NextResponse.json(
        { error: 'Employee is not a technician' },
        { status: 400 }
      );
    }

    if (process.env.NODE_ENV === 'development') { logger.debug(`[Mass Cancel] Starting cancellation for technician ${technician_id} on ${date}`); };

    // Execute mass cancellation
    const result = await massCancelTechnicianDay(
      technician_id,
      dateObj,
      reason,
      employeeId
    );

    if (process.env.NODE_ENV === 'development') { logger.debug({ data: result }, '[Mass Cancel] Result:'); };

    // Return success response
    return NextResponse.json({
      success: result.success,
      totalBookings: result.totalBookings,
      cancelled: result.cancelled,
      reschedulingOffered: result.reschedulingOffered,
      errors: result.errors,
      message: result.totalBookings === 0
        ? 'No bookings found for this technician on this date'
        : `Successfully cancelled ${result.cancelled} of ${result.totalBookings} bookings`,
    });

  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, '[Mass Cancel] Error');

    return NextResponse.json(
      {
        error: 'Failed to process mass cancellation',
        details: error.message
      },
      { status: 500 }
    );
  }
}

/**
 * GET - Preview bookings that would be cancelled
 */
export async function GET(request: NextRequest) {
  try {
    const employeeId = request.headers.get('x-employee-id');
    if (!employeeId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const technicianId = searchParams.get('technician_id');
    const date = searchParams.get('date');

    if (!technicianId || !date) {
      return NextResponse.json(
        { error: 'Missing required parameters: technician_id, date' },
        { status: 400 }
      );
    }

    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) {
      return NextResponse.json(
        { error: 'Invalid date format' },
        { status: 400 }
      );
    }

    // Get bookings for preview
    const supabase = getSupabaseAdmin();
    const { data: bookings, error } = await supabase
      .from('bookings')
      .select(`
        id,
        scheduled_start,
        scheduled_end,
        status,
        customer:customers(
          id,
          first_name,
          last_name,
          email,
          phone
        ),
        service:services(
          name
        )
      `)
      .eq('assigned_technician_id', technicianId)
      .gte('scheduled_start', dateObj.toISOString())
      .lt('scheduled_start', new Date(dateObj.getTime() + 24 * 60 * 60 * 1000).toISOString())
      .in('status', ['scheduled', 'confirmed', 'en_route'])
      .order('scheduled_start');

    if (error) {
      throw error;
    }

    return NextResponse.json({
      success: true,
      count: bookings?.length || 0,
      bookings: bookings || [],
    });

  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, '[Mass Cancel Preview] Error');

    return NextResponse.json(
      {
        error: 'Failed to preview bookings',
        details: error.message
      },
      { status: 500 }
    );
  }
}
