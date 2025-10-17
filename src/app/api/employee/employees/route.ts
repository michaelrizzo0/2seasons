import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logger } from '@/lib/logger';

/**
 * GET /api/employee/employees
 * List all employees (with filters and search)
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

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

    // Get query parameters for filtering
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search");
    const position = searchParams.get("position");
    const employment_type = searchParams.get("employment_type");

    // Build query
    let query = supabase
      .from("employees")
      .select(`
        *,
        manager:employees!employees_manager_id_fkey(id, first_name, last_name),
        technician:employees!employees_technician_id_fkey(id, first_name, last_name)
      `)
      .order("first_name", { ascending: true });

    // Apply filters
    if (position) {
      query = query.eq("position", position);
    }

    if (employment_type) {
      query = query.eq("employment_type", employment_type);
    }

    const { data: employees, error } = await query;

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching employees');
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Apply search filter in memory (for name, email, phone)
    let filteredEmployees = employees || [];

    if (search) {
      const searchLower = search.toLowerCase();
      filteredEmployees = filteredEmployees.filter((emp: any) => {
        const fullName = `${emp.first_name} ${emp.last_name}`.toLowerCase();
        const email = (emp.email || "").toLowerCase();
        const phone = (emp.phone || "").toLowerCase();
        return (
          fullName.includes(searchLower) ||
          email.includes(searchLower) ||
          phone.includes(searchLower)
        );
      });
    }

    return NextResponse.json(filteredEmployees);
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in GET /api/employee/employees');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
