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

  try {
    // Use the database function to get GeoJSON FeatureCollection
    const { data, error } = await supabase.rpc("get_service_area_geojson");

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching service area GeoJSON');
      return NextResponse.json(
        { error: "Failed to fetch service areas" },
        { status: 500 }
      );
    }

    // Return the GeoJSON FeatureCollection
    return NextResponse.json(data || {
      type: "FeatureCollection",
      features: []
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in service areas map endpoint');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
