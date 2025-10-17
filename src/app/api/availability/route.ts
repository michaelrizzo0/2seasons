import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { logger } from '@/lib/logger';

interface SchedulingRules {
  min_advance_notice_hours: number;
  max_booking_days: number;
  allowed_days_of_week: number[];
  earliest_start_time: string;
  latest_end_time: string;
  min_duration_minutes: number;
  max_duration_minutes: number;
  blocked_dates?: string[];
  min_techs_required: number;
  default_duration_minutes?: number;
  requires_certified_tech: boolean;
}

/**
 * GET /api/availability
 *
 * Public endpoint for customers to check booking availability
 * No authentication required
 *
 * Query params:
 * - service_category: string (required)
 * - start: ISO date string (required)
 * - end: ISO date string (required)
 *
 * Returns:
 * - available: boolean
 * - message: string (user-friendly message)
 * - suggested_times: array of alternative time slots
 * - service_info: service requirements
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const serviceCategory = searchParams.get("service_category");
    const startStr = searchParams.get("start");
    const endStr = searchParams.get("end");

    if (!serviceCategory || !startStr || !endStr) {
      return NextResponse.json(
        { error: "service_category, start, and end are required" },
        { status: 400 }
      );
    }

    const start = new Date(startStr);
    const end = new Date(endStr);

    const supabase = getSupabaseAdmin();

    // Get scheduling rules for this service
    const { data: rulesData, error: rulesError } = await supabase
      .from("service_scheduling_rules")
      .select("*")
      .eq("service_category", serviceCategory)
      .eq("active", true)
      .single();

    if (rulesError || !rulesData) {
      return NextResponse.json(
        {
          available: false,
          message: "This service is not currently available for online booking. Please call us at (262) 555-5555.",
          suggested_times: [],
        },
        { status: 200 }
      );
    }

    // Type assertion after null check
    const rules = rulesData as unknown as SchedulingRules;
    const messages: string[] = [];

    // Check 1: Booking window constraints
    const now = new Date();
    const hoursUntilStart = (start.getTime() - now.getTime()) / (1000 * 60 * 60);
    const daysUntilStart = hoursUntilStart / 24;

    if (hoursUntilStart < rules.min_advance_notice_hours) {
      messages.push(
        `This service requires at least ${rules.min_advance_notice_hours} hours advance notice (${Math.round(rules.min_advance_notice_hours / 24)} days).`
      );
    }

    if (daysUntilStart > rules.max_booking_days) {
      messages.push(
        `Bookings can only be made up to ${rules.max_booking_days} days in advance.`
      );
    }

    // Check 2: Day of week constraints
    const dayOfWeek = start.getDay();
    if (!rules.allowed_days_of_week.includes(dayOfWeek)) {
      const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
      const allowedDays = rules.allowed_days_of_week.map((d: number) => dayNames[d]).join(", ");
      messages.push(
        `This service is only available on: ${allowedDays}.`
      );
    }

    // Check 3: Time of day constraints
    const startTime = start.toTimeString().substring(0, 8);
    const endTime = end.toTimeString().substring(0, 8);

    if (startTime < rules.earliest_start_time) {
      messages.push(
        `Service hours are from ${rules.earliest_start_time} to ${rules.latest_end_time}.`
      );
    }

    if (endTime > rules.latest_end_time) {
      messages.push(
        `Service must be completed by ${rules.latest_end_time}.`
      );
    }

    // Check 4: Duration constraints
    const durationMinutes = (end.getTime() - start.getTime()) / (1000 * 60);

    if (durationMinutes < rules.min_duration_minutes) {
      messages.push(
        `This service requires a minimum of ${Math.round(rules.min_duration_minutes / 60)} hours.`
      );
    }

    if (durationMinutes > rules.max_duration_minutes) {
      messages.push(
        `This service has a maximum duration of ${Math.round(rules.max_duration_minutes / 60)} hours.`
      );
    }

    // Check 5: Blocked dates
    const startDate = start.toISOString().split("T")[0];
    if (rules.blocked_dates && rules.blocked_dates.includes(startDate)) {
      messages.push(`This service is not available on ${startDate}.`);
    }

    // Check if any techs are available (simplified check)
    const { data: availableTechs } = await supabase
      .from("employees")
      .select("id")
      .eq("active", true)
      .in("position", ["hvac_tech", "apprentice"])
      .limit(rules.min_techs_required);

    if (!availableTechs || availableTechs.length < rules.min_techs_required) {
      messages.push("No technicians available for this time slot.");
    }

    // Generate suggested times if current slot not available
    const suggestedTimes: Array<{ start: string; end: string; label: string }> = [];
    const isAvailable = messages.length === 0;

    if (!isAvailable && rules.allowed_days_of_week.length > 0) {
      // Suggest next 3 available slots on allowed days
      const suggestionStart = new Date(start);
      let suggestionsFound = 0;

      for (let daysAhead = 1; daysAhead <= 14 && suggestionsFound < 3; daysAhead++) {
        const testDate = new Date(now);
        testDate.setDate(testDate.getDate() + daysAhead);
        const testDayOfWeek = testDate.getDay();

        if (rules.allowed_days_of_week.includes(testDayOfWeek)) {
          // Set to earliest start time
          const [hours, minutes] = rules.earliest_start_time.split(":").map(Number);
          testDate.setHours(hours, minutes, 0, 0);

          const testEnd = new Date(testDate);
          testEnd.setMinutes(testEnd.getMinutes() + (rules.default_duration_minutes || 120));

          suggestedTimes.push({
            start: testDate.toISOString(),
            end: testEnd.toISOString(),
            label: testDate.toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            }),
          });
          suggestionsFound++;
        }
      }
    }

    const responseMessage = isAvailable
      ? "This time slot is available! Fill out the form below to request your appointment."
      : messages.length > 0
      ? messages.join(" ")
      : "This time slot may not be available. Please try a different time or call us.";

    return NextResponse.json({
      available: isAvailable,
      message: responseMessage,
      suggested_times: suggestedTimes,
      service_info: {
        name: serviceCategory.replace("_", " "),
        duration_hours: Math.round((rules.default_duration_minutes || 120) / 60),
        requires_certified_tech: rules.requires_certified_tech,
        min_advance_notice_days: Math.round(rules.min_advance_notice_hours / 24),
      },
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Public availability check error');
    return NextResponse.json(
      {
        available: false,
        message: "Unable to check availability at this time. Please call us at (262) 555-5555.",
        suggested_times: [],
      },
      { status: 500 }
    );
  }
}
