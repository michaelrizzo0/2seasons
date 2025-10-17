import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logger } from '@/lib/logger';

type Employee = {
  id: string;
  permissions: {
    employee_management_access?: string;
  };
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
    .select("id, permissions")
    .eq("email", session.user.email)
    .single();

  const employee = employeeData as Employee | null;

  if (!employee || employee.permissions?.employee_management_access !== "admin") {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  try {
    const { data: batches } = await supabase
      .from("payroll_export_batches")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    return NextResponse.json({ batches: batches || [] });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching payroll batches');
    return NextResponse.json(
      { error: "Failed to fetch payroll batches" },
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
    .select("id, permissions")
    .eq("email", session.user.email)
    .single();

  const employee = employeeData as Employee | null;

  if (!employee || employee.permissions?.employee_management_access !== "admin") {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { pay_period_start, pay_period_end } = body;

    // Call the database function to prepare payroll export
    const { data: batchId, error } = await supabase.rpc("prepare_payroll_export", {
      p_pay_period_start: pay_period_start,
      p_pay_period_end: pay_period_end,
    });

    if (error) throw error;

    // Get the created batch
    const { data: batch } = await supabase
      .from("payroll_export_batches")
      .select("*")
      .eq("id", batchId)
      .single();

    return NextResponse.json({ batch });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error creating payroll batch');
    return NextResponse.json(
      { error: "Failed to create payroll batch" },
      { status: 500 }
    );
  }
}
