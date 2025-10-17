import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getSession } from "@/lib/auth";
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
  max_techs_allowed: number;
  default_duration_minutes?: number;
  requires_certified_tech: boolean;
  prep_time_minutes: number;
  cleanup_time_minutes: number;
  travel_time_minutes: number;
}

/**
 * GET /api/employee/availability
 *
 * Calculate technician availability for a given service and time range
 *
 * Query params:
 * - service_category: string (required)
 * - start: ISO date string (required)
 * - end: ISO date string (required)
 * - tech_ids: comma-separated UUIDs (optional - if not provided, finds available techs)
 *
 * Returns:
 * - available: boolean
 * - conflicts: array of conflict reasons
 * - available_techs: array of tech IDs that are available
 * - suggested_times: array of alternative time slots
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const serviceCategory = searchParams.get("service_category");
    const startStr = searchParams.get("start");
    const endStr = searchParams.get("end");
    const techIdsStr = searchParams.get("tech_ids");

    if (!serviceCategory || !startStr || !endStr) {
      return NextResponse.json(
        { error: "service_category, start, and end are required" },
        { status: 400 }
      );
    }

    const start = new Date(startStr);
    const end = new Date(endStr);
    const requestedTechIds = techIdsStr ? techIdsStr.split(",") : [];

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
        { error: "No scheduling rules found for this service" },
        { status: 404 }
      );
    }

    // Type assertion after null check
    const rules = rulesData as unknown as SchedulingRules;
    const conflicts: string[] = [];
    const availableTechIds: string[] = [];

    // Check 1: Booking window constraints
    const now = new Date();
    const hoursUntilStart = (start.getTime() - now.getTime()) / (1000 * 60 * 60);
    const daysUntilStart = hoursUntilStart / 24;

    if (hoursUntilStart < rules.min_advance_notice_hours) {
      conflicts.push(
        `Minimum advance notice is ${rules.min_advance_notice_hours} hours (${Math.round(rules.min_advance_notice_hours / 24)} days)`
      );
    }

    if (daysUntilStart > rules.max_booking_days) {
      conflicts.push(
        `Cannot book more than ${rules.max_booking_days} days in advance`
      );
    }

    // Check 2: Day of week constraints
    const dayOfWeek = start.getDay();
    if (!rules.allowed_days_of_week.includes(dayOfWeek)) {
      const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
      const allowedDays = rules.allowed_days_of_week.map((d: number) => dayNames[d]).join(", ");
      conflicts.push(
        `Service is only available on: ${allowedDays}`
      );
    }

    // Check 3: Time of day constraints
    const startTime = start.toTimeString().substring(0, 8);
    const endTime = end.toTimeString().substring(0, 8);

    if (startTime < rules.earliest_start_time) {
      conflicts.push(
        `Service cannot start before ${rules.earliest_start_time}`
      );
    }

    if (endTime > rules.latest_end_time) {
      conflicts.push(
        `Service must end by ${rules.latest_end_time}`
      );
    }

    // Check 4: Duration constraints
    const durationMinutes = (end.getTime() - start.getTime()) / (1000 * 60);

    if (durationMinutes < rules.min_duration_minutes) {
      conflicts.push(
        `Service requires at least ${rules.min_duration_minutes} minutes (${Math.round(rules.min_duration_minutes / 60)} hours)`
      );
    }

    if (durationMinutes > rules.max_duration_minutes) {
      conflicts.push(
        `Service cannot exceed ${rules.max_duration_minutes} minutes (${Math.round(rules.max_duration_minutes / 60)} hours)`
      );
    }

    // Check 5: Blocked dates
    const startDate = start.toISOString().split("T")[0];
    if (rules.blocked_dates && rules.blocked_dates.includes(startDate)) {
      conflicts.push(`Service is not available on ${startDate}`);
    }

    // Get all active technicians
    const { data: allTechsData } = await supabase
      .from("employees")
      .select("id, first_name, last_name")
      .eq("active", true)
      .in("position", ["hvac_tech", "apprentice"]);

    const allTechs = (allTechsData || []) as unknown as Array<{ id: string; first_name: string; last_name: string }>;
    const techsToCheck = requestedTechIds.length > 0 ? requestedTechIds : allTechs.map(t => t.id);

    // Check each technician's availability
    for (const techId of techsToCheck) {
      const techConflicts: string[] = [];

      // Check 6: Certification requirements
      if (rules.requires_certified_tech) {
        const { data: certData } = await supabase
          .from("employee_service_certifications")
          .select("*")
          .eq("employee_id", techId)
          .eq("service_category", serviceCategory)
          .eq("is_active", true)
          .single();

        if (!certData) {
          techConflicts.push("Not certified for this service");
          continue;
        }

        const cert = certData as any;

        // Check certification expiration
        if (cert.expiration_date) {
          const expDate = new Date(cert.expiration_date);
          if (expDate < start) {
            techConflicts.push("Certification expired");
            continue;
          }
        }
      }

      // Check 7: Employee work schedule
      const { data: scheduleData } = await supabase
        .from("employee_schedules")
        .select("*")
        .eq("employee_id", techId)
        .eq("day_of_week", dayOfWeek)
        .eq("is_available", true)
        .single();

      if (!scheduleData) {
        techConflicts.push("Not scheduled to work on this day");
        continue;
      }

      const schedule = scheduleData as any;

      // Check if appointment time falls within work hours
      if (startTime < schedule.start_time || endTime > schedule.end_time) {
        techConflicts.push(
          `Work hours are ${schedule.start_time} - ${schedule.end_time}`
        );
        continue;
      }

      // Check if appointment conflicts with break time
      if (schedule.break_start_time && schedule.break_end_time) {
        if (
          (startTime >= schedule.break_start_time && startTime < schedule.break_end_time) ||
          (endTime > schedule.break_start_time && endTime <= schedule.break_end_time) ||
          (startTime <= schedule.break_start_time && endTime >= schedule.break_end_time)
        ) {
          techConflicts.push(
            `Conflicts with break time (${schedule.break_start_time} - ${schedule.break_end_time})`
          );
          continue;
        }
      }

      // Check 8: Time off requests
      const { data: timeOff } = await supabase
        .from("employee_time_off")
        .select("*")
        .eq("employee_id", techId)
        .eq("status", "approved")
        .lte("start_date", startDate)
        .gte("end_date", startDate);

      if (timeOff && timeOff.length > 0) {
        techConflicts.push("Tech has approved time off");
        continue;
      }

      // Check 9: Existing bookings with buffer time
      const bufferStart = new Date(start);
      bufferStart.setMinutes(
        bufferStart.getMinutes() - rules.travel_time_minutes - rules.prep_time_minutes
      );

      const bufferEnd = new Date(end);
      bufferEnd.setMinutes(
        bufferEnd.getMinutes() + rules.cleanup_time_minutes + rules.travel_time_minutes
      );

      const { data: existingBookings } = await supabase
        .from("bookings")
        .select("id, scheduled_start, scheduled_end, service_category")
        .contains("tech_ids", [techId])
        .gte("scheduled_end", bufferStart.toISOString())
        .lte("scheduled_start", bufferEnd.toISOString())
        .neq("status", "cancelled");

      if (existingBookings && existingBookings.length > 0) {
        techConflicts.push(
          `Has ${existingBookings.length} conflicting booking(s) (including buffer time)`
        );
        continue;
      }

      // If we made it here, tech is available!
      if (techConflicts.length === 0) {
        availableTechIds.push(techId);
      }
    }

    // Check minimum techs requirement
    if (availableTechIds.length < rules.min_techs_required) {
      conflicts.push(
        `Service requires ${rules.min_techs_required} technician(s), but only ${availableTechIds.length} available`
      );
    }

    // Generate suggested times if current slot not available
    const suggestedTimes: Array<{ start: string; end: string }> = [];
    const isAvailable = conflicts.length === 0 && availableTechIds.length >= rules.min_techs_required;

    if (!isAvailable) {
      // Suggest next 3 available slots
      const suggestionStart = new Date(start);
      suggestionStart.setHours(suggestionStart.getHours() + 1);

      for (let i = 0; i < 10; i++) {
        const testStart = new Date(suggestionStart);
        testStart.setHours(testStart.getHours() + i);

        const testEnd = new Date(testStart);
        testEnd.setMinutes(testEnd.getMinutes() + durationMinutes);

        // Recursively check this slot (simplified - would need to prevent infinite loop)
        const testDayOfWeek = testStart.getDay();
        if (
          rules.allowed_days_of_week.includes(testDayOfWeek) &&
          testStart.toTimeString().substring(0, 8) >= rules.earliest_start_time &&
          testEnd.toTimeString().substring(0, 8) <= rules.latest_end_time &&
          suggestedTimes.length < 3
        ) {
          suggestedTimes.push({
            start: testStart.toISOString(),
            end: testEnd.toISOString(),
          });
        }
      }
    }

    return NextResponse.json({
      available: isAvailable,
      conflicts,
      available_techs: availableTechIds,
      suggested_times: suggestedTimes,
      rules: {
        min_techs_required: rules.min_techs_required,
        max_techs_allowed: rules.max_techs_allowed,
        default_duration_minutes: rules.default_duration_minutes,
        requires_certified_tech: rules.requires_certified_tech,
      },
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Availability check error');
    return NextResponse.json(
      { error: error.message || "Failed to check availability" },
      { status: 500 }
    );
  }
}
