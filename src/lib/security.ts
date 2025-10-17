/**
 * Security & Authentication Enhancement Module
 * Implements comprehensive security measures for authentication
 */

import { getSupabaseAdmin } from './supabase-admin';
import { logger } from '@/lib/logger';

// =====================================================
// PASSWORD STRENGTH VALIDATION
// =====================================================

export interface PasswordRequirements {
  minLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumbers: boolean;
  requireSpecialChars: boolean;
  preventCommonPasswords: boolean;
}

export const DEFAULT_PASSWORD_REQUIREMENTS: PasswordRequirements = {
  minLength: 12,
  requireUppercase: true,
  requireLowercase: true,
  requireNumbers: true,
  requireSpecialChars: true,
  preventCommonPasswords: true,
};

// Common passwords to block (top 100 most common)
const COMMON_PASSWORDS = [
  '123456', 'password', '12345678', 'qwerty', '123456789', '12345', '1234', '111111',
  '1234567', 'dragon', '123123', 'baseball', 'iloveyou', 'trustno1', '1234567890',
  'sunshine', 'master', 'welcome', 'shadow', 'ashley', 'football', 'jesus', 'michael',
  'ninja', 'mustang', 'password1', 'letmein', 'admin', 'monkey', 'passw0rd',
  'administrator', 'root', 'changeme', 'test', 'guest', 'default', 'manager'
];

export interface PasswordValidationResult {
  valid: boolean;
  errors: string[];
  strength: 'weak' | 'fair' | 'good' | 'strong';
  score: number; // 0-100
}

export function validatePasswordStrength(
  password: string,
  requirements: PasswordRequirements = DEFAULT_PASSWORD_REQUIREMENTS
): PasswordValidationResult {
  const errors: string[] = [];
  let score = 0;

  // Check minimum length
  if (password.length < requirements.minLength) {
    errors.push(`Password must be at least ${requirements.minLength} characters long`);
  } else {
    score += 20;
    // Bonus for extra length
    score += Math.min(20, Math.floor((password.length - requirements.minLength) / 2) * 5);
  }

  // Check uppercase
  if (requirements.requireUppercase && !/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  } else if (/[A-Z]/.test(password)) {
    score += 15;
  }

  // Check lowercase
  if (requirements.requireLowercase && !/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  } else if (/[a-z]/.test(password)) {
    score += 15;
  }

  // Check numbers
  if (requirements.requireNumbers && !/\d/.test(password)) {
    errors.push('Password must contain at least one number');
  } else if (/\d/.test(password)) {
    score += 15;
  }

  // Check special characters
  if (requirements.requireSpecialChars && !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push('Password must contain at least one special character (!@#$%^&*()_+-=[]{};\':"|,.<>?/)');
  } else if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    score += 15;
  }

  // Check for common passwords
  if (requirements.preventCommonPasswords) {
    const lowerPassword = password.toLowerCase();
    if (COMMON_PASSWORDS.some(common => lowerPassword.includes(common))) {
      errors.push('Password is too common or easily guessable');
      score = Math.min(score, 30);
    }
  }

  // Check for repeated characters
  if (/(.)\1{2,}/.test(password)) {
    errors.push('Password should not contain repeated characters (e.g., "aaa", "111")');
    score -= 10;
  }

  // Check for sequential characters
  const sequences = ['abc', '123', 'qwerty', 'asdfgh', 'zxcvbn'];
  const lowerPassword = password.toLowerCase();
  if (sequences.some(seq => lowerPassword.includes(seq))) {
    errors.push('Password should not contain sequential patterns');
    score -= 10;
  }

  // Ensure score is within 0-100
  score = Math.max(0, Math.min(100, score));

  // Determine strength
  let strength: 'weak' | 'fair' | 'good' | 'strong';
  if (score < 40) strength = 'weak';
  else if (score < 60) strength = 'fair';
  else if (score < 80) strength = 'good';
  else strength = 'strong';

  return {
    valid: errors.length === 0,
    errors,
    strength,
    score,
  };
}

// =====================================================
// RATE LIMITING
// =====================================================

interface RateLimitEntry {
  count: number;
  firstAttempt: Date;
  lastAttempt: Date;
  blockedUntil?: Date;
}

// In-memory rate limit store (use Redis in production)
const rateLimitStore = new Map<string, RateLimitEntry>();

export interface RateLimitConfig {
  maxAttempts: number;
  windowMs: number; // Time window in milliseconds
  blockDurationMs: number; // How long to block after max attempts
}

export const DEFAULT_AUTH_RATE_LIMIT: RateLimitConfig = {
  maxAttempts: 5,
  windowMs: 15 * 60 * 1000, // 15 minutes
  blockDurationMs: 30 * 60 * 1000, // 30 minutes
};

export interface RateLimitResult {
  allowed: boolean;
  remainingAttempts: number;
  resetAt: Date;
  blockedUntil?: Date;
}

export function checkRateLimit(
  identifier: string, // IP address or email
  config: RateLimitConfig = DEFAULT_AUTH_RATE_LIMIT
): RateLimitResult {
  const now = new Date();
  const entry = rateLimitStore.get(identifier);

  // Check if currently blocked
  if (entry?.blockedUntil && entry.blockedUntil > now) {
    return {
      allowed: false,
      remainingAttempts: 0,
      resetAt: entry.blockedUntil,
      blockedUntil: entry.blockedUntil,
    };
  }

  // No previous entry or window expired
  if (!entry || (now.getTime() - entry.firstAttempt.getTime()) > config.windowMs) {
    rateLimitStore.set(identifier, {
      count: 1,
      firstAttempt: now,
      lastAttempt: now,
    });

    return {
      allowed: true,
      remainingAttempts: config.maxAttempts - 1,
      resetAt: new Date(now.getTime() + config.windowMs),
    };
  }

  // Increment attempt count
  entry.count++;
  entry.lastAttempt = now;

  // Check if exceeded max attempts
  if (entry.count > config.maxAttempts) {
    entry.blockedUntil = new Date(now.getTime() + config.blockDurationMs);
    rateLimitStore.set(identifier, entry);

    return {
      allowed: false,
      remainingAttempts: 0,
      resetAt: entry.blockedUntil,
      blockedUntil: entry.blockedUntil,
    };
  }

  rateLimitStore.set(identifier, entry);

  return {
    allowed: true,
    remainingAttempts: config.maxAttempts - entry.count,
    resetAt: new Date(entry.firstAttempt.getTime() + config.windowMs),
  };
}

export function resetRateLimit(identifier: string): void {
  rateLimitStore.delete(identifier);
}

// Cleanup old entries periodically (run this in a scheduled job)
export function cleanupRateLimitStore(): void {
  const now = new Date();
  const expirationTime = 60 * 60 * 1000; // 1 hour

  for (const [key, entry] of rateLimitStore.entries()) {
    if (
      (!entry.blockedUntil && (now.getTime() - entry.lastAttempt.getTime()) > expirationTime) ||
      (entry.blockedUntil && entry.blockedUntil < now)
    ) {
      rateLimitStore.delete(key);
    }
  }
}

// =====================================================
// FAILED LOGIN TRACKING
// =====================================================

export interface FailedLoginAttempt {
  email: string;
  ipAddress: string;
  userAgent: string;
  timestamp: Date;
  reason: string;
}

export async function logFailedLoginAttempt(
  attempt: FailedLoginAttempt
): Promise<void> {
  const supabase = getSupabaseAdmin();

  await supabase.from('failed_login_attempts').insert({
    email: attempt.email.toLowerCase(),
    ip_address: attempt.ipAddress,
    user_agent: attempt.userAgent,
    timestamp: attempt.timestamp.toISOString(),
    reason: attempt.reason,
  });

  // Also log to audit log for security monitoring
  await supabase.from('audit_log').insert({
    employee_id: null,
    employee_name: attempt.email,
    employee_position: null,
    action: 'login',
    table_name: 'employees',
    record_id: null,
    old_values: null,
    new_values: { status: 'failed', reason: attempt.reason },
    changes: null,
    ip_address: attempt.ipAddress,
    user_agent: attempt.userAgent,
    request_url: '/employee/login',
  });
}

export async function getFailedLoginAttempts(
  email: string,
  sinceMinutes: number = 60
): Promise<number> {
  const supabase = getSupabaseAdmin();
  const since = new Date(Date.now() - sinceMinutes * 60 * 1000);

  const { count } = await supabase
    .from('failed_login_attempts')
    .select('*', { count: 'exact', head: true })
    .eq('email', email.toLowerCase())
    .gte('timestamp', since.toISOString());

  return count || 0;
}

// =====================================================
// SUSPICIOUS ACTIVITY DETECTION
// =====================================================

export interface SuspiciousActivity {
  type: 'brute_force' | 'unusual_location' | 'multiple_accounts' | 'rapid_requests' | 'unusual_hours';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  metadata: Record<string, any>;
}

export async function logSuspiciousActivity(
  employeeId: string | null,
  email: string,
  ipAddress: string,
  activity: SuspiciousActivity
): Promise<void> {
  const supabase = getSupabaseAdmin();

  await supabase.from('suspicious_activities').insert({
    employee_id: employeeId,
    email: email.toLowerCase(),
    ip_address: ipAddress,
    activity_type: activity.type,
    severity: activity.severity,
    description: activity.description,
    metadata: activity.metadata,
    detected_at: new Date().toISOString(),
  });

  // Send alert for high/critical severity
  if (activity.severity === 'high' || activity.severity === 'critical') {
    logger.error({ error: {
      type: activity.type,
      severity: activity.severity,
      email,
      ipAddress,
      description: activity.description,
    }.message || {
      type: activity.type,
      severity: activity.severity,
      email,
      ipAddress,
      description: activity.description,
    }, stack: {
      type: activity.type,
      severity: activity.severity,
      email,
      ipAddress,
      description: activity.description,
    }.stack }, '🚨 SECURITY ALERT');
    // TODO: Send email/SMS alert to security team
  }
}

export async function detectSuspiciousActivity(
  email: string,
  ipAddress: string,
  userAgent: string
): Promise<SuspiciousActivity[]> {
  const supabase = getSupabaseAdmin();
  const suspicious: SuspiciousActivity[] = [];

  // Check for brute force attempts
  const failedAttempts = await getFailedLoginAttempts(email, 15);
  if (failedAttempts >= 3) {
    suspicious.push({
      type: 'brute_force',
      severity: failedAttempts >= 5 ? 'high' : 'medium',
      description: `${failedAttempts} failed login attempts in the last 15 minutes`,
      metadata: { failedAttempts, timeWindow: '15 minutes' },
    });
  }

  // Check for unusual login hours (outside 6 AM - 10 PM)
  const hour = new Date().getHours();
  if (hour < 6 || hour > 22) {
    suspicious.push({
      type: 'unusual_hours',
      severity: 'low',
      description: `Login attempt at unusual hour (${hour}:00)`,
      metadata: { hour },
    });
  }

  // Check for rapid requests from same IP
  const { count: recentRequests } = await supabase
    .from('failed_login_attempts')
    .select('*', { count: 'exact', head: true })
    .eq('ip_address', ipAddress)
    .gte('timestamp', new Date(Date.now() - 5 * 60 * 1000).toISOString());

  if ((recentRequests || 0) > 10) {
    suspicious.push({
      type: 'rapid_requests',
      severity: 'high',
      description: `${recentRequests} requests from IP in last 5 minutes`,
      metadata: { requestCount: recentRequests, ipAddress },
    });
  }

  return suspicious;
}

// =====================================================
// SESSION TIMEOUT
// =====================================================

export interface SessionTimeout {
  maxIdleTime: number; // milliseconds
  maxSessionTime: number; // milliseconds
  warningTime: number; // milliseconds before timeout to show warning
}

export const DEFAULT_SESSION_TIMEOUT: SessionTimeout = {
  maxIdleTime: 30 * 60 * 1000, // 30 minutes
  maxSessionTime: 8 * 60 * 60 * 1000, // 8 hours
  warningTime: 5 * 60 * 1000, // 5 minutes warning
};

export interface SessionActivity {
  employeeId: string;
  lastActivity: Date;
  sessionStart: Date;
}

// Store session activity (use Redis in production)
const sessionActivityStore = new Map<string, SessionActivity>();

export function updateSessionActivity(employeeId: string): void {
  const existing = sessionActivityStore.get(employeeId);

  sessionActivityStore.set(employeeId, {
    employeeId,
    lastActivity: new Date(),
    sessionStart: existing?.sessionStart || new Date(),
  });
}

export function checkSessionTimeout(
  employeeId: string,
  config: SessionTimeout = DEFAULT_SESSION_TIMEOUT
): { expired: boolean; reason?: 'idle' | 'max_duration'; timeRemaining?: number } {
  const activity = sessionActivityStore.get(employeeId);

  if (!activity) {
    return { expired: true, reason: 'idle' };
  }

  const now = new Date();
  const idleTime = now.getTime() - activity.lastActivity.getTime();
  const sessionDuration = now.getTime() - activity.sessionStart.getTime();

  // Check idle timeout
  if (idleTime > config.maxIdleTime) {
    sessionActivityStore.delete(employeeId);
    return { expired: true, reason: 'idle' };
  }

  // Check max session duration
  if (sessionDuration > config.maxSessionTime) {
    sessionActivityStore.delete(employeeId);
    return { expired: true, reason: 'max_duration' };
  }

  // Calculate time remaining until idle timeout
  const timeRemaining = config.maxIdleTime - idleTime;

  return { expired: false, timeRemaining };
}

export function clearSessionActivity(employeeId: string): void {
  sessionActivityStore.delete(employeeId);
}

// =====================================================
// TWO-FACTOR AUTHENTICATION (2FA)
// =====================================================

export interface TwoFactorAuth {
  employeeId: string;
  secret: string;
  enabled: boolean;
  backupCodes: string[];
}

// Generate a simple 6-digit code (in production, use TOTP like Google Authenticator)
export function generateTwoFactorCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function enableTwoFactorAuth(employeeId: string): Promise<{ secret: string; backupCodes: string[] }> {
  const supabase = getSupabaseAdmin();

  // Generate secret (in production, use a proper TOTP library)
  const secret = Array.from({ length: 32 }, () =>
    Math.floor(Math.random() * 36).toString(36)
  ).join('');

  // Generate 10 backup codes
  const backupCodes = Array.from({ length: 10 }, () =>
    Array.from({ length: 8 }, () =>
      Math.floor(Math.random() * 36).toString(36)
    ).join('')
  );

  await supabase
    .from('employees')
    .update({
      two_factor_secret: secret,
      two_factor_enabled: true,
      two_factor_backup_codes: backupCodes,
    })
    .eq('id', employeeId);

  return { secret, backupCodes };
}

export async function verifyTwoFactorCode(employeeId: string, code: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();

  const { data: employee } = await supabase
    .from('employees')
    .select('two_factor_secret, two_factor_backup_codes')
    .eq('id', employeeId)
    .single();

  if (!employee) {
    return false;
  }

  // Check if it's a backup code
  const backupCodes = (employee as any).two_factor_backup_codes || [];
  if (backupCodes.includes(code)) {
    // Remove used backup code
    const updatedCodes = backupCodes.filter((c: string) => c !== code);
    await supabase
      .from('employees')
      .update({ two_factor_backup_codes: updatedCodes })
      .eq('id', employeeId);
    return true;
  }

  // In production, verify TOTP code using the secret
  // For now, just a placeholder
  return false;
}

// =====================================================
// FORCE PASSWORD CHANGE
// =====================================================

export async function requirePasswordChange(
  employeeId: string,
  reason: 'first_login' | 'security_policy' | 'compromised' | 'expired'
): Promise<void> {
  const supabase = getSupabaseAdmin();

  await supabase
    .from('employees')
    .update({
      password_change_required: true,
      password_change_reason: reason,
      password_change_required_at: new Date().toISOString(),
    })
    .eq('id', employeeId);
}

export async function checkPasswordChangeRequired(employeeId: string): Promise<{
  required: boolean;
  reason?: string;
}> {
  const supabase = getSupabaseAdmin();

  const { data: employee } = await supabase
    .from('employees')
    .select('password_change_required, password_change_reason, last_password_change')
    .eq('id', employeeId)
    .single();

  if (!employee) {
    return { required: false };
  }

  // Check if explicitly required
  if ((employee as any).password_change_required) {
    return {
      required: true,
      reason: (employee as any).password_change_reason,
    };
  }

  // Check if password is too old (90 days)
  const lastChange = (employee as any).last_password_change;
  if (lastChange) {
    const daysSinceChange = (Date.now() - new Date(lastChange).getTime()) / (1000 * 60 * 60 * 24);
    if (daysSinceChange > 90) {
      return {
        required: true,
        reason: 'Password expired (90 days)',
      };
    }
  }

  return { required: false };
}

export async function completePasswordChange(employeeId: string): Promise<void> {
  const supabase = getSupabaseAdmin();

  await supabase
    .from('employees')
    .update({
      password_change_required: false,
      password_change_reason: null,
      password_change_required_at: null,
      last_password_change: new Date().toISOString(),
    })
    .eq('id', employeeId);
}

// =====================================================
// PASSWORD HISTORY
// =====================================================

export async function addPasswordToHistory(
  employeeId: string,
  passwordHash: string
): Promise<void> {
  const supabase = getSupabaseAdmin();

  await supabase.from('password_history').insert({
    employee_id: employeeId,
    password_hash: passwordHash,
    created_at: new Date().toISOString(),
  });

  // Keep only last 5 passwords
  const { data: history } = await supabase
    .from('password_history')
    .select('id, created_at')
    .eq('employee_id', employeeId)
    .order('created_at', { ascending: false });

  if (history && history.length > 5) {
    const idsToDelete = history.slice(5).map(h => (h as any).id);
    await supabase
      .from('password_history')
      .delete()
      .in('id', idsToDelete);
  }
}

export async function checkPasswordReuse(
  employeeId: string,
  newPasswordHash: string
): Promise<boolean> {
  const supabase = getSupabaseAdmin();

  const { data: history } = await supabase
    .from('password_history')
    .select('password_hash')
    .eq('employee_id', employeeId)
    .order('created_at', { ascending: false })
    .limit(5);

  if (!history) {
    return false;
  }

  // Check if new password matches any of the last 5
  for (const record of history) {
    if ((record as any).password_hash === newPasswordHash) {
      return true;
    }
  }

  return false;
}
