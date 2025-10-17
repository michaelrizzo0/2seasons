import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logger } from '@/lib/logger';

type TimeEntry = {
  clock_in: string;
};

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const { id } = await context.params;

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { action, break_duration_minutes } = body;

    if (action === "clock_out") {
      const clockOut = new Date();

      // Get the time entry
      const { data: entryData } = await supabase
        .from("time_entries")
        .select("clock_in")
        .eq("id", id)
        .single();

      const entry = entryData as TimeEntry | null;

      if (!entry) {
        return NextResponse.json({ error: "Time entry not found" }, { status: 404 });
      }

      // Calculate hours worked
      const clockIn = new Date(entry.clock_in);
      const diffMs = clockOut.getTime() - clockIn.getTime();
      const diffHours = diffMs / (1000 * 60 * 60);
      const breakHours = (break_duration_minutes || 0) / 60;
      const hoursWorked = diffHours - breakHours;

      // Update time entry
      const { error } = await supabase
        .from("time_entries")
        .update({
          clock_out: clockOut.toISOString(),
          break_duration_minutes: break_duration_minutes || 0,
          hours_worked: hoursWorked,
        })
        .eq("id", id);

      if (error) throw error;

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error updating time entry');
    return NextResponse.json(
      { error: "Failed to update time entry" },
      { status: 500 }
    );
  }
}
