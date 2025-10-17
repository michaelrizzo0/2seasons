import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logger } from '@/lib/logger';

type Employee = {
  id: string;
  permissions?: { [key: string]: string };
};

export async function GET(request: NextRequest) {
  const supabase = await createClient();

  // Verify authentication
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Get employee and check permissions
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
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const status = searchParams.get("status");
    const search = searchParams.get("search");

    const offset = (page - 1) * limit;

    let query = supabase
      .from("work_history")
      .select(
        `
        *,
        customer:customer_id(first_name, last_name, email, phone)
      `,
        { count: "exact" }
      );

    if (status) {
      query = query.eq("status", status);
    }

    if (search) {
      query = query.or(`job_number.ilike.%${search}%,customer.first_name.ilike.%${search}%,customer.last_name.ilike.%${search}%`);
    }

    const { data: workOrders, count } = await query
      .order("start_time", { ascending: false })
      .range(offset, offset + limit - 1);

    return NextResponse.json({
      workOrders: workOrders || [],
      total: count || 0,
      page,
      limit,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching work orders');
    return NextResponse.json(
      { error: "Failed to fetch work orders" },
      { status: 500 }
    );
  }
}
