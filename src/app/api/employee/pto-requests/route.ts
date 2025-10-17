import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logger } from '@/lib/logger';

type Employee = {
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
    const { data: requests } = await supabase
      .from("pto_requests")
      .select("*")
      .eq("employee_id", employee.id)
      .order("created_at", { ascending: false });

    return NextResponse.json({ requests: requests || [] });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching PTO requests');
    return NextResponse.json(
      { error: "Failed to fetch PTO requests" },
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
    const { request_type, start_date, end_date, hours_requested, reason } = body;

    // Create PTO request
    const { data: ptoRequest, error } = await supabase
      .from("pto_requests")
      .insert({
        employee_id: employee.id,
        request_type,
        start_date,
        end_date,
        hours_requested,
        reason,
        status: "pending",
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ request: ptoRequest });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error creating PTO request');
    return NextResponse.json(
      { error: "Failed to create PTO request" },
      { status: 500 }
    );
  }
}
