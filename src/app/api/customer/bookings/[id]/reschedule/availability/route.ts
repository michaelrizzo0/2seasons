import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

/**
 * GET /api/customer/bookings/[id]/reschedule/availability
 * Check availability for a specific time slot
 */
export async function GET(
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

    // Get customer ID from session/auth
    const customerId = req.headers.get('x-customer-id');
    if (!customerId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Verify customer owns this booking
    const { data: booking } = await supabase
      .from('bookings')
      .select('id, customer_id')
      .eq('id', bookingId)
      .eq('customer_id', customerId)
      .single();

    if (!booking) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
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
