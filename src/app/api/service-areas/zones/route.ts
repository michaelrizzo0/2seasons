import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { logger } from '@/lib/logger';

type Employee = {
  id: string;
  permissions: {
    service_areas_access?: string;
  };
};

// GET - Retrieve all zones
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

  try {
    const { data, error } = await supabase
      .from("service_area_zones")
      .select("*")
      .eq("is_active", true)
      .order("priority", { ascending: false });

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching zones');
      return NextResponse.json(
        { error: "Failed to fetch zones" },
        { status: 500 }
      );
    }

    return NextResponse.json({ zones: data || [] });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in zones GET endpoint');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST - Create a new zone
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

  // Check admin access
  if (
    !employee.permissions?.service_areas_access ||
    employee.permissions.service_areas_access !== "admin"
  ) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const {
      name,
      description,
      zone_type,
      base_fee,
      per_mile_fee,
      minimum_fee,
      distance_tier_1_miles,
      distance_tier_1_fee,
      distance_tier_2_miles,
      distance_tier_2_fee,
      distance_tier_3_miles,
      distance_tier_3_fee,
      priority,
      requires_approval,
      max_daily_jobs,
      is_active,
    } = body;

    // Validate required fields
    if (!name || !zone_type) {
      return NextResponse.json(
        { error: "Name and zone type are required" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("service_area_zones")
      .insert({
        name,
        description,
        zone_type,
        base_fee: base_fee || 0,
        per_mile_fee: per_mile_fee || 0,
        minimum_fee: minimum_fee || 0,
        distance_tier_1_miles: distance_tier_1_miles || 0,
        distance_tier_1_fee: distance_tier_1_fee || 0,
        distance_tier_2_miles: distance_tier_2_miles || 0,
        distance_tier_2_fee: distance_tier_2_fee || 0,
        distance_tier_3_miles: distance_tier_3_miles || 0,
        distance_tier_3_fee: distance_tier_3_fee || 0,
        priority: priority || 1,
        requires_approval: requires_approval || false,
        max_daily_jobs,
        is_active: is_active !== undefined ? is_active : true,
        created_by: employee.id,
        updated_by: employee.id,
      })
      .select()
      .single();

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error creating zone');
      return NextResponse.json(
        { error: "Failed to create zone" },
        { status: 500 }
      );
    }

    return NextResponse.json({ zone: data }, { status: 201 });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in zones POST endpoint');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PUT - Update a zone
export async function PUT(request: NextRequest) {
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

  // Check admin access
  if (
    !employee.permissions?.service_areas_access ||
    employee.permissions.service_areas_access !== "admin"
  ) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { id, ...updateData } = body;

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("service_area_zones")
      .update({
        ...updateData,
        updated_by: employee.id,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error updating zone');
      return NextResponse.json(
        { error: "Failed to update zone" },
        { status: 500 }
      );
    }

    return NextResponse.json({ zone: data });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in zones PUT endpoint');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// DELETE - Delete a zone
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

  // Check admin access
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

  try {
    const { error } = await supabase
      .from("service_area_zones")
      .delete()
      .eq("id", id);

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error deleting zone');
      return NextResponse.json(
        { error: "Failed to delete zone" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in zones DELETE endpoint');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
