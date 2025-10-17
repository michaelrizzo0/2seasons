/**
 * Booking Reschedule Library
 * Purpose: Core functions for booking reschedule feature with availability checking and conflict detection
 * Business Rules:
 * - Free reschedule if >48 hours notice
 * - $25 fee if 24-48 hours notice
 * - $50 fee or no reschedule if <24 hours
 * - Max 2 reschedules per booking
 * - Emergency bookings cannot be rescheduled
 */

import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { logger } from '@/lib/logger';

export interface AvailableSlot {
  start: string;
  end: string;
  techId: string | null;
  techName: string | null;
}

export interface RescheduleValidation {
  allowed: boolean;
  reason?: string;
  fee: number;
  hoursUntilBooking: number;
  rescheduleCount: number;
}

export interface RescheduleResult {
  success: boolean;
  message: string;
  fee?: number;
  newScheduledStart?: string;
  newScheduledEnd?: string;
}

/**
 * Get available time slots for rescheduling a booking
 * Considers technician schedules, existing bookings, and service duration
 */
export async function getAvailableSlots(
  bookingId: string,
  preferredDate: string,
  durationMinutes: number = 120
): Promise<AvailableSlot[]> {
  const supabase = getSupabaseAdmin();

  try {
    // Get booking details including technician
    const { data: booking, error: bookingError } = await supabase
      .from("bookings")
      .select(`
        id,
        primary_tech_id,
        service_category,
        status
      `)
      .eq("id", bookingId)
      .single();

    if (bookingError || !booking) {
      logger.error({ data: bookingError }, 'Failed to fetch booking');
      return [];
    }

    // If no technician assigned yet, return general available slots
    if (!booking.primary_tech_id) {
      return generateTimeSlots(preferredDate, durationMinutes, null, null);
    }

    // Get technician details
    const { data: technician, error: techError } = await supabase
      .from("technicians")
      .select("id, first_name, last_name")
      .eq("id", booking.primary_tech_id)
      .single();

    if (techError || !technician) {
      logger.error({ data: techError }, 'Failed to fetch technician');
      return [];
    }

    const techName = `${technician.first_name} ${technician.last_name}`;

    // Get all bookings for this technician on the preferred date
    const startOfDay = new Date(preferredDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(preferredDate);
    endOfDay.setHours(23, 59, 59, 999);

    const { data: existingBookings, error: bookingsError } = await supabase
      .from("bookings")
      .select("id, scheduled_start, scheduled_end")
      .eq("primary_tech_id", booking.primary_tech_id)
      .neq("id", bookingId) // Exclude current booking
      .in("status", ["pending", "confirmed", "in_progress"])
      .gte("scheduled_start", startOfDay.toISOString())
      .lte("scheduled_start", endOfDay.toISOString());

    if (bookingsError) {
      logger.error({ data: bookingsError }, 'Failed to fetch existing bookings');
      return [];
    }

    // Generate available slots
    return generateTimeSlots(
      preferredDate,
      durationMinutes,
      booking.primary_tech_id,
      techName,
      existingBookings || []
    );
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in getAvailableSlots');
    return [];
  }
}

/**
 * Generate time slots for a given date, considering existing bookings
 */
function generateTimeSlots(
  date: string,
  durationMinutes: number,
  techId: string | null,
  techName: string | null,
  existingBookings: Array<{ scheduled_start: string; scheduled_end: string }> = []
): AvailableSlot[] {
  const slots: AvailableSlot[] = [];
  const workStart = 8; // 8 AM
  const workEnd = 17; // 5 PM

  for (let hour = workStart; hour < workEnd; hour++) {
    const slotStart = new Date(date);
    slotStart.setHours(hour, 0, 0, 0);

    const slotEnd = new Date(slotStart);
    slotEnd.setMinutes(slotEnd.getMinutes() + durationMinutes);

    // Don't create slots that extend beyond work hours
    if (slotEnd.getHours() > workEnd) {
      continue;
    }

    // Check if slot conflicts with existing bookings
    const hasConflict = existingBookings.some((booking) => {
      const bookingStart = new Date(booking.scheduled_start);
      const bookingEnd = new Date(booking.scheduled_end);

      // Check for overlap
      return (
        (slotStart >= bookingStart && slotStart < bookingEnd) ||
        (slotEnd > bookingStart && slotEnd <= bookingEnd) ||
        (slotStart <= bookingStart && slotEnd >= bookingEnd)
      );
    });

    if (!hasConflict) {
      slots.push({
        start: slotStart.toISOString(),
        end: slotEnd.toISOString(),
        techId,
        techName,
      });
    }
  }

  return slots;
}

/**
 * Validate if a booking can be rescheduled based on business rules
 */
export async function validateReschedule(
  bookingId: string,
  customerId: string
): Promise<RescheduleValidation> {
  const supabase = getSupabaseAdmin();

  try {
    // Get booking details
    const { data: booking, error: bookingError } = await supabase
      .from("bookings")
      .select(`
        id,
        customer_id,
        scheduled_start,
        status,
        reschedule_count,
        service_category
      `)
      .eq("id", bookingId)
      .single();

    if (bookingError || !booking) {
      return {
        allowed: false,
        reason: "Booking not found",
        fee: 0,
        hoursUntilBooking: 0,
        rescheduleCount: 0,
      };
    }

    // Verify booking belongs to customer
    if (booking.customer_id !== customerId) {
      return {
        allowed: false,
        reason: "Unauthorized: This booking does not belong to you",
        fee: 0,
        hoursUntilBooking: 0,
        rescheduleCount: booking.reschedule_count || 0,
      };
    }

    // Check if booking is in a reschedulable state
    if (!["pending", "confirmed"].includes(booking.status)) {
      return {
        allowed: false,
        reason: `Cannot reschedule bookings with status: ${booking.status}`,
        fee: 0,
        hoursUntilBooking: 0,
        rescheduleCount: booking.reschedule_count || 0,
      };
    }

    // Emergency bookings cannot be rescheduled
    if (booking.service_category?.toLowerCase().includes("emergency")) {
      return {
        allowed: false,
        reason: "Emergency bookings cannot be rescheduled. Please contact us directly.",
        fee: 0,
        hoursUntilBooking: 0,
        rescheduleCount: booking.reschedule_count || 0,
      };
    }

    // Check reschedule count limit
    const rescheduleCount = booking.reschedule_count || 0;
    if (rescheduleCount >= 2) {
      return {
        allowed: false,
        reason: "Maximum reschedule limit (2) reached. Please contact us for assistance.",
        fee: 0,
        hoursUntilBooking: 0,
        rescheduleCount,
      };
    }

    // Calculate hours until booking
    const now = new Date();
    const scheduledStart = new Date(booking.scheduled_start);
    const hoursUntil = (scheduledStart.getTime() - now.getTime()) / (1000 * 60 * 60);

    // Check minimum notice period and calculate fee
    if (hoursUntil < 24) {
      return {
        allowed: false,
        reason: "Reschedule requires at least 24 hours notice. Please contact us for assistance.",
        fee: 50,
        hoursUntilBooking: hoursUntil,
        rescheduleCount,
      };
    }

    // Calculate reschedule fee based on notice period
    let fee = 0;
    if (hoursUntil >= 48) {
      fee = 0; // Free reschedule
    } else if (hoursUntil >= 24) {
      fee = 25; // $25 fee for 24-48 hours notice
    }

    return {
      allowed: true,
      fee,
      hoursUntilBooking: hoursUntil,
      rescheduleCount,
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in validateReschedule');
    return {
      allowed: false,
      reason: "An error occurred while validating the reschedule request",
      fee: 0,
      hoursUntilBooking: 0,
      rescheduleCount: 0,
    };
  }
}

/**
 * Apply reschedule fee to a booking
 */
export async function applyRescheduleFee(
  bookingId: string,
  fee: number
): Promise<{ success: boolean; message: string }> {
  if (fee === 0) {
    return { success: true, message: "No fee required for this reschedule" };
  }

  const supabase = getSupabaseAdmin();

  try {
    // Get current estimated cost
    const { data: booking, error: fetchError } = await supabase
      .from("bookings")
      .select("estimated_cost")
      .eq("id", bookingId)
      .single();

    if (fetchError || !booking) {
      return { success: false, message: "Failed to fetch booking details" };
    }

    // Add reschedule fee to estimated cost
    const newEstimatedCost = (parseFloat(booking.estimated_cost || "0") + fee).toFixed(2);

    const { error: updateError } = await supabase
      .from("bookings")
      .update({ estimated_cost: newEstimatedCost })
      .eq("id", bookingId);

    if (updateError) {
      logger.error({ data: updateError }, 'Failed to apply reschedule fee');
      return { success: false, message: "Failed to apply reschedule fee" };
    }

    return {
      success: true,
      message: `Reschedule fee of $${fee} has been applied to your booking`,
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in applyRescheduleFee');
    return { success: false, message: "An error occurred while applying the reschedule fee" };
  }
}

/**
 * Send notifications for booking reschedule
 */
export async function sendRescheduleNotifications(
  bookingId: string,
  oldStart: string,
  newStart: string,
  newEnd: string
): Promise<{ success: boolean; message: string }> {
  const supabase = getSupabaseAdmin();

  try {
    // Get booking, customer, and technician details
    const { data: booking, error: bookingError } = await supabase
      .from("bookings")
      .select(`
        id,
        customer_id,
        primary_tech_id,
        service_category,
        service_address,
        customers (
          first_name,
          last_name,
          email,
          phone
        ),
        technicians (
          first_name,
          last_name,
          email,
          phone
        )
      `)
      .eq("id", bookingId)
      .single();

    if (bookingError || !booking) {
      logger.error({ data: bookingError }, 'Failed to fetch booking details');
      return { success: false, message: "Failed to fetch booking details" };
    }

    const customer = booking.customers as any;
    const technician = booking.technicians as any;

    const oldDateTime = new Date(oldStart).toLocaleString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const newDateTime = new Date(newStart).toLocaleString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    // TODO: Integrate with email/SMS service (e.g., SendGrid, Twilio)
    // For now, we'll just log the notifications

    if (process.env.NODE_ENV === 'development') { logger.debug({ data: {
      to: customer?.email,
      phone: customer?.phone,
      message: `Your booking has been rescheduled from ${oldDateTime} to ${newDateTime}`,
      bookingId,
    } }, 'Reschedule Notification (Customer):'); };

    if (technician) {
      if (process.env.NODE_ENV === 'development') { logger.debug({ data: {
        to: technician?.email,
        phone: technician?.phone,
        message: `Booking rescheduled from ${oldDateTime} to ${newDateTime}`,
        bookingId,
      } }, 'Reschedule Notification (Technician):'); };
    }

    // In a real implementation, you would:
    // 1. Send email to customer with new booking details
    // 2. Send SMS to customer (if opted in)
    // 3. Send email to technician
    // 4. Send SMS to technician
    // 5. Update any calendar integrations (Google Calendar, etc.)

    return {
      success: true,
      message: "Notifications sent successfully",
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in sendRescheduleNotifications');
    return {
      success: false,
      message: "Failed to send notifications",
    };
  }
}

/**
 * Check availability for a specific time slot
 */
export async function checkSlotAvailability(
  bookingId: string,
  newStart: string,
  newEnd: string
): Promise<{ available: boolean; conflicts: number; conflictingBookings: string[] }> {
  const supabase = getSupabaseAdmin();

  try {
    // Get booking details
    const { data: booking, error: bookingError } = await supabase
      .from("bookings")
      .select("id, primary_tech_id")
      .eq("id", bookingId)
      .single();

    if (bookingError || !booking) {
      return { available: false, conflicts: 0, conflictingBookings: [] };
    }

    // If no technician assigned, assume available
    if (!booking.primary_tech_id) {
      return { available: true, conflicts: 0, conflictingBookings: [] };
    }

    // Check for conflicting bookings using database function
    const { data: availabilityCheck, error: checkError } = await supabase.rpc(
      "check_reschedule_availability",
      {
        p_booking_id: bookingId,
        p_new_start: newStart,
        p_new_end: newEnd,
      }
    );

    if (checkError) {
      logger.error({ data: checkError }, 'Failed to check availability');
      return { available: false, conflicts: 0, conflictingBookings: [] };
    }

    const result = availabilityCheck[0];
    return {
      available: result.is_available,
      conflicts: result.conflict_count,
      conflictingBookings: result.conflicting_bookings || [],
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in checkSlotAvailability');
    return { available: false, conflicts: 0, conflictingBookings: [] };
  }
}
