import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getSession } from "@/lib/auth";
import { logger } from '@/lib/logger';

/**
 * POST /api/admin/employees/relationships
 * Set up manager-subordinate relationships
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();

    // Check if user is CEO or Manager
    const { data: currentUserData, error: userError } = await supabase
      .from("employees")
      .select("position")
      .eq("id", session.employee.id)
      .single();

    if (userError || !currentUserData) {
      return NextResponse.json(
        { error: "Employee not found" },
        { status: 404 }
      );
    }

    const currentUser = currentUserData as any;

    if (!["ceo", "manager"].includes(currentUser.position)) {
      return NextResponse.json(
        { error: "Unauthorized - CEO or Manager access required" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { manager_id, employee_id, relationship_type, effective_from } = body;

    // Validate required fields
    if (!manager_id || !employee_id) {
      return NextResponse.json(
        { error: "manager_id and employee_id are required" },
        { status: 400 }
      );
    }

    // Prevent self-management
    if (manager_id === employee_id) {
      return NextResponse.json(
        { error: "An employee cannot manage themselves" },
        { status: 400 }
      );
    }

    // Validate relationship type
    const validTypes = ["direct_report", "indirect_report", "team_member"];
    const type = relationship_type || "direct_report";
    if (!validTypes.includes(type)) {
      return NextResponse.json(
        { error: `relationship_type must be one of: ${validTypes.join(", ")}` },
        { status: 400 }
      );
    }

    // End any existing active relationships for this employee
    await supabase
      .from("employee_relationships")
      .update({ effective_to: new Date().toISOString().split("T")[0] })
      .eq("employee_id", employee_id)
      .is("effective_to", null);

    // Create new relationship
    const { data: relationshipData, error: relError } = await supabase
      .from("employee_relationships")
      .insert({
        manager_id,
        employee_id,
        relationship_type: type,
        effective_from: effective_from || new Date().toISOString().split("T")[0],
        created_by: session.employee.id,
      })
      .select(`
        *,
        manager:employees!employee_relationships_manager_id_fkey(id, first_name, last_name, position),
        employee:employees!employee_relationships_employee_id_fkey(id, first_name, last_name, position)
      `)
      .single();

    if (relError || !relationshipData) {
      logger.error({ data: relError }, 'Error creating relationship');
      return NextResponse.json(
        { error: "Failed to create relationship" },
        { status: 500 }
      );
    }

    const relationship = relationshipData as any;

    return NextResponse.json({
      success: true,
      relationship,
      message: "Manager-subordinate relationship established successfully",
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Relationship creation error');
    return NextResponse.json(
      { error: error.message || "Failed to create relationship" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/admin/employees/relationships
 * Get all active manager-subordinate relationships
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();

    const { searchParams } = new URL(request.url);
    const manager_id = searchParams.get("manager_id");
    const employee_id = searchParams.get("employee_id");

    let query = supabase
      .from("employee_relationships")
      .select(`
        *,
        manager:employees!employee_relationships_manager_id_fkey(id, first_name, last_name, position, email),
        employee:employees!employee_relationships_employee_id_fkey(id, first_name, last_name, position, email)
      `)
      .or("effective_to.is.null,effective_to.gt." + new Date().toISOString().split("T")[0]);

    if (manager_id) {
      query = query.eq("manager_id", manager_id);
    }

    if (employee_id) {
      query = query.eq("employee_id", employee_id);
    }

    const { data: relationships, error } = await query;

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching relationships');
      return NextResponse.json(
        { error: "Failed to fetch relationships" },
        { status: 500 }
      );
    }

    return NextResponse.json(relationships);
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Relationships fetch error');
    return NextResponse.json(
      { error: error.message || "Failed to fetch relationships" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/employees/relationships
 * End a manager-subordinate relationship
 */
export async function DELETE(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();

    // Check if user is CEO or Manager
    const { data: currentUserData, error: userError } = await supabase
      .from("employees")
      .select("position")
      .eq("id", session.employee.id)
      .single();

    if (userError || !currentUserData) {
      return NextResponse.json(
        { error: "Employee not found" },
        { status: 404 }
      );
    }

    const currentUser = currentUserData as any;

    if (!["ceo", "manager"].includes(currentUser.position)) {
      return NextResponse.json(
        { error: "Unauthorized - CEO or Manager access required" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const relationship_id = searchParams.get("id");

    if (!relationship_id) {
      return NextResponse.json(
        { error: "relationship id is required" },
        { status: 400 }
      );
    }

    // End the relationship
    const { error } = await supabase
      .from("employee_relationships")
      .update({ effective_to: new Date().toISOString().split("T")[0] })
      .eq("id", relationship_id);

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error ending relationship');
      return NextResponse.json(
        { error: "Failed to end relationship" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Relationship ended successfully",
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Relationship deletion error');
    return NextResponse.json(
      { error: error.message || "Failed to end relationship" },
      { status: 500 }
    );
  }
}
