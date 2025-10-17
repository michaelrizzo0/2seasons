import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { logger } from '@/lib/logger';

type Employee = {
  id: string;
  permissions: {
    equipment_database_access?: string;
  };
};

export async function GET(request: NextRequest) {
  const supabase = await createClient();

  // Check if user is authenticated
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Get employee record and check permissions
  const { data: employeeData } = await supabase
    .from("employees")
    .select("id, permissions")
    .eq("email", session.user.email)
    .single();

  const employee = employeeData as Employee | null;

  if (!employee) {
    return NextResponse.json({ error: "Employee not found" }, { status: 404 });
  }

  // Check equipment database access
  if (
    !employee.permissions?.equipment_database_access ||
    employee.permissions.equipment_database_access === "none"
  ) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search") || "";
  const type = searchParams.get("type") || "";
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");
  const offset = (page - 1) * limit;

  // Build query - use customer_equipment table which has the seeded data
  let query = supabase
    .from("customer_equipment")
    .select(`
      *,
      customer:customers(first_name, last_name)
    `, { count: "exact" })
    .order("installation_date", { ascending: false });

  // Apply type filter if provided
  if (type && type !== "all") {
    query = query.eq("equipment_type", type);
  }

  // Apply search filter if provided
  if (search) {
    query = query.or(
      `brand.ilike.%${search}%,model_number.ilike.%${search}%,serial_number.ilike.%${search}%`
    );
  }

  // Pagination
  query = query.range(offset, offset + limit - 1);

  const { data: equipment, error, count } = await query;

  if (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching equipment');
    return NextResponse.json(
      { error: "Failed to fetch equipment" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    equipment: equipment || [],
    total: count || 0,
    page,
    limit,
  });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();

  // Check if user is authenticated
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Get employee record and check permissions
  const { data: employeeData } = await supabase
    .from("employees")
    .select("id, permissions")
    .eq("email", session.user.email)
    .single();

  const employee = employeeData as Employee | null;

  if (!employee) {
    return NextResponse.json({ error: "Employee not found" }, { status: 404 });
  }

  // Check equipment database write access
  if (
    !employee.permissions?.equipment_database_access ||
    employee.permissions.equipment_database_access === "none" ||
    employee.permissions.equipment_database_access === "read"
  ) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  const body = await request.json();
  const {
    equipment_type,
    brand,
    model_number,
    serial_number,
    customer_id,
    installation_date,
    warranty_end,
    warranty_start,
    notes,
  } = body;

  // Validate required fields
  if (!equipment_type || !brand || !model_number) {
    return NextResponse.json(
      { error: "Equipment type, brand, and model number are required" },
      { status: 400 }
    );
  }

  // Create equipment in customer_equipment table
  const { data: equipment, error } = await supabase
    .from("customer_equipment")
    .insert({
      equipment_type,
      brand,
      model_number,
      serial_number,
      customer_id: customer_id || null,
      installation_date: installation_date || null,
      warranty_start: warranty_start || installation_date || null,
      warranty_end: warranty_end || null,
      notes,
    })
    .select()
    .single();

  if (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error creating equipment');
    return NextResponse.json(
      { error: "Failed to create equipment" },
      { status: 500 }
    );
  }

  return NextResponse.json({ equipment });
}
