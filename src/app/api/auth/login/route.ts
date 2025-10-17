import { NextRequest, NextResponse } from 'next/server';
import { authenticateEmployee, createSession, logAudit } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { errorResponse, validateRequiredFields } from '@/lib/api-helpers';
import { z } from 'zod';
import { checkRateLimit } from '@/lib/rate-limiter';
import { logger } from '@/lib/logger';

const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

export async function POST(request: NextRequest) {
  try {
    // Check rate limit
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    const rateCheck = await checkRateLimit(ip);
    if (!rateCheck.allowed) {
      return NextResponse.json({ error: rateCheck.error }, { status: 429 });
    }

    const body = await request.json();

    // Validate request body
    const validation = loginSchema.safeParse(body);
    if (!validation.success) {
      return errorResponse(
        validation.error.issues.map((e) => e.message).join(', '),
        400
      );
    }

    const { email, password } = validation.data;

    // Authenticate employee
    const { employee, permissions } = await authenticateEmployee(email, password);

    // Create session
    await createSession(employee.id);

    // Check if password change is required
    const supabase = getSupabaseAdmin();
    const { data: resetReqData, error: resetError } = await supabase
      .from('employee_password_resets')
      .select('requires_change, reason')
      .eq('employee_id', employee.id)
      .eq('requires_change', true)
      .single();

    let requiresPasswordChange = false;
    let passwordChangeReason = '';

    if (resetReqData && !resetError) {
      requiresPasswordChange = true;
      passwordChangeReason = (resetReqData as { reason?: string }).reason || 'first_login';
    }
    // Note: Password expiration check disabled - last_password_change column not in schema
    // Only require password change if there's an active password reset requirement

    // Log the login
    await logAudit({
      employeeId: employee.id,
      employeeName: `${employee.first_name} ${employee.last_name}`,
      employeePosition: employee.position,
      action: 'login',
      tableName: 'employees',
      recordId: employee.id,
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || undefined,
      userAgent: request.headers.get('user-agent') || undefined,
      requestUrl: request.url
    });

    // Return employee data (without sensitive info)
    const { password_hash, password_reset_token, bank_account_number_encrypted, bank_routing_number_encrypted, ...safeEmployee } = employee;

    return NextResponse.json({
      employee: safeEmployee,
      permissions,
      requires_password_change: requiresPasswordChange,
      password_change_reason: passwordChangeReason,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Authentication failed';
    const errorStack = error instanceof Error ? error.stack : undefined;
    logger.error({ error: errorMessage, stack: errorStack }, 'Employee login error');
    return errorResponse(errorMessage, 401);
  }
}
