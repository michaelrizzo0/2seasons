import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getSession } from "@/lib/auth";
import { logger } from '@/lib/logger';

/**
 * POST /api/employee/request-email-otp
 * Request OTP for email change verification
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();
    const body = await request.json();
    const { new_email } = body;

    // Validate new email
    if (!new_email) {
      return NextResponse.json(
        { error: "New email is required" },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(new_email)) {
      return NextResponse.json(
        { error: "Invalid email format" },
        { status: 400 }
      );
    }

    // Check if email is already in use by another employee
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

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Store OTP in database
    const { error: insertError } = await supabase
      .from("employee_email_change_otps")
      .insert({
        employee_id: session.employee.id,
        new_email,
        otp_code: otp,
        expires_at: expiresAt.toISOString(),
      });

    if (insertError) {
      logger.error({ data: insertError }, 'Error storing OTP');
      return NextResponse.json(
        { error: "Failed to generate verification code" },
        { status: 500 }
      );
    }

    // Get employee info to send OTP
    const { data: employeeData } = await supabase
      .from("employees")
      .select("phone, email")
      .eq("id", session.employee.id)
      .single();

    // In a production environment, you would send the OTP via SMS or email
    // For now, we'll log it (in production, remove this and implement actual SMS/email sending)
    if (process.env.NODE_ENV === 'development') { logger.debug(`[DEV] OTP for ${session.employee.email}: ${otp}`); };
    if (employeeData && 'phone' in employeeData && 'email' in employeeData) {
      if (process.env.NODE_ENV === 'development') { logger.debug(`[DEV] Send to: ${employeeData.phone || employeeData.email}`); };
    }

    // TODO: Implement actual SMS/Email sending
    // if (employeeData?.phone) {
    //   await sendSMS(employeeData.phone, `Your verification code is: ${otp}`);
    // } else {
    //   await sendEmail(employeeData?.email, `Your verification code is: ${otp}`);
    // }

    return NextResponse.json({
      success: true,
      message: "Verification code sent",
      // In development, return the OTP for testing
      dev_otp: process.env.NODE_ENV === "development" ? otp : undefined,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Request OTP error');
    return NextResponse.json(
      { error: error.message || "Failed to request verification code" },
      { status: 500 }
    );
  }
}
