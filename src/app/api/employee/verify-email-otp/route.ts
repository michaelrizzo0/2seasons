import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getSession } from "@/lib/auth";
import { logger } from '@/lib/logger';

/**
 * POST /api/employee/verify-email-otp
 * Verify OTP and update employee email
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();
    const body = await request.json();
    const { new_email, otp } = body;

    // Validate inputs
    if (!new_email || !otp) {
      return NextResponse.json(
        { error: "Email and verification code are required" },
        { status: 400 }
      );
    }

    if (otp.length !== 6 || !/^\d+$/.test(otp)) {
      return NextResponse.json(
        { error: "Invalid verification code format" },
        { status: 400 }
      );
    }

    // Find valid OTP
    const { data: otpRecord, error: otpError } = await supabase
      .from("employee_email_change_otps")
      .select("*")
      .eq("employee_id", session.employee.id)
      .eq("new_email", new_email)
      .eq("otp_code", otp)
      .eq("used", false)
      .gte("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    if (otpError || !otpRecord) {
      return NextResponse.json(
        { error: "Invalid or expired verification code" },
        { status: 400 }
      );
    }

    // Check if new email is still available
    const { data: existingEmployee } = await supabase
      .from("employees")
      .select("id")
      .eq("email", new_email)
      .neq("id", session.employee.id)
      .single();

    if (existingEmployee) {
      return NextResponse.json(
        { error: "Email already in use" },
        { status: 400 }
      );
    }

    // Update employee email
    const { error: updateError } = await supabase
      .from("employees")
      .update({ email: new_email })
      .eq("id", session.employee.id);

    if (updateError) {
      logger.error({ data: updateError }, 'Error updating email');
      return NextResponse.json(
        { error: "Failed to update email" },
        { status: 500 }
      );
    }

    // Mark OTP as used
    if (otpRecord && 'id' in otpRecord) {
      await supabase
        .from("employee_email_change_otps")
        .update({ used: true })
        .eq("id", otpRecord.id);
    }

    return NextResponse.json({
      success: true,
      message: "Email updated successfully",
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Verify OTP error');
    return NextResponse.json(
      { error: error.message || "Failed to verify code" },
      { status: 500 }
    );
  }
}
