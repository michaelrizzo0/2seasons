import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getSession } from "@/lib/auth";
import bcrypt from "bcryptjs";
import { logger } from '@/lib/logger';

/**
 * POST /api/auth/change-password
 * Change password (requires current password or first-login flag)
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();
    const body = await request.json();
    const { current_password, new_password, is_first_login } = body;

    // Validate new password
    if (!new_password || new_password.length < 8) {
      return NextResponse.json(
        { error: "New password must be at least 8 characters long" },
        { status: 400 }
      );
    }

    // Password strength validation
    const hasUpperCase = /[A-Z]/.test(new_password);
    const hasLowerCase = /[a-z]/.test(new_password);
    const hasNumber = /[0-9]/.test(new_password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(new_password);

    if (!hasUpperCase || !hasLowerCase || !hasNumber || !hasSpecialChar) {
      return NextResponse.json(
        {
          error:
            "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character",
        },
        { status: 400 }
      );
    }

    // Get current employee data
    const { data: employeeData, error: empError } = await supabase
      .from("employees")
      .select("password_hash, first_name, last_name")
      .eq("id", session.employee.id)
      .single();

    if (empError || !employeeData) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    const employee = employeeData as any;

    // If not first login, verify current password
    if (!is_first_login) {
      if (!current_password) {
        return NextResponse.json(
          { error: "Current password is required" },
          { status: 400 }
        );
      }

      const isValid = await bcrypt.compare(current_password, employee.password_hash);
      if (!isValid) {
        return NextResponse.json(
          { error: "Current password is incorrect" },
          { status: 401 }
        );
      }
    }

    // Hash new password
    const saltRounds = 12;
    const newPasswordHash = await bcrypt.hash(new_password, saltRounds);

    // Update password
    const { error: updateError } = await supabase
      .from("employees")
      .update({ password_hash: newPasswordHash })
      .eq("id", session.employee.id);

    if (updateError) {
      logger.error({ data: updateError }, 'Error updating password');
      return NextResponse.json(
        { error: "Failed to update password" },
        { status: 500 }
      );
    }

    // Clear any password reset requirements
    const { error: resetClearError } = await supabase
      .from("employee_password_resets")
      .update({
        requires_change: false,
        completed_at: new Date().toISOString(),
      })
      .eq("employee_id", session.employee.id)
      .eq("requires_change", true);

    if (resetClearError) {
      logger.error({ data: resetClearError }, 'Error clearing password reset requirement');
      // Don't fail the request if this fails, password was still updated
    }

    return NextResponse.json({
      success: true,
      message: "Password updated successfully",
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Password change error');
    return NextResponse.json(
      { error: error.message || "Failed to change password" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/auth/change-password
 * Check if password change is required
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();

    // Check for password reset requirement
    const { data: resetReqData, error: resetError } = await supabase
      .from("employee_password_resets")
      .select("*")
      .eq("employee_id", session.employee.id)
      .eq("requires_change", true)
      .single();

    if (resetReqData && !resetError) {
      const resetReq = resetReqData as any;
      return NextResponse.json({
        requires_change: true,
        reason: resetReq.reason || "password_update_required",
      });
    }

    // Note: Password expiration check disabled - last_password_change column not in schema
    // Can be re-enabled if column is added to employees table in future

    return NextResponse.json({
      requires_change: false,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Password check error');
    return NextResponse.json(
      { error: error.message || "Failed to check password status" },
      { status: 500 }
    );
  }
}
