import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logger } from '@/lib/logger';

/**
 * GET /api/employee/employees/[id]
 * Get detailed employee profile with stats
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { id } = await params;

    // Verify employee authentication
    const {
      data: { session },
      error: authError,
    } = await supabase.auth.getSession();

    if (authError || !session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get employee details
    const { data: employee, error: empError } = await supabase
      .from("employees")
      .select(`
        *,
        manager:employees!employees_manager_id_fkey(id, first_name, last_name, email, phone),
        technician:employees!employees_technician_id_fkey(id, first_name, last_name, email, phone)
      `)
      .eq("id", id)
      .single();

    if (empError || !employee) {
      return NextResponse.json(
        { error: "Employee not found" },
        { status: 404 }
      );
    }

    // Get time entries for the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const { data: timeEntries, error: timeError } = await supabase
      .from("time_entries")
      .select("*")
      .eq("employee_id", id)
      .gte("date", thirtyDaysAgo.toISOString().split("T")[0])
      .order("date", { ascending: false });

    // Get work orders assigned to this employee (if technician)
    let workOrders = [];
    if (employee.position === "hvac_tech" || employee.position === "apprentice") {
      const { data: wo, error: woError } = await supabase
        .from("work_orders")
        .select(`
          id,
          status,
          service_type,
          scheduled_date,
          total_amount,
          customer:customers(id, first_name, last_name)
        `)
        .eq("technician_id", id)
        .order("scheduled_date", { ascending: false })
        .limit(20);

      if (!woError && wo) {
        workOrders = wo;
      }
    }

    // Get PTO requests
    const { data: ptoRequests, error: ptoError } = await supabase
      .from("pto_requests")
      .select("*")
      .eq("employee_id", id)
      .order("start_date", { ascending: false })
      .limit(10);

    // Get position change history
    const { data: positionHistory, error: historyError } = await supabase
      .from("position_change_history")
      .select(`
        *,
        changed_by_user:employees!position_change_history_changed_by_fkey(id, first_name, last_name)
      `)
      .eq("employee_id", id)
      .order("effective_date", { ascending: false })
      .limit(10);

    // Calculate stats
    const totalHoursWorked = timeEntries?.reduce((sum: number, entry: any) => {
      const hours = entry.hours_worked || 0;
      return sum + hours;
    }, 0) || 0;

    const completedJobs = workOrders.filter((wo: any) => wo.status === "completed").length;
    const totalRevenue = workOrders
      .filter((wo: any) => wo.status === "completed")
      .reduce((sum: number, wo: any) => sum + (wo.total_amount || 0), 0);

    // Build response
    const response = {
      ...employee,
      stats: {
        total_hours_worked_30_days: totalHoursWorked,
        completed_jobs: completedJobs,
        total_revenue: totalRevenue,
        pending_pto_requests: ptoRequests?.filter((req: any) => req.status === "pending").length || 0,
      },
      time_entries: timeEntries || [],
      work_orders: workOrders,
      pto_requests: ptoRequests || [],
      position_history: positionHistory || [],
    };

    return NextResponse.json(response);
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in GET /api/employee/employees/[id]');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/employee/employees/[id]
 * Update employee details (limited fields for self-service, more for managers)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { id } = await params;

    // Verify employee authentication
    const {
      data: { session },
      error: authError,
    } = await supabase.auth.getSession();

    if (authError || !session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get current employee to check permissions
    const { data: currentEmployee, error: empError } = await supabase
      .from("employees")
      .select("id, position")
      .eq("email", session.user.email)
      .single();

    if (empError || !currentEmployee) {
      return NextResponse.json(
        { error: "Employee not found" },
        { status: 404 }
      );
    }

    const body = await request.json();

    // Check if employee is updating themselves or if they're a manager
    const isSelf = currentEmployee.id === id;
    const isManager = ["ceo", "manager"].includes(currentEmployee.position);

    // Define allowed fields based on permissions
    const allowedSelfFields = ["phone", "profile_picture_url", "emergency_contact_name", "emergency_contact_phone"];
    const allowedManagerFields = [
      "first_name",
      "last_name",
      "phone",
      "position",
      "employment_type",
      "hourly_rate",
      "salary",
      "manager_id",
      "hire_date",
      "termination_date",
      "profile_picture_url",
      "emergency_contact_name",
      "emergency_contact_phone",
      "address",
      "city",
      "state",
      "zip_code",
    ];

    const allowedFields = isManager ? allowedManagerFields : (isSelf ? allowedSelfFields : []);

    if (allowedFields.length === 0) {
      return NextResponse.json(
        { error: "You don't have permission to update this employee" },
        { status: 403 }
      );
    }

    // Filter body to only allowed fields
    const updateData: any = {};
    for (const field of allowedFields) {
      if (field in body) {
        updateData[field] = body[field];
      }
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: "No valid fields to update" },
        { status: 400 }
      );
    }

    // Update employee
    const { data: updatedEmployee, error: updateError } = await supabase
      .from("employees")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (updateError) {
      logger.error({ data: updateError }, 'Error updating employee');
      return NextResponse.json(
        { error: updateError.message },
        { status: 500 }
      );
    }

    return NextResponse.json(updatedEmployee);
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in PATCH /api/employee/employees/[id]');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
