// Employee Authentication Utilities
import { cookies } from 'next/headers';
import { getSupabaseAdmin } from './supabase-admin';
import { normalizeCompanyEmail } from './email-utils';
import type { Employee, EmployeePermissions, EmployeeSession } from '@/types/employee';
import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import { logger } from './logger';
import {
  validatePasswordStrength,
  checkRateLimit,
  resetRateLimit,
  logFailedLoginAttempt,
  detectSuspiciousActivity,
  logSuspiciousActivity,
  updateSessionActivity,
  checkSessionTimeout,
  clearSessionActivity,
  checkPasswordChangeRequired,
  addPasswordToHistory,
  checkPasswordReuse,
} from './security';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
);

const COOKIE_NAME = 'employee_session';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

// Security: Warn if using default JWT secret
if (process.env.JWT_SECRET === 'your-secret-key-change-in-production' || !process.env.JWT_SECRET) {
  logger.warn('⚠️  WARNING: Using default JWT_SECRET! Change this in production!');
}

// =====================================================
// SESSION MANAGEMENT
// =====================================================

export async function createSession(employeeId: string): Promise<string> {
  const supabase = getSupabaseAdmin();

  // Fetch employee with permissions
  const { data: employee, error } = await supabase
    .from('employees')
    .select('*')
    .eq('id', employeeId)
    .eq('active', true)
    .is('deleted_at', null)
    .single();

  if (error || !employee) {
    throw new Error('Employee not found or inactive');
  }

  // Update last login
  await supabase
    .from('employees')
    .update({ last_login_at: new Date().toISOString() })
    .eq('id', employeeId);

  // Create JWT token
  const token = await new SignJWT({
    employeeId: (employee as any).id,
    position: (employee as any).position,
    email: (employee as any).email
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(JWT_SECRET);

  // Set cookie
  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: COOKIE_MAX_AGE,
    path: '/'
  });

  return token;
}

export async function getSession(): Promise<EmployeeSession | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;

    if (!token) {
      return null;
    }

    // Verify token
    const { payload } = await jwtVerify(token, JWT_SECRET);

    if (!payload.employeeId) {
      return null;
    }

    const employeeId = payload.employeeId as string;

    // Check session timeout
    const timeoutCheck = checkSessionTimeout(employeeId);
    if (timeoutCheck.expired) {
      await destroySession();
      logger.info({ employeeId, reason: timeoutCheck.reason }, 'Session expired');
      return null;
    }

    // Update session activity
    updateSessionActivity(employeeId);

    // Fetch fresh employee data
    const supabase = getSupabaseAdmin();
    const { data: employee, error } = await supabase
      .from('employees')
      .select('*')
      .eq('id', employeeId)
      .eq('active', true)
      .is('deleted_at', null)
      .single();

    if (error || !employee) {
      return null;
    }

    // Check if password change is required
    const passwordCheck = await checkPasswordChangeRequired(employeeId);
    if (passwordCheck.required) {
      // Note: Application should handle redirect to password change page
      logger.info({ employeeId, reason: passwordCheck.reason }, 'Password change required');
    }

    // Fetch permissions separately
    const { data: permissions } = await supabase
      .from('employee_permissions')
      .select('*')
      .eq('employee_id', employeeId)
      .single();

    return {
      employee: employee as any,
      permissions: permissions as any
    };
  } catch (error) {
    logger.error({ error }, 'Session error');
    return null;
  }
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (token) {
    try {
      const { payload } = await jwtVerify(token, JWT_SECRET);
      if (payload.employeeId) {
        clearSessionActivity(payload.employeeId as string);
      }
    } catch (error) {
      // Token invalid, ignore
    }
  }

  cookieStore.delete(COOKIE_NAME);
}

// =====================================================
// AUTHENTICATION
// =====================================================

export async function authenticateEmployee(
  email: string,
  password: string,
  ipAddress?: string,
  userAgent?: string
): Promise<{ employee: Employee; permissions: EmployeePermissions; requiresTwoFactor?: boolean }> {
  const supabase = getSupabaseAdmin();
  const normalizedEmail = normalizeCompanyEmail(email);

  if (normalizedEmail !== email.trim().toLowerCase()) {
    logger.info(
      { providedEmail: email, normalizedEmail },
      'Corrected company email domain during employee login'
    );
  }

  // Check rate limiting
  const rateLimitResult = checkRateLimit(ipAddress || normalizedEmail);
  if (!rateLimitResult.allowed) {
    const blockMinutes = Math.ceil((rateLimitResult.blockedUntil!.getTime() - Date.now()) / 60000);
    throw new Error(
      `Too many failed login attempts. Account temporarily locked. Please try again in ${blockMinutes} minutes.`
    );
  }

  // Detect suspicious activity
  if (ipAddress && userAgent) {
    const suspicious = await detectSuspiciousActivity(normalizedEmail, ipAddress, userAgent);
    for (const activity of suspicious) {
      await logSuspiciousActivity(null, normalizedEmail, ipAddress, activity);
    }
  }

  // Fetch employee with password hash
  const { data: employee, error } = await supabase
    .from('employees')
    .select(`
      *,
      permissions:employee_permissions(*)
    `)
    .eq('email', normalizedEmail)
    .eq('active', true)
    .is('deleted_at', null)
    .single();

  if (error || !employee) {
    // Log failed attempt
    if (ipAddress && userAgent) {
      await logFailedLoginAttempt({
        email: normalizedEmail,
        ipAddress,
        userAgent,
        timestamp: new Date(),
        reason: 'Invalid email',
      });
    }
    throw new Error('Invalid email or password');
  }

  if (!(employee as any).password_hash) {
    await logFailedLoginAttempt({
      email: normalizedEmail,
      ipAddress: ipAddress || 'unknown',
      userAgent: userAgent || 'unknown',
      timestamp: new Date(),
      reason: 'Account not activated',
    });
    throw new Error('Account not activated. Please check your email for setup instructions.');
  }

  // Verify password
  const isValid = await bcrypt.compare(password, (employee as any).password_hash);

  if (!isValid) {
    // Log failed attempt
    if (ipAddress && userAgent) {
      await logFailedLoginAttempt({
        email: normalizedEmail,
        ipAddress,
        userAgent,
        timestamp: new Date(),
        reason: 'Invalid password',
      });
    }
    throw new Error('Invalid email or password');
  }

  // Success! Reset rate limit
  resetRateLimit(ipAddress || normalizedEmail);

  // Handle permissions - fetch separately if join didn't work (schema cache issue)
  let permissions = (employee as any).permissions?.[0];

  if (!permissions || Object.keys(permissions).length === 0) {
    const { data: permData } = await supabase
      .from('employee_permissions')
      .select('*')
      .eq('employee_id', (employee as any).id)
      .single();

    permissions = permData;
  }

  // Check if 2FA is required for this position
  const requiresTwoFactor = (employee as any).two_factor_enabled === true ||
    ['CEO', 'Admin', 'Manager'].includes((employee as any).position);

  return {
    employee: employee as any,
    permissions: permissions as any,
    requiresTwoFactor,
  };
}

export async function hashPassword(password: string, employeeId?: string): Promise<string> {
  // Validate password strength
  const validation = validatePasswordStrength(password);
  if (!validation.valid) {
    throw new Error(`Password does not meet requirements:\n${validation.errors.join('\n')}`);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  // Check for password reuse if employeeId provided
  if (employeeId) {
    const isReused = await checkPasswordReuse(employeeId, passwordHash);
    if (isReused) {
      throw new Error('Cannot reuse one of your last 5 passwords. Please choose a different password.');
    }
  }

  return passwordHash;
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// =====================================================
// PASSWORD RESET
// =====================================================

export async function createPasswordResetToken(email: string): Promise<string> {
  const supabase = getSupabaseAdmin();

  // Find employee
  const { data: employee, error } = await supabase
    .from('employees')
    .select('id, email, first_name, last_name')
    .eq('email', email.toLowerCase())
    .eq('active', true)
    .is('deleted_at', null)
    .single();

  if (error || !employee) {
    throw new Error('Employee not found');
  }

  // Generate reset token
  const resetToken = await new SignJWT({
    employeeId: (employee as any).id,
    email: (employee as any).email,
    purpose: 'password_reset'
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(JWT_SECRET);

  // Store token in database
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + 1);

  await supabase
    .from('employees')
    .update({
      password_reset_token: resetToken,
      password_reset_expires: expiresAt.toISOString()
    })
    .eq('id', (employee as any).id);

  return resetToken;
}

export async function verifyPasswordResetToken(token: string): Promise<string> {
  try {
    // Verify JWT
    const { payload } = await jwtVerify(token, JWT_SECRET);

    if (payload.purpose !== 'password_reset') {
      throw new Error('Invalid token');
    }

    // Verify token in database
    const supabase = getSupabaseAdmin();
    const { data: employee, error } = await supabase
      .from('employees')
      .select('id, password_reset_token, password_reset_expires')
      .eq('id', payload.employeeId as string)
      .single();

    if (error || !employee) {
      throw new Error('Invalid token');
    }

    if ((employee as any).password_reset_token !== token) {
      throw new Error('Token has been used or invalidated');
    }

    if (new Date((employee as any).password_reset_expires!) < new Date()) {
      throw new Error('Token has expired');
    }

    return (employee as any).id;
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  const employeeId = await verifyPasswordResetToken(token);

  // Hash with validation and reuse check
  const passwordHash = await hashPassword(newPassword, employeeId);
  const supabase = getSupabaseAdmin();

  // Add old password to history
  const { data: employee } = await supabase
    .from('employees')
    .select('password_hash')
    .eq('id', employeeId)
    .single();

  if (employee && (employee as any).password_hash) {
    await addPasswordToHistory(employeeId, (employee as any).password_hash);
  }

  // Update password
  await supabase
    .from('employees')
    .update({
      password_hash: passwordHash,
      password_reset_token: null,
      password_reset_expires: null,
      last_password_change: new Date().toISOString(),
      password_change_required: false,
      password_change_reason: null,
    })
    .eq('id', employeeId);
}

// =====================================================
// INITIAL PASSWORD SETUP
// =====================================================

export async function createAccountSetupToken(employeeId: string): Promise<string> {
  const supabase = getSupabaseAdmin();

  // Fetch employee
  const { data: employee, error } = await supabase
    .from('employees')
    .select('id, email, first_name, last_name, password_hash')
    .eq('id', employeeId)
    .single();

  if (error || !employee) {
    throw new Error('Employee not found');
  }

  // Don't allow if password already set
  if ((employee as any).password_hash) {
    throw new Error('Account already activated');
  }

  // Generate setup token
  const setupToken = await new SignJWT({
    employeeId: (employee as any).id,
    email: (employee as any).email,
    purpose: 'account_setup'
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(JWT_SECRET);

  // Store token
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  await supabase
    .from('employees')
    .update({
      password_reset_token: setupToken,
      password_reset_expires: expiresAt.toISOString()
    })
    .eq('id', employeeId);

  return setupToken;
}

export async function setupPassword(token: string, password: string): Promise<void> {
  try {
    // Verify JWT
    const { payload } = await jwtVerify(token, JWT_SECRET);

    if (payload.purpose !== 'account_setup') {
      throw new Error('Invalid token');
    }

    const employeeId = payload.employeeId as string;

    // Verify token in database
    const supabase = getSupabaseAdmin();
    const { data: employee, error } = await supabase
      .from('employees')
      .select('id, password_reset_token, password_reset_expires, password_hash, position')
      .eq('id', employeeId)
      .single();

    if (error || !employee) {
      throw new Error('Invalid token');
    }

    if ((employee as any).password_hash) {
      throw new Error('Account already activated');
    }

    if ((employee as any).password_reset_token !== token) {
      throw new Error('Token has been used or invalidated');
    }

    if (new Date((employee as any).password_reset_expires!) < new Date()) {
      throw new Error('Token has expired');
    }

    // Set password with validation
    const passwordHash = await hashPassword(password, employeeId);

    // Add to password history
    await addPasswordToHistory(employeeId, passwordHash);

    // Check if this position requires password change on first login
    const requiresPasswordChange = ['CEO', 'Admin', 'Manager'].includes((employee as any).position);

    await supabase
      .from('employees')
      .update({
        password_hash: passwordHash,
        password_reset_token: null,
        password_reset_expires: null,
        last_password_change: new Date().toISOString(),
        password_change_required: requiresPasswordChange,
        password_change_reason: requiresPasswordChange ? 'first_login' : null,
      })
      .eq('id', employeeId);
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
}

// =====================================================
// PERMISSION CHECKS
// =====================================================

export function hasPermission(
  permissions: EmployeePermissions,
  module: keyof Pick<
    EmployeePermissions,
    | 'calendar_access'
    | 'client_database_access'
    | 'equipment_database_access'
    | 'supplier_database_access'
    | 'employee_management_access'
    | 'financial_dashboard_access'
    | 'unpaid_balance_access'
    | 'service_areas_access'
    | 'audit_log_access'
  >,
  requiredLevel: 'read' | 'write' | 'admin' = 'read'
): boolean {
  const permissionLevel = permissions[module];

  const levels = ['none', 'read', 'write', 'admin'];
  const currentLevelIndex = levels.indexOf(permissionLevel);
  const requiredLevelIndex = levels.indexOf(requiredLevel);

  return currentLevelIndex >= requiredLevelIndex;
}

export function requirePermission(
  permissions: EmployeePermissions,
  module: Parameters<typeof hasPermission>[1],
  requiredLevel: Parameters<typeof hasPermission>[2] = 'read'
): void {
  if (!hasPermission(permissions, module, requiredLevel)) {
    throw new Error('Insufficient permissions');
  }
}

// =====================================================
// AUDIT LOGGING
// =====================================================

export async function logAudit(params: {
  employeeId?: string;
  employeeName: string;
  employeePosition?: string;
  action: 'create' | 'update' | 'delete' | 'login' | 'logout' | 'view';
  tableName: string;
  recordId?: string;
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  requestUrl?: string;
}): Promise<void> {
  const supabase = getSupabaseAdmin();

  // Calculate changes
  let changes: Record<string, any> | undefined;
  if (params.oldValues && params.newValues) {
    changes = {};
    for (const key in params.newValues) {
      if (JSON.stringify(params.oldValues[key]) !== JSON.stringify(params.newValues[key])) {
        changes[key] = {
          from: params.oldValues[key],
          to: params.newValues[key]
        };
      }
    }
  }

  await supabase.from('audit_log').insert({
    employee_id: params.employeeId,
    employee_name: params.employeeName,
    employee_position: params.employeePosition,
    action: params.action,
    table_name: params.tableName,
    record_id: params.recordId,
    old_values: params.oldValues,
    new_values: params.newValues,
    changes,
    ip_address: params.ipAddress,
    user_agent: params.userAgent,
    request_url: params.requestUrl
  });
}
