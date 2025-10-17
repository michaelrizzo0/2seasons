import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logger } from '@/lib/logger';

type Employee = {
  id: string;
};

type ActiveEntry = {
  id: string;
};

export async function GET(request: NextRequest) {
  const supabase = await createClient();

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: employeeData } = await supabase
    .from("employees")
    .select("id")
    .eq("email", session.user.email)
    .single();

  const employee = employeeData as Employee | null;

  if (!employee) {
    return NextResponse.json({ error: "Employee not found" }, { status: 404 });
  }

  try {
    const { data: entries } = await supabase
      .from("time_entries")
      .select("*")
      .eq("employee_id", employee.id)
      .order("clock_in", { ascending: false })
      .limit(30);

    return NextResponse.json({ entries: entries || [] });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching time entries');
    return NextResponse.json(
      { error: "Failed to fetch time entries" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: employeeData } = await supabase
    .from("employees")
    .select("id")
    .eq("email", session.user.email)
    .single();

  const employee = employeeData as Employee | null;

  if (!employee) {
    return NextResponse.json({ error: "Employee not found" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const { action } = body;

    if (action === "clock_in") {
      // Check if already clocked in
      const { data: activeEntryData } = await supabase
        .from("time_entries")
        .select("id")
        .eq("employee_id", employee.id)
        .is("clock_out", null)
        .single();

      const activeEntry = activeEntryData as ActiveEntry | null;

      if (activeEntry) {
        return NextResponse.json(
          { error: "Already clocked in" },
          { status: 400 }
        );
      }

      // Create new time entry
      const { data: entry, error } = await supabase
        .from("time_entries")
        .insert({
          employee_id: employee.id,
          clock_in: new Date().toISOString(),
          status: "pending",
        })
        .select()
        .single();

      if (error) throw error;

      return NextResponse.json({ entry });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error creating time entry');
    return NextResponse.json(
      { error: "Failed to create time entry" },
      { status: 500 }
    );
  }
}
