/**
 * GET /api/bookings/[id]/reschedule/available-slots
 * Get available time slots for rescheduling a booking
 */

import { NextRequest, NextResponse } from "next/server";
import { getAvailableSlots } from "@/lib/booking-reschedule";
import { errorResponse, successResponse } from "@/lib/api-helpers";
import { logger } from '@/lib/logger';
import { getSession } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date");
    const duration = searchParams.get("duration");

    if (!id) {
      return errorResponse("Booking ID is required", 400);
    }

    if (!date) {
      return errorResponse("Date parameter is required", 400);
    }

    // Validate date format
    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) {
      return errorResponse("Invalid date format. Use ISO 8601 format.", 400);
    }

    // Prevent booking in the past
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (dateObj < today) {
      return errorResponse("Cannot schedule bookings in the past", 400);
    }

    // Parse duration (default to 120 minutes = 2 hours)
    const durationMinutes = duration ? parseInt(duration, 10) : 120;
    if (isNaN(durationMinutes) || durationMinutes < 30 || durationMinutes > 480) {
      return errorResponse("Duration must be between 30 and 480 minutes", 400);
    }

    // Get available slots
    const slots = await getAvailableSlots(id, date, durationMinutes);

    return successResponse({
      bookingId: id,
      date,
      durationMinutes,
      availableSlots: slots,
      totalSlots: slots.length,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Available slots API error');
    return errorResponse("Failed to fetch available slots", 500);
  }
}
