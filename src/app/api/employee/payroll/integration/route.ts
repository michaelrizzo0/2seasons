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
    const { data: integration } = await supabase
      .from("payroll_integrations")
      .select("*")
      .eq("is_active", true)
      .single();

    return NextResponse.json({ integration: integration || null });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching payroll integration');
    return NextResponse.json(
      { error: "Failed to fetch payroll integration" },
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
    const { provider, sync_frequency, is_active } = body;

    // Deactivate existing integrations
    await supabase.from("payroll_integrations").update({ is_active: false }).eq("is_active", true);

    // Create new integration
    const { data: integration, error } = await supabase
      .from("payroll_integrations")
      .insert({
        provider,
        sync_frequency,
        is_active,
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ integration });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error creating payroll integration');
    return NextResponse.json(
      { error: "Failed to create payroll integration" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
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
    const { provider, sync_frequency } = body;

    const { data: integration, error } = await supabase
      .from("payroll_integrations")
      .update({
        provider,
        sync_frequency,
      })
      .eq("is_active", true)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ integration });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error updating payroll integration');
    return NextResponse.json(
      { error: "Failed to update payroll integration" },
      { status: 500 }
    );
  }
}
