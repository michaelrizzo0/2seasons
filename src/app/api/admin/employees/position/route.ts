import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getSession } from "@/lib/auth";
import { logger } from '@/lib/logger';

/**
 * POST /api/admin/employees/position
 * Change an employee's position (promote, demote, etc.)
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();

    // Check if user is CEO or Manager
    const { data: currentUserData, error: userError } = await supabase
      .from("employees")
      .select("position, first_name, last_name")
      .eq("id", session.employee.id)
      .single();

    if (userError || !currentUserData) {
      return NextResponse.json(
        { error: "Employee not found" },
        { status: 404 }
      );
    }

    const currentUser = currentUserData as any;

    if (!["ceo", "manager"].includes(currentUser.position)) {
      return NextResponse.json(
        { error: "Unauthorized - CEO or Manager access required" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      employee_id,
      new_position,
      change_type,
      reason,
      notes,
      effective_date,
      new_hourly_rate,
    } = body;

    // Validate required fields
    if (!employee_id || !new_position || !change_type) {
      return NextResponse.json(
        { error: "employee_id, new_position, and change_type are required" },
        { status: 400 }
      );
    }

    // Validate position
    const validPositions = ["ceo", "manager", "dispatcher", "hvac_tech", "apprentice"];
    if (!validPositions.includes(new_position)) {
      return NextResponse.json(
        { error: `new_position must be one of: ${validPositions.join(", ")}` },
        { status: 400 }
      );
    }

    // Validate change type
    const validChangeTypes = ["promotion", "demotion", "lateral_move", "initial_hire"];
    if (!validChangeTypes.includes(change_type)) {
      return NextResponse.json(
        { error: `change_type must be one of: ${validChangeTypes.join(", ")}` },
        { status: 400 }
      );
    }

    // Get current employee data
    const { data: targetEmployeeData, error: empError } = await supabase
      .from("employees")
      .select("position, hourly_rate, first_name, last_name")
      .eq("id", employee_id)
      .single();

    if (empError || !targetEmployeeData) {
      return NextResponse.json(
        { error: "Employee not found" },
        { status: 404 }
      );
    }

    const targetEmployee = targetEmployeeData as any;

    // Start transaction-like operations
    // 1. Create position change history record
    const { error: historyError } = await supabase
      .from("position_change_history")
      .insert({
        employee_id,
        old_position: targetEmployee.position,
        new_position,
        change_type,
        reason: reason || null,
        notes: notes || null,
        effective_date: effective_date || new Date().toISOString().split("T")[0],
        old_hourly_rate: targetEmployee.hourly_rate,
        new_hourly_rate: new_hourly_rate || targetEmployee.hourly_rate,
        changed_by: session.employee.id,
      });

    if (historyError) {
      logger.error({ data: historyError }, 'Error creating history record');
      return NextResponse.json(
        { error: "Failed to record position change" },
        { status: 500 }
      );
    }

    // 2. Update employee record
    const updateData: any = {
      position: new_position,
    };

    if (new_hourly_rate) {
      updateData.hourly_rate = new_hourly_rate;
    }

    const { data: updatedEmployeeData, error: updateError } = await supabase
      .from("employees")
      .update(updateData)
      .eq("id", employee_id)
      .select()
      .single();

    if (updateError || !updatedEmployeeData) {
      logger.error({ data: updateError }, 'Error updating employee');
      return NextResponse.json(
        { error: "Failed to update employee position" },
        { status: 500 }
      );
    }

    const updatedEmployee = updatedEmployeeData as any;

    return NextResponse.json({
      success: true,
      employee: updatedEmployee,
      message: `${targetEmployee.first_name} ${targetEmployee.last_name} has been ${change_type === "promotion" ? "promoted" : "updated"} to ${new_position}`,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Position change error');
    return NextResponse.json(
      { error: error.message || "Failed to change position" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/admin/employees/position
 * Get position change history
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();

    // Check if user is CEO or Manager
    const { data: employeeData, error: empError } = await supabase
      .from("employees")
      .select("position")
      .eq("id", session.employee.id)
      .single();

    if (empError || !employeeData) {
      return NextResponse.json(
        { error: "Employee not found" },
        { status: 404 }
      );
    }

    const employee = employeeData as any;

    if (!["ceo", "manager"].includes(employee.position)) {
      return NextResponse.json(
        { error: "Unauthorized - CEO or Manager access required" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const employee_id = searchParams.get("employee_id");

    let query = supabase
      .from("position_change_history")
      .select(`
        *,
        employee:employees!position_change_history_employee_id_fkey(id, first_name, last_name, email),
        changed_by_user:employees!position_change_history_changed_by_fkey(id, first_name, last_name)
      `)
      .order("effective_date", { ascending: false });

    if (employee_id) {
      query = query.eq("employee_id", employee_id);
    }

    const { data: history, error } = await query.limit(100);

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching history');
      return NextResponse.json(
        { error: "Failed to fetch position history" },
        { status: 500 }
      );
    }

    return NextResponse.json(history);
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'History fetch error');
    return NextResponse.json(
      { error: error.message || "Failed to fetch history" },
      { status: 500 }
    );
  }
}
