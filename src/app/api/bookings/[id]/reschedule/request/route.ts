/**
 * POST /api/bookings/[id]/reschedule/request
 * Submit a reschedule request that requires approval
 * Used when customer needs to reschedule within 24 hours or has exceeded reschedule limit
 */

import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { validateReschedule } from "@/lib/booking-reschedule";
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
      "requestedStart",
      "requestedEnd",
      "reason",
    ]);

    if (validationError) {
      return errorResponse(validationError, 400);
    }

    const { customerId, requestedStart, requestedEnd, reason, contactPhone } = body;

    // Validate date formats
    const reqStart = new Date(requestedStart);
    const reqEnd = new Date(requestedEnd);

    if (isNaN(reqStart.getTime()) || isNaN(reqEnd.getTime())) {
      return errorResponse("Invalid date format", 400);
    }

    if (reqEnd <= reqStart) {
      return errorResponse("End time must be after start time", 400);
    }

    const supabase = getSupabaseAdmin();

    // Verify booking exists and belongs to customer
    const { data: booking, error: bookingError } = await supabase
      .from("bookings")
      .select(`
        id,
        customer_id,
        scheduled_start,
        scheduled_end,
        status,
        reschedule_count,
        service_category,
        customers (
          first_name,
          last_name,
          email,
          phone
        )
      `)
      .eq("id", bookingId)
      .single();

    if (bookingError || !booking) {
      return errorResponse("Booking not found", 404);
    }

    if (booking.customer_id !== customerId) {
      return errorResponse("Unauthorized: This booking does not belong to you", 403);
    }

    // Check if booking can be rescheduled
    if (!["pending", "confirmed"].includes(booking.status)) {
      return errorResponse(`Cannot reschedule bookings with status: ${booking.status}`, 400);
    }

    // Get validation info to include in request
    const validation = await validateReschedule(bookingId, customerId);

    const customer = booking.customers as any;
    const currentDateTime = new Date(booking.scheduled_start).toLocaleString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const requestedDateTime = new Date(requestedStart).toLocaleString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    // Create a reschedule request record
    // Note: This would require a reschedule_requests table in your database
    // For now, we'll create an audit log entry and send notification

    // Create audit log entry for the request
    const { error: auditError } = await supabase.from("booking_audit_log").insert({
      booking_id: bookingId,
      action: "status_changed",
      performed_by_type: "customer",
      performed_by_id: customerId,
      old_values: {
        scheduled_start: booking.scheduled_start,
        scheduled_end: booking.scheduled_end,
        status: booking.status,
      },
      new_values: {
        requested_start: requestedStart,
        requested_end: requestedEnd,
        status: "reschedule_requested",
      },
      reason: `Reschedule request: ${reason}`,
      created_at: new Date().toISOString(),
    });

    if (auditError) {
      logger.error({ data: auditError }, 'Failed to create audit log');
    }

    // Log notification details (in production, integrate with email/SMS service)
    if (process.env.NODE_ENV === 'development') { logger.debug({ data: {
      type: "reschedule_request",
      bookingId,
      customerName: `${customer?.first_name} ${customer?.last_name}`,
      customerEmail: customer?.email,
      customerPhone: contactPhone || customer?.phone,
      currentSchedule: currentDateTime,
      requestedSchedule: requestedDateTime,
      reason,
      hoursUntilBooking: validation.hoursUntilBooking,
      rescheduleCount: booking.reschedule_count || 0,
      requiresApproval: !validation.allowed,
      potentialFee: validation.fee,
    } }, 'Reschedule Request Notification:'); };

    // In production, you would:
    // 1. Create a record in a reschedule_requests table
    // 2. Send email to operations team
    // 3. Send SMS notification to operations
    // 4. Create a task/ticket in your CRM
    // 5. Send confirmation to customer that request was received

    return successResponse({
      success: true,
      message:
        "Reschedule request submitted successfully. Our team will contact you shortly to confirm the new time.",
      bookingId,
      requestedStart,
      requestedEnd,
      currentScheduledStart: booking.scheduled_start,
      currentScheduledEnd: booking.scheduled_end,
      requiresApproval: !validation.allowed,
      estimatedFee: validation.fee,
      contactInfo: {
        email: customer?.email,
        phone: contactPhone || customer?.phone,
      },
      note: validation.allowed
        ? "This request can be auto-approved once availability is confirmed."
        : validation.reason,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Reschedule request API error');
    return errorResponse("Failed to submit reschedule request", 500);
  }
}
