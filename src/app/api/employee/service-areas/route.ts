import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { logger } from '@/lib/logger';

type Employee = {
  id: string;
  permissions: {
    service_areas_access?: string;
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

  // Check service areas access
  if (
    !employee.permissions?.service_areas_access ||
    employee.permissions.service_areas_access === "none"
  ) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  // Get approved ZIP codes
  const { data: zipCodes, error } = await supabase
    .from("approved_zips")
    .select("*")
    .order("zip_code", { ascending: true });

  if (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching service areas');
    return NextResponse.json(
      { error: "Failed to fetch service areas" },
      { status: 500 }
    );
  }

  return NextResponse.json({ zipCodes: zipCodes || [] });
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

  // Check write access
  if (
    !employee.permissions?.service_areas_access ||
    employee.permissions.service_areas_access === "none" ||
    employee.permissions.service_areas_access === "read"
  ) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  const body = await request.json();
  const { zip_code, city, state, county, notes } = body;

  // Validate required fields
  if (!zip_code) {
    return NextResponse.json(
      { error: "ZIP code is required" },
      { status: 400 }
    );
  }

  // Check if ZIP already exists
  const { data: existingData } = await supabase
    .from("approved_zips")
    .select("id")
    .eq("zip_code", zip_code)
    .single();

  const existing = existingData as { id: string } | null;

  if (existing) {
    return NextResponse.json(
      { error: "ZIP code already exists" },
      { status: 409 }
    );
  }

  // Create ZIP code
  const { data: zipCodeData, error } = await supabase
    .from("approved_zips")
    .insert({
      zip_code,
      city,
      state,
      county,
      notes,
      added_by: employee.id,
    })
    .select()
    .single();

  if (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error creating service area');
    return NextResponse.json(
      { error: "Failed to create service area" },
      { status: 500 }
    );
  }

  return NextResponse.json({ zipCode: zipCodeData });
}

export async function DELETE(request: NextRequest) {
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

  // Check admin access for deletion
  if (
    !employee.permissions?.service_areas_access ||
    employee.permissions.service_areas_access !== "admin"
  ) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "ID is required" }, { status: 400 });
  }

  const { error } = await supabase
    .from("approved_zips")
    .delete()
    .eq("id", id);

  if (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error deleting service area');
    return NextResponse.json(
      { error: "Failed to delete service area" },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
