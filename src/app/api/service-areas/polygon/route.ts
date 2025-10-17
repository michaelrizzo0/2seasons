import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { logger } from '@/lib/logger';

type Employee = {
  id: string;
  permissions: {
    service_areas_access?: string;
  };
};

// GET - Retrieve all polygons or a specific polygon by ID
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

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  try {
    if (id) {
      // Get specific polygon
      const { data, error } = await supabase
        .from("service_area_polygons")
        .select("*, zone:service_area_zones(*)")
        .eq("id", id)
        .single();

      if (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching polygon');
        return NextResponse.json(
          { error: "Failed to fetch polygon" },
          { status: 500 }
        );
      }

      return NextResponse.json({ polygon: data });
    } else {
      // Get all polygons
      const { data, error } = await supabase
        .from("service_area_polygons")
        .select("*, zone:service_area_zones(*)")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching polygons');
        return NextResponse.json(
          { error: "Failed to fetch polygons" },
          { status: 500 }
        );
      }

      return NextResponse.json({ polygons: data || [] });
    }
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in polygon GET endpoint');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST - Create or update a polygon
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

  try {
    const body = await request.json();
    const {
      id,
      name,
      description,
      geojson,
      zone_id,
      fill_color,
      fill_opacity,
      stroke_color,
      stroke_width,
      stroke_opacity,
    } = body;

    // Validate required fields
    if (!name || !geojson || !geojson.geometry) {
      return NextResponse.json(
        { error: "Name and GeoJSON geometry are required" },
        { status: 400 }
      );
    }

    // Extract coordinates from GeoJSON
    const coordinates = geojson.geometry.coordinates;

    // Convert GeoJSON polygon to PostGIS format
    // GeoJSON format: [[[lng, lat], [lng, lat], ...]]
    // PostGIS format: ((lng lat, lng lat, ...))
    const geometryWKT = coordinates[0]
      .map((coord: number[]) => `${coord[0]} ${coord[1]}`)
      .join(", ");

    if (id) {
      // Update existing polygon
      const { data, error } = await supabase
        .from("service_area_polygons")
        .update({
          name,
          description,
          geojson,
          geometry: `SRID=4326;POLYGON((${geometryWKT}))`,
          zone_id,
          fill_color,
          fill_opacity,
          stroke_color,
          stroke_width,
          stroke_opacity,
          updated_by: employee.id,
        })
        .eq("id", id)
        .select()
        .single();

      if (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Error updating polygon');
        return NextResponse.json(
          { error: "Failed to update polygon" },
          { status: 500 }
        );
      }

      return NextResponse.json({ polygon: data });
    } else {
      // Create new polygon
      const { data, error } = await supabase
        .from("service_area_polygons")
        .insert({
          name,
          description,
          geojson,
          geometry: `SRID=4326;POLYGON((${geometryWKT}))`,
          zone_id,
          fill_color,
          fill_opacity,
          stroke_color,
          stroke_width,
          stroke_opacity,
          created_by: employee.id,
          updated_by: employee.id,
        })
        .select()
        .single();

      if (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Error creating polygon');
        return NextResponse.json(
          { error: "Failed to create polygon" },
          { status: 500 }
        );
      }

      return NextResponse.json({ polygon: data }, { status: 201 });
    }
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in polygon POST endpoint');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// DELETE - Delete a polygon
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

  try {
    const { error } = await supabase
      .from("service_area_polygons")
      .delete()
      .eq("id", id);

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error deleting polygon');
      return NextResponse.json(
        { error: "Failed to delete polygon" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in polygon DELETE endpoint');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
