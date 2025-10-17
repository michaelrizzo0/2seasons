// GET /api/slots
// Compute available time slots based on technician availability,
// service durations, work windows, and travel buffers

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { logger } from '@/lib/logger';

const slotsQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), // YYYY-MM-DD
  serviceCategory: z.enum([
    "heating",
    "cooling",
    "mini_split",
    "humidifier",
    "maintenance",
    "installation",
    "emergency",
    "other",
  ]),
  zipCode: z.string().optional(),
  duration: z.coerce.number().min(30).max(480).optional(), // minutes
});

// Default durations by service category (in minutes)
const DEFAULT_DURATIONS: Record<string, number> = {
  heating: 120,
  cooling: 120,
  mini_split: 180,
  humidifier: 90,
  maintenance: 60,
  installation: 240,
  emergency: 90,
  other: 90,
};

const TRAVEL_BUFFER_MINUTES = 30; // Buffer between appointments for travel
const SLOT_INTERVAL_MINUTES = 30; // Generate slots every 30 minutes
const MIN_BOOKING_ADVANCE_HOURS = 4; // Require 4 hours advance booking

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const params = {
      date: searchParams.get("date"),
      serviceCategory: searchParams.get("serviceCategory"),
      zipCode: searchParams.get("zipCode"),
      duration: searchParams.get("duration"),
    };

    const parsed = slotsQuerySchema.safeParse(params);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid query parameters", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { date, serviceCategory, zipCode, duration } = parsed.data;
    const serviceDuration = duration || DEFAULT_DURATIONS[serviceCategory] || 90;

    const supabase = getSupabaseAdmin();

    // Check if ZIP code is in service area (if provided)
    if (zipCode) {
      const { data: zipCheck } = await supabase
        .from("approved_zips")
        .select("zip")
        .eq("zip", zipCode)
        .eq("active", true)
        .single();

      if (!zipCheck) {
        return NextResponse.json(
          { error: "Service not available in this ZIP code" },
          { status: 400 }
        );
      }
    }

    // Get day of week from date
    const requestDate = new Date(date);
    const dayOfWeek = [
      "sunday",
      "monday",
      "tuesday",
      "wednesday",
      "thursday",
      "friday",
      "saturday",
    ][requestDate.getDay()] as
      | "monday"
      | "tuesday"
      | "wednesday"
      | "thursday"
      | "friday"
      | "saturday"
      | "sunday";

    // Get active technicians who work on this day
    const { data: technicians, error: techError } = await supabase
      .from("technicians")
      .select("*")
      .eq("active", true)
      .contains("work_days", [dayOfWeek]);

    if (techError) {
      logger.error({ data: techError }, 'Failed to fetch technicians');
      return NextResponse.json(
        { error: "Failed to fetch technician availability" },
        { status: 500 }
      );
    }

    if (!technicians || technicians.length === 0) {
      return NextResponse.json({
        date,
        slots: [],
        message: "No technicians available on this date",
      });
    }

    // Get existing bookings for this date for all technicians
    const startOfDay = `${date}T00:00:00Z`;
    const endOfDay = `${date}T23:59:59Z`;

    const { data: bookings, error: bookingsError } = await supabase
      .from("bookings")
      .select("*")
      .gte("scheduled_start", startOfDay)
      .lte("scheduled_end", endOfDay)
      .in("status", ["pending", "confirmed", "in_progress"])
      .not("cancelled_at", "is", null);

    if (bookingsError) {
      logger.error({ data: bookingsError }, 'Failed to fetch bookings');
      return NextResponse.json(
        { error: "Failed to fetch existing bookings" },
        { status: 500 }
      );
    }

    // Calculate available slots
    const availableSlots: Array<{
      startTime: string;
      endTime: string;
      technicianId: string;
      technicianName: string;
    }> = [];

    const now = new Date();
    const minBookingTime = new Date(
      now.getTime() + MIN_BOOKING_ADVANCE_HOURS * 60 * 60 * 1000
    );

    for (const tech of technicians) {
      // Parse work hours (format: "HH:MM:SS")
      const techData = tech as any;
      const [startHour, startMin] = techData.work_start_time.split(":").map(Number);
      const [endHour, endMin] = techData.work_end_time.split(":").map(Number);

      const workStart = new Date(requestDate);
      workStart.setHours(startHour, startMin, 0, 0);

      const workEnd = new Date(requestDate);
      workEnd.setHours(endHour, endMin, 0, 0);

      // Get this tech's bookings for the day
      const techBookings = (bookings || []).filter(
        (b: any) =>
          b.tech_ids?.includes(techData.id) || b.primary_tech_id === techData.id
      );

      // Generate time slots
      let currentSlot = new Date(workStart);

      while (currentSlot < workEnd) {
        const slotEnd = new Date(
          currentSlot.getTime() + serviceDuration * 60 * 1000
        );

        // Check if slot end exceeds work hours
        if (slotEnd > workEnd) break;

        // Check if slot is in the future with minimum advance time
        if (currentSlot < minBookingTime) {
          currentSlot = new Date(
            currentSlot.getTime() + SLOT_INTERVAL_MINUTES * 60 * 1000
          );
          continue;
        }

        // Check if this slot conflicts with any existing bookings (including travel buffer)
        const hasConflict = techBookings.some((booking: any) => {
          const bookingStart = new Date(booking.scheduled_start);
          const bookingEnd = new Date(booking.scheduled_end);

          // Add travel buffer before and after each booking
          const bufferStart = new Date(
            bookingStart.getTime() - TRAVEL_BUFFER_MINUTES * 60 * 1000
          );
          const bufferEnd = new Date(
            bookingEnd.getTime() + TRAVEL_BUFFER_MINUTES * 60 * 1000
          );

          // Check for overlap
          return currentSlot < bufferEnd && slotEnd > bufferStart;
        });

        if (!hasConflict) {
          availableSlots.push({
            startTime: currentSlot.toISOString(),
            endTime: slotEnd.toISOString(),
            technicianId: techData.id,
            technicianName: `${techData.first_name} ${techData.last_name}`,
          });
        }

        // Move to next slot interval
        currentSlot = new Date(
          currentSlot.getTime() + SLOT_INTERVAL_MINUTES * 60 * 1000
        );
      }
    }

    // Sort slots by start time
    availableSlots.sort((a, b) =>
      a.startTime.localeCompare(b.startTime)
    );

    return NextResponse.json({
      date,
      serviceCategory,
      duration: serviceDuration,
      travelBuffer: TRAVEL_BUFFER_MINUTES,
      slots: availableSlots,
      totalSlots: availableSlots.length,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Slots API error');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
