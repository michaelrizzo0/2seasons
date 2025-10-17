import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import bcrypt from "bcryptjs";
import { logger } from '@/lib/logger';

/**
 * GET /api/auth/accept-invite
 * Get invitation details by token
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token");

    if (!token) {
      return NextResponse.json(
        { error: "Invitation token is required" },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    // Get invitation
    const { data: invitationData, error } = await supabase
      .from("employee_invitations")
      .select("*")
      .eq("invitation_token", token)
      .single();

    if (error || !invitationData) {
      return NextResponse.json(
        { error: "Invalid or expired invitation" },
        { status: 404 }
      );
    }

    const invitation = invitationData as any;

    // Check if expired
    if (new Date(invitation.expires_at) < new Date()) {
      await supabase
        .from("employee_invitations")
        .update({ status: "expired" })
        .eq("id", invitation.id);

      return NextResponse.json(
        { error: "This invitation has expired" },
        { status: 400 }
      );
    }

    // Return invitation details (including temporary password for display)
    return NextResponse.json({ invitation });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Get invitation error');
    return NextResponse.json(
      { error: error.message || "Failed to get invitation" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/auth/accept-invite
 * Accept invitation and create employee account
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token } = body;

    if (!token) {
      return NextResponse.json(
        { error: "Invitation token is required" },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    // Get invitation
    const { data: invitationData, error: inviteError } = await supabase
      .from("employee_invitations")
      .select("*")
      .eq("invitation_token", token)
      .single();

    if (inviteError || !invitationData) {
      return NextResponse.json(
        { error: "Invalid or expired invitation" },
        { status: 404 }
      );
    }

    const invitation = invitationData as any;

    // Check status
    if (invitation.status === "accepted") {
      return NextResponse.json(
        { error: "This invitation has already been accepted" },
        { status: 400 }
      );
    }

    if (invitation.status === "expired" || new Date(invitation.expires_at) < new Date()) {
      return NextResponse.json(
        { error: "This invitation has expired" },
        { status: 400 }
      );
    }

    if (invitation.status === "revoked") {
      return NextResponse.json(
        { error: "This invitation has been revoked" },
        { status: 400 }
      );
    }

    // Check if employee already exists
    const { data: existingEmployee } = await supabase
      .from("employees")
      .select("id")
      .eq("email", invitation.email)
      .single();

    if (existingEmployee) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 400 }
      );
    }

    // Hash the temporary password
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(invitation.temporary_password, saltRounds);

    // Create employee record
    const { data: newEmployeeData, error: createError } = await supabase
      .from("employees")
      .insert({
        email: invitation.email,
        first_name: invitation.first_name,
        last_name: invitation.last_name,
        position: invitation.position,
        password_hash: passwordHash,
        reports_to: invitation.reports_to || null,
        active: true,
        hire_date: new Date().toISOString().split("T")[0],
        last_password_change: null, // Force password change on first login
      })
      .select()
      .single();

    if (createError || !newEmployeeData) {
      logger.error({ data: createError }, 'Error creating employee');
      return NextResponse.json(
        { error: "Failed to create employee account" },
        { status: 500 }
      );
    }

    const newEmployee = newEmployeeData as any;

    // Create password reset requirement for first login
    await supabase
      .from("employee_password_resets")
      .insert({
        employee_id: newEmployee.id,
        requires_change: true,
        reason: "first_login",
        created_by: invitation.invited_by,
      });

    // Update invitation status
    await supabase
      .from("employee_invitations")
      .update({
        status: "accepted",
        accepted_at: new Date().toISOString(),
      })
      .eq("id", invitation.id);

    // Create initial position history
    await supabase
      .from("position_change_history")
      .insert({
        employee_id: newEmployee.id,
        old_position: null,
        new_position: invitation.position,
        change_type: "initial_hire",
        reason: "Initial hire from invitation",
        effective_date: new Date().toISOString().split("T")[0],
        changed_by: invitation.invited_by,
      });

    // If there's a manager assigned, create relationship
    if (invitation.reports_to) {
      await supabase
        .from("employee_relationships")
        .insert({
          manager_id: invitation.reports_to,
          employee_id: newEmployee.id,
          relationship_type: "direct_report",
          effective_from: new Date().toISOString().split("T")[0],
          created_by: invitation.invited_by,
        });
    }

    return NextResponse.json({
      success: true,
      message: "Account created successfully. You can now log in with your temporary password.",
      employee_id: newEmployee.id,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Accept invitation error');
    return NextResponse.json(
      { error: error.message || "Failed to accept invitation" },
      { status: 500 }
    );
  }
}
