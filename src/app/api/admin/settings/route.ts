import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getSession } from "@/lib/auth";
import { logger } from '@/lib/logger';

/**
 * GET /api/admin/settings
 * Get company settings (CEO/Manager only)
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

    // Get company settings
    const { data: settings, error } = await supabase
      .from("company_settings")
      .select("*")
      .single();

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching settings');
      return NextResponse.json(
        { error: "Failed to fetch settings" },
        { status: 500 }
      );
    }

    return NextResponse.json(settings);
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Settings fetch error');
    return NextResponse.json(
      { error: error.message || "Failed to fetch settings" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/settings
 * Update company settings (CEO only)
 */
export async function PUT(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();

    // Check if user is CEO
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

    if (employee.position !== "ceo") {
      return NextResponse.json(
        { error: "Unauthorized - CEO access required" },
        { status: 403 }
      );
    }

    const body = await request.json();

    // Validate settings
    if (body.max_booking_advance_days && (body.max_booking_advance_days < 1 || body.max_booking_advance_days > 365)) {
      return NextResponse.json(
        { error: "max_booking_advance_days must be between 1 and 365" },
        { status: 400 }
      );
    }

    if (body.payroll_period_weeks && ![1, 2, 3, 4].includes(body.payroll_period_weeks)) {
      return NextResponse.json(
        { error: "payroll_period_weeks must be 1, 2, 3, or 4" },
        { status: 400 }
      );
    }

    // Update settings
    const { data: settingsData, error } = await supabase
      .from("company_settings")
      .update({
        ...body,
        updated_by: session.employee.id,
        updated_at: new Date().toISOString(),
      })
      .eq("id", body.id)
      .select()
      .single();

    if (error || !settingsData) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error updating settings');
      return NextResponse.json(
        { error: "Failed to update settings" },
        { status: 500 }
      );
    }

    const settings = settingsData as any;

    return NextResponse.json(settings);
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Settings update error');
    return NextResponse.json(
      { error: error.message || "Failed to update settings" },
      { status: 500 }
    );
  }
}
