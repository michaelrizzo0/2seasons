import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { sendBookingRescheduledNotification } from '@/lib/notifications/booking-notifications';
import { logger } from '@/lib/logger';

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

/**
 * GET /api/customer/bookings/[id]/reschedule
 * Get reschedule information including availability and policy
 */
export async function GET(
  req: NextRequest,
  { params }: RouteParams
) {
  try {
    const supabase = getSupabaseAdmin();
    const { id: bookingId } = await params;

    // Get customer ID from session/auth
    const customerId = req.headers.get('x-customer-id');
    if (!customerId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get booking details
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select(`
        id,
        customer_id,
        scheduled_start,
        scheduled_end,
        status,
        service_category,
        description,
        primary_tech_id,
        reschedule_count,
        deposit_paid,
        estimated_cost,
        technicians:primary_tech_id (
          id,
          first_name,
          last_name
        ),
        customer:customers!customer_id (
          id,
          first_name,
          last_name,
          email,
          phone
        )
      `)
      .eq('id', bookingId)
      .eq('customer_id', customerId)
      .single();

    if (bookingError || !booking) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      );
    }

    // Check if booking can be rescheduled
    if (['cancelled', 'completed'].includes(booking.status)) {
      return NextResponse.json(
        { error: `Cannot reschedule ${booking.status} booking` },
        { status: 400 }
      );
    }

    // Calculate hours until booking
    const scheduledStart = new Date(booking.scheduled_start);
    const now = new Date();
    const hoursUntil = (scheduledStart.getTime() - now.getTime()) / (1000 * 60 * 60);

    // Check 24-hour policy
    const canReschedule = hoursUntil > 24;
    const requiresAssistance = hoursUntil <= 24 && hoursUntil > 0;

    // Get current duration
    const scheduledEnd = new Date(booking.scheduled_end);
    const durationMinutes = (scheduledEnd.getTime() - scheduledStart.getTime()) / (1000 * 60);

    return NextResponse.json({
      success: true,
      booking: {
        id: booking.id,
        scheduledStart: booking.scheduled_start,
        scheduledEnd: booking.scheduled_end,
        durationMinutes,
        serviceCategory: booking.service_category,
        description: booking.description,
        status: booking.status,
        rescheduleCount: booking.reschedule_count || 0,
        technician: booking.technicians ? {
          id: booking.technicians.id,
          name: `${booking.technicians.first_name} ${booking.technicians.last_name}`
        } : null
      },
      policy: {
        canReschedule,
        requiresAssistance,
        hoursUntil: Math.round(hoursUntil * 10) / 10,
        minNoticeHours: 24,
        message: canReschedule
          ? 'You can reschedule this booking online.'
          : requiresAssistance
          ? 'Less than 24 hours notice required. Please contact us for assistance.'
          : 'Booking time has passed.'
      }
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Get reschedule info error');
    return NextResponse.json(
      { error: 'Failed to get reschedule information' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/customer/bookings/[id]/reschedule
 * Reschedule a booking to a new time slot
 */
export async function POST(
  req: NextRequest,
  { params }: RouteParams
) {
  try {
    const supabase = getSupabaseAdmin();
    const { id: bookingId } = await params;
    const body = await req.json();

    const { newStart, newEnd, reason } = body;

    // Validate input
    if (!newStart || !newEnd) {
      return NextResponse.json(
        { error: 'New start and end times are required' },
        { status: 400 }
      );
    }

    // Get customer ID from session/auth
    const customerId = req.headers.get('x-customer-id');
    if (!customerId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Parse dates
    const newStartDate = new Date(newStart);
    const newEndDate = new Date(newEnd);

    // Validate dates
    if (newStartDate >= newEndDate) {
      return NextResponse.json(
        { error: 'End time must be after start time' },
        { status: 400 }
      );
    }

    if (newStartDate < new Date()) {
      return NextResponse.json(
        { error: 'Cannot reschedule to a past date' },
        { status: 400 }
      );
    }

    // Get IP address for audit log
    const ipAddress = req.headers.get('x-forwarded-for') ||
                      req.headers.get('x-real-ip') ||
                      'unknown';

    // Call database function to process reschedule
    const { data: result, error: rescheduleError } = await supabase
      .rpc('process_booking_reschedule', {
        p_booking_id: bookingId,
        p_customer_id: customerId,
        p_new_start: newStartDate.toISOString(),
        p_new_end: newEndDate.toISOString(),
        p_reason: reason || null,
        p_ip_address: ipAddress
      });

    if (rescheduleError) {
      logger.error({ data: rescheduleError }, 'Reschedule function error');
      return NextResponse.json(
        { error: 'Failed to process reschedule' },
        { status: 500 }
      );
    }

    const rescheduleResult = result[0];

    if (!rescheduleResult.success) {
      return NextResponse.json(
        {
          error: rescheduleResult.message,
          conflicts: rescheduleResult.conflicts
        },
        { status: 400 }
      );
    }

    // Get updated booking details for notification
    const { data: updatedBooking } = await supabase
      .from('bookings')
      .select(`
        id,
        scheduled_start,
        scheduled_end,
        service_category,
        customer:customers!customer_id (
          id,
          first_name,
          last_name,
          email,
          phone
        ),
        technicians:primary_tech_id (
          first_name,
          last_name
        )
      `)
      .eq('id', bookingId)
      .single();

    // Send notifications
    if (updatedBooking) {
      try {
        await sendBookingRescheduledNotification({
          bookingId: updatedBooking.id,
          customerId: updatedBooking.customer.id,
          customerEmail: updatedBooking.customer.email,
          customerName: `${updatedBooking.customer.first_name} ${updatedBooking.customer.last_name}`,
          customerPhone: updatedBooking.customer.phone,
          oldStart: new Date(body.oldStart || newStart), // If provided
          oldEnd: new Date(body.oldEnd || newEnd),
          newStart: newStartDate,
          newEnd: newEndDate,
          serviceCategory: updatedBooking.service_category,
          technicianName: updatedBooking.technicians
            ? `${updatedBooking.technicians.first_name} ${updatedBooking.technicians.last_name}`
            : null
        });
      } catch (notifError) {
        logger.error({ data: notifError }, 'Failed to send reschedule notification');
        // Don't fail the request if notification fails
      }
    }

    return NextResponse.json({
      success: true,
      message: rescheduleResult.message,
      booking: {
        id: bookingId,
        scheduledStart: newStart,
        scheduledEnd: newEnd
      }
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Reschedule booking error');
    return NextResponse.json(
      { error: 'Failed to reschedule booking' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/customer/bookings/[id]/reschedule/availability
 * Check availability for a specific time slot
 */
export async function checkAvailability(
  req: NextRequest,
  { params }: RouteParams
) {
  try {
    const supabase = getSupabaseAdmin();
    const { id: bookingId } = await params;
    const searchParams = req.nextUrl.searchParams;

    const newStart = searchParams.get('newStart');
    const newEnd = searchParams.get('newEnd');

    if (!newStart || !newEnd) {
      return NextResponse.json(
        { error: 'Start and end times are required' },
        { status: 400 }
      );
    }

    // Check availability using database function
    const { data: availability, error } = await supabase
      .rpc('check_reschedule_availability', {
        p_booking_id: bookingId,
        p_new_start: newStart,
        p_new_end: newEnd
      });

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Availability check error');
      return NextResponse.json(
        { error: 'Failed to check availability' },
        { status: 500 }
      );
    }

    const result = availability[0];

    return NextResponse.json({
      success: true,
      available: result.is_available,
      conflicts: result.conflict_count,
      conflictingBookings: result.conflicting_bookings || []
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Check availability error');
    return NextResponse.json(
      { error: 'Failed to check availability' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/customer/bookings/[id]/reschedule/alternates
 * Get alternate time slots when requested time is not available
 */
export async function getAlternates(
  req: NextRequest,
  { params }: RouteParams
) {
  try {
    const supabase = getSupabaseAdmin();
    const { id: bookingId } = await params;
    const searchParams = req.nextUrl.searchParams;

    const preferredDate = searchParams.get('date');
    const durationMinutes = parseInt(searchParams.get('duration') || '120');

    if (!preferredDate) {
      return NextResponse.json(
        { error: 'Preferred date is required' },
        { status: 400 }
      );
    }

    // Get alternate slots using database function
    const { data: alternates, error } = await supabase
      .rpc('get_alternate_time_slots', {
        p_booking_id: bookingId,
        p_preferred_date: preferredDate,
        p_duration_minutes: durationMinutes
      });

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Get alternates error');
      return NextResponse.json(
        { error: 'Failed to get alternate time slots' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      alternates: alternates || [],
      count: alternates?.length || 0
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Get alternates error');
    return NextResponse.json(
      { error: 'Failed to get alternate time slots' },
      { status: 500 }
    );
  }
}
