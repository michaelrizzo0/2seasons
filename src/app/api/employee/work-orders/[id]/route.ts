import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logger } from '@/lib/logger';

type Employee = {
  id: string;
  permissions?: { [key: string]: string };
};

export async function GET(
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
    const { data: workOrder } = await supabase
      .from("work_history")
      .select(
        `
        *,
        customer:customer_id(first_name, last_name, email, phone),
        parts:work_order_parts(*),
        labor:work_order_labor(*),
        photos:work_order_photos(*)
      `
      )
      .eq("id", id)
      .single();

    if (!workOrder) {
      return NextResponse.json({ error: "Work order not found" }, { status: 404 });
    }

    return NextResponse.json({ workOrder });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching work order');
    return NextResponse.json(
      { error: "Failed to fetch work order" },
      { status: 500 }
    );
  }
}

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

  const { data: employeeData } = await supabase
    .from("employees")
    .select("id, permissions")
    .eq("email", session.user.email)
    .single();

  const employee = employeeData as Employee | null;

  if (!employee || employee.permissions?.calendar_access === "none") {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { status, technician_notes, customer_satisfaction_rating, end_time, parts, labor } = body;

    // Update work order
    const { error: updateError } = await supabase
      .from("work_history")
      .update({
        status,
        technician_notes,
        customer_satisfaction_rating,
        end_time,
      })
      .eq("id", id);

    if (updateError) throw updateError;

    // Update parts
    if (parts && parts.length > 0) {
      // Delete existing parts
      await supabase.from("work_order_parts").delete().eq("work_order_id", id);

      // Insert new parts
      const partsToInsert = parts.map((part: any) => ({
        work_order_id: id,
        ...part,
      }));

      await supabase.from("work_order_parts").insert(partsToInsert);
    }

    // Update labor
    if (labor && labor.length > 0) {
      // Delete existing labor
      await supabase.from("work_order_labor").delete().eq("work_order_id", id);

      // Insert new labor
      const laborToInsert = labor.map((entry: any) => ({
        work_order_id: id,
        ...entry,
      }));

      await supabase.from("work_order_labor").insert(laborToInsert);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error updating work order');
    return NextResponse.json(
      { error: "Failed to update work order" },
      { status: 500 }
    );
  }
}
