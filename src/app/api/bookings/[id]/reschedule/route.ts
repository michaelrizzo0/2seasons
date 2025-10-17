/**
 * POST /api/bookings/[id]/reschedule
 * Reschedule a booking to a new date/time
 * Handles validation, fee calculation, and notifications
 */

import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import {
  validateReschedule,
  checkSlotAvailability,
  applyRescheduleFee,
  sendRescheduleNotifications,
} from "@/lib/booking-reschedule";
import { errorResponse, successResponse, validateRequiredFields } from "@/lib/api-helpers";
import { logger } from '@/lib/logger';
import { getSession } from "@/lib/auth";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: bookingId } = await params;
    const body = await req.json();

    // Validate required fields
    const validationError = validateRequiredFields(body, [
      "customerId",
      "newScheduledStart",
      "newScheduledEnd",
    ]);

    if (validationError) {
      return errorResponse(validationError, 400);
    }

    const { customerId, newScheduledStart, newScheduledEnd, reason } = body;

    // Validate date formats
    const newStart = new Date(newScheduledStart);
    const newEnd = new Date(newScheduledEnd);

    if (isNaN(newStart.getTime()) || isNaN(newEnd.getTime())) {
      return errorResponse("Invalid date format", 400);
    }

    if (newEnd <= newStart) {
      return errorResponse("End time must be after start time", 400);
    }

    // Prevent rescheduling to the past
    if (newStart < new Date()) {
      return errorResponse("Cannot reschedule to a time in the past", 400);
    }

    // Validate reschedule eligibility
    const validation = await validateReschedule(bookingId, customerId);

    if (!validation.allowed) {
      return errorResponse(validation.reason || "Reschedule not allowed", 400);
    }

    // Check slot availability
    const availability = await checkSlotAvailability(
      bookingId,
      newScheduledStart,
      newScheduledEnd
    );

    if (!availability.available) {
      return errorResponse(
        `Selected time slot is not available. ${availability.conflicts} conflicting booking(s) found.`,
        409
      );
    }

    const supabase = getSupabaseAdmin();

    // Get current booking details for audit log
    const { data: currentBooking, error: fetchError } = await supabase
      .from("bookings")
      .select("scheduled_start, scheduled_end, reschedule_count, original_scheduled_start, original_scheduled_end")
      .eq("id", bookingId)
      .single();

    if (fetchError || !currentBooking) {
      return errorResponse("Booking not found", 404);
    }

    // Store original times if this is the first reschedule
    const originalStart =
      currentBooking.original_scheduled_start || currentBooking.scheduled_start;
    const originalEnd =
      currentBooking.original_scheduled_end || currentBooking.scheduled_end;

    // Apply reschedule fee if applicable
    if (validation.fee > 0) {
      const feeResult = await applyRescheduleFee(bookingId, validation.fee);
      if (!feeResult.success) {
        return errorResponse(feeResult.message, 500);
      }
    }

    // Update booking with new schedule
    const { error: updateError } = await supabase
      .from("bookings")
      .update({
        scheduled_start: newScheduledStart,
        scheduled_end: newScheduledEnd,
        reschedule_count: (currentBooking.reschedule_count || 0) + 1,
        last_rescheduled_at: new Date().toISOString(),
        original_scheduled_start: originalStart,
        original_scheduled_end: originalEnd,
        updated_at: new Date().toISOString(),
      })
      .eq("id", bookingId);

    if (updateError) {
      logger.error({ data: updateError }, 'Failed to update booking');
      return errorResponse("Failed to reschedule booking", 500);
    }

    // Create audit log entry
    const { error: auditError } = await supabase.from("booking_audit_log").insert({
      booking_id: bookingId,
      action: "rescheduled",
      performed_by_type: "customer",
      performed_by_id: customerId,
      old_values: {
        scheduled_start: currentBooking.scheduled_start,
        scheduled_end: currentBooking.scheduled_end,
      },
      new_values: {
        scheduled_start: newScheduledStart,
        scheduled_end: newScheduledEnd,
      },
      reason: reason || "Customer requested reschedule",
      created_at: new Date().toISOString(),
    });

    if (auditError) {
      logger.error({ data: auditError }, 'Failed to create audit log');
      // Don't fail the request, just log the error
    }

    // Send notifications
    await sendRescheduleNotifications(
      bookingId,
      currentBooking.scheduled_start,
      newScheduledStart,
      newScheduledEnd
    );

    return successResponse({
      success: true,
      message: "Booking rescheduled successfully",
      bookingId,
      newScheduledStart,
      newScheduledEnd,
      fee: validation.fee,
      rescheduleCount: (currentBooking.reschedule_count || 0) + 1,
      remainingReschedules: 2 - ((currentBooking.reschedule_count || 0) + 1),
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Reschedule API error');
    return errorResponse("Failed to reschedule booking", 500);
  }
}
