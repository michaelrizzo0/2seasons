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

  // Check equipment database access (suppliers are part of equipment management)
  if (
    !employee.permissions?.equipment_database_access ||
    employee.permissions.equipment_database_access === "none"
  ) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search") || "";
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");
  const offset = (page - 1) * limit;

  // Build query
  let query = supabase
    .from("suppliers")
    .select("*", { count: "exact" })
    .order("company_name", { ascending: true });

  // Apply search filter if provided
  if (search) {
    query = query.or(
      `company_name.ilike.%${search}%,brand.ilike.%${search}%,salesperson_name.ilike.%${search}%`
    );
  }

  // Pagination
  query = query.range(offset, offset + limit - 1);

  const { data: suppliers, error, count } = await query;

  if (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching suppliers');
    return NextResponse.json(
      { error: "Failed to fetch suppliers" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    suppliers: suppliers || [],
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
    company_name,
    brand,
    salesperson_name,
    salesperson_email,
    salesperson_phone,
    main_phone,
    main_email,
    website,
    address_line1,
    address_line2,
    city,
    state,
    zip,
    payment_terms,
    credit_limit,
    tax_id,
    notes,
  } = body;

  // Validate required fields
  if (!company_name) {
    return NextResponse.json(
      { error: "Company name is required" },
      { status: 400 }
    );
  }

  // Create supplier
  const { data: supplier, error } = await supabase
    .from("suppliers")
    .insert({
      company_name,
      brand,
      salesperson_name,
      salesperson_email,
      salesperson_phone,
      main_phone,
      main_email,
      website,
      address_line1,
      address_line2,
      city,
      state,
      zip,
      payment_terms,
      credit_limit,
      tax_id,
      notes,
    })
    .select()
    .single();

  if (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error creating supplier');
    return NextResponse.json(
      { error: "Failed to create supplier" },
      { status: 500 }
    );
  }

  return NextResponse.json({ supplier });
}
