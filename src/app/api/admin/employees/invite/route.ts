import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getSession } from "@/lib/auth";
import crypto from "crypto";
import { logger } from '@/lib/logger';
import { sendEmployeeInvitation } from '@/lib/invitations/employee-invite';
import { COMPANY_INFO } from '@/lib/company-info';

/**
 * POST /api/admin/employees/invite
 * Invite a new employee (CEO/Manager only)
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();

    // Check if user is CEO or Manager
    const { data: employeeData, error: empError } = await supabase
      .from("employees")
      .select("position, first_name, last_name")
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

    const body = await request.json();
    const { email, phone, first_name, last_name, position, reports_to } = body;

    if (phone && !/^\+1\d{10}$/.test(phone)) {
      return NextResponse.json(
        { error: "Phone numbers must be provided in E.164 format (e.g. +12625551234)" },
        { status: 400 }
      );
    }

    // Validate required fields
    if (!first_name || !last_name || !position || (!email && !phone)) {
      return NextResponse.json(
        { error: "first_name, last_name, position, and at least one contact method (email or phone) are required" },
        { status: 400 }
      );
    }

    // Validate position
    const validPositions = ["ceo", "manager", "dispatcher", "hvac_tech", "apprentice"];
    if (!validPositions.includes(position)) {
      return NextResponse.json(
        { error: `position must be one of: ${validPositions.join(", ")}` },
        { status: 400 }
      );
    }

    if (email) {
      const { data: existingEmployee } = await supabase
        .from("employees")
        .select("id")
        .eq("email", email)
        .single();

      if (existingEmployee) {
        return NextResponse.json(
          { error: "An employee with this email already exists" },
          { status: 400 }
        );
      }
    }

    // Check for existing invitation
    if (email) {
      const { data: existingInviteData } = await supabase
        .from("employee_invitations")
        .select("id, status")
        .eq("email", email)
        .single();

      if (existingInviteData) {
        const existingInvite = existingInviteData as any;
        if (existingInvite.status === "pending") {
          return NextResponse.json(
            { error: "A pending invitation already exists for this email" },
            { status: 400 }
          );
        }
      }
    }

    // Generate temporary password
    const temporaryPassword = "Password1!"; // Simple default - they'll change it on first login

    // Generate invitation token
    const invitationToken = crypto.randomBytes(32).toString("base64url");

    // Create invitation
    const fallbackDomain = COMPANY_INFO.email.includes("@") ? COMPANY_INFO.email.split("@")[1] : "2seasons.com";

    const { data: invitation, error: inviteError } = await supabase
      .from("employee_invitations")
      .insert({
        email: email || `${crypto.randomUUID()}@${fallbackDomain}`,
        first_name,
        last_name,
        position,
        invitation_token: invitationToken,
        temporary_password: temporaryPassword,
        invited_by: session.employee.id,
        reports_to: reports_to || null,
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
      })
      .select()
      .single();

    if (inviteError) {
      logger.error({ data: inviteError }, 'Error creating invitation');
      return NextResponse.json(
        { error: "Failed to create invitation" },
        { status: 500 }
      );
    }

    // In a real app, send email here
    // For now, return the invitation link and temporary password
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
    const inviteLink = `${siteUrl}/employee/accept-invite?token=${invitationToken}`;

    const notificationResult = await sendEmployeeInvitation({
      firstName: first_name,
      lastName: last_name,
      email: email || null,
      phone: phone || null,
      position,
      temporaryPassword,
      inviteLink,
      invitedByName: `${employee.first_name} ${employee.last_name}`,
    });

    return NextResponse.json({
      success: true,
      invitation,
      invite_link: inviteLink,
      temporary_password: temporaryPassword,
      notifications: notificationResult,
      message: `Invitation created for ${first_name} ${last_name}. Delivery status: email ${notificationResult.email?.success ? "sent" : "skipped"}, sms ${notificationResult.sms?.success ? "sent" : "skipped"}.`,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Employee invitation error');
    return NextResponse.json(
      { error: error.message || "Failed to create invitation" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/admin/employees/invite
 * Get all pending invitations (CEO/Manager only)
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

    // Get all invitations
    const { data: invitations, error } = await supabase
      .from("employee_invitations")
      .select("*, invited_by:employees!employee_invitations_invited_by_fkey(first_name, last_name)")
      .order("invited_at", { ascending: false });

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching invitations');
      return NextResponse.json(
        { error: "Failed to fetch invitations" },
        { status: 500 }
      );
    }

    return NextResponse.json(invitations);
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Invitations fetch error');
    return NextResponse.json(
      { error: error.message || "Failed to fetch invitations" },
      { status: 500 }
    );
  }
}
