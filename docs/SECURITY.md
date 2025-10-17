# Security & Authentication Documentation

## Overview

The 2 Seasons application implements comprehensive security measures to protect employee accounts and sensitive business data. This document outlines all security features, configuration options, and best practices.

## Table of Contents

- [Security Features](#security-features)
- [Password Requirements](#password-requirements)
- [Rate Limiting](#rate-limiting)
- [Two-Factor Authentication (2FA)](#two-factor-authentication-2fa)
- [Session Management](#session-management)
- [Failed Login Tracking](#failed-login-tracking)
- [Suspicious Activity Detection](#suspicious-activity-detection)
- [Password History & Reuse Prevention](#password-history--reuse-prevention)
- [Database Schema](#database-schema)
- [Configuration](#configuration)
- [Best Practices](#best-practices)
- [Incident Response](#incident-response)

## Security Features

### Implemented Security Measures

✅ **Password Strength Validation**
- Minimum 12 characters
- Requires uppercase, lowercase, numbers, and special characters
- Prevents common passwords
- Blocks sequential patterns (abc, 123, qwerty)
- Blocks repeated characters

✅ **Rate Limiting**
- 5 failed attempts per 15 minutes
- 30-minute lockout after exceeding limit
- IP-based and email-based tracking
- Automatic cleanup of old entries

✅ **Failed Login Tracking**
- Logs all failed login attempts with:
  - Email, IP address, user agent
  - Timestamp and failure reason
  - Stored for 90 days

✅ **Suspicious Activity Detection**
- Brute force attempt detection
- Unusual login hour monitoring (outside 6 AM - 10 PM)
- Rapid request detection
- Multi-account access from same IP
- Automatic severity classification

✅ **Session Timeout**
- 30-minute idle timeout
- 8-hour maximum session duration
- 5-minute warning before timeout
- Automatic session cleanup

✅ **Two-Factor Authentication (2FA)**
- Required for CEO, Admin, Manager roles
- TOTP-based (Time-based One-Time Password)
- 10 backup codes provided
- Optional for other roles

✅ **Force Password Change**
- On first login for admin/CEO/manager
- After security breach
- Every 90 days (password expiry)
- Customizable by policy

✅ **Password History**
- Prevents reuse of last 5 passwords
- Stored as hashed values
- Automatic cleanup of old entries

## Password Requirements

### Default Policy

```typescript
{
  minLength: 12,
  requireUppercase: true,
  requireLowercase: true,
  requireNumbers: true,
  requireSpecialChars: true,
  preventCommonPasswords: true
}
```

### Password Strength Scoring

Passwords are scored on a 0-100 scale:

- **0-39: Weak** ❌ Not allowed
- **40-59: Fair** ⚠️ Allowed but discouraged
- **60-79: Good** ✅ Recommended
- **80-100: Strong** ✅ Excellent

### Examples

❌ **Bad Passwords:**
- `password123` - Too common
- `Password1` - Too short, no special chars
- `aaaaaa111111` - Repeated characters
- `qwerty123456` - Sequential pattern

✅ **Good Passwords:**
- `Tr0ub4dor&3Moon` - 14 chars, mixed case, numbers, special
- `C0rrect-H0rse-Battery-St4ple` - Long, memorable, complex
- `M!k3$2025@Secure` - 15 chars, all requirements met

## Rate Limiting

### Configuration

```typescript
{
  maxAttempts: 5,           // Maximum failed attempts
  windowMs: 900000,         // 15 minutes
  blockDurationMs: 1800000  // 30 minutes lockout
}
```

### How It Works

1. Each failed login attempt is counted
2. After 5 failures within 15 minutes, the account is temporarily locked
3. User must wait 30 minutes before trying again
4. Successful login resets the counter
5. Tracking is by both IP address and email address

### Error Messages

```
Too many failed login attempts. Account temporarily locked.
Please try again in 23 minutes.
```

## Two-Factor Authentication (2FA)

### Required Roles

- CEO
- Admin
- Manager

### Optional Roles

- Technician
- Office Staff
- Sales
- Service Coordinator

### Setup Process

1. Employee enables 2FA in account settings
2. System generates TOTP secret
3. System provides 10 backup codes
4. Employee scans QR code with authenticator app
5. Employee enters verification code to confirm
6. 2FA is now active

### Login with 2FA

1. Enter email and password
2. If valid, prompted for 2FA code
3. Enter 6-digit code from authenticator app
4. Or use one of the 10 backup codes
5. Access granted

### Backup Codes

- 10 codes generated during setup
- Each code can only be used once
- Stored hashed in database
- Display codes for user to save securely
- Generate new codes if lost

## Session Management

### Session Timeout Configuration

```typescript
{
  maxIdleTime: 30 * 60 * 1000,    // 30 minutes idle
  maxSessionTime: 8 * 60 * 60 * 1000,  // 8 hours max
  warningTime: 5 * 60 * 1000      // 5 minute warning
}
```

### Session Tracking

Sessions are tracked in-memory (consider Redis for production):

- Last activity timestamp
- Session start time
- Employee ID

### Timeout Scenarios

1. **Idle Timeout**: User inactive for 30 minutes → logged out
2. **Max Duration**: Session exceeds 8 hours → logged out
3. **Manual Logout**: User clicks logout → session destroyed

### Activity Refresh

Session is refreshed on every authenticated request:
- Page navigation
- API calls
- Form submissions

## Failed Login Tracking

### Logged Information

```typescript
{
  email: string,
  ipAddress: string,
  userAgent: string,
  timestamp: Date,
  reason: 'Invalid email' | 'Invalid password' | 'Account not activated'
}
```

### Storage

- Table: `failed_login_attempts`
- Retention: 90 days
- Indexed by: email, IP address, timestamp

### Use Cases

- Security auditing
- Brute force detection
- User support (account lockout help)
- Compliance reporting

## Suspicious Activity Detection

### Detection Rules

1. **Brute Force**
   - 3+ failed attempts in 15 minutes → Medium severity
   - 5+ failed attempts in 15 minutes → High severity

2. **Unusual Hours**
   - Login attempt outside 6 AM - 10 PM → Low severity

3. **Rapid Requests**
   - 10+ requests from same IP in 5 minutes → High severity

4. **Multiple Accounts**
   - Same IP accessing multiple accounts → Medium severity

### Severity Levels

- **Low**: Logged, no action
- **Medium**: Logged, flagged for review
- **High**: Logged, email alert to security team
- **Critical**: Logged, immediate alert, account may be locked

### Response Actions

1. Log activity to `suspicious_activities` table
2. Flag employee account for review
3. Send alert for high/critical severity
4. Optional: Temporarily lock account
5. Security team investigates

### Example Alert

```
🚨 SECURITY ALERT

Type: brute_force
Severity: high
Email: john@example.com
IP: 192.168.1.100
Description: 5 failed login attempts in the last 15 minutes
```

## Password History & Reuse Prevention

### Policy

- Stores last 5 passwords (hashed)
- Prevents reuse of any of last 5 passwords
- Automatic cleanup of older entries

### Storage

```sql
CREATE TABLE password_history (
  id UUID PRIMARY KEY,
  employee_id UUID REFERENCES employees(id),
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE
);
```

### How It Works

1. When password is changed, old hash is saved to history
2. When setting new password, system checks last 5 hashes
3. If match found, reject with error
4. Only keep 5 most recent entries per employee

## Database Schema

### New Tables

#### 1. `failed_login_attempts`

```sql
CREATE TABLE failed_login_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL,
  ip_address VARCHAR(45),
  user_agent TEXT,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### 2. `suspicious_activities`

```sql
CREATE TABLE suspicious_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID REFERENCES employees(id),
  email VARCHAR(255) NOT NULL,
  ip_address VARCHAR(45),
  activity_type VARCHAR(50) NOT NULL,
  severity VARCHAR(20) NOT NULL,
  description TEXT NOT NULL,
  metadata JSONB,
  detected_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  investigated BOOLEAN DEFAULT FALSE,
  investigated_at TIMESTAMP WITH TIME ZONE,
  investigated_by UUID REFERENCES employees(id),
  investigation_notes TEXT
);
```

#### 3. `password_history`

```sql
CREATE TABLE password_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES employees(id),
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### 4. `security_settings`

```sql
CREATE TABLE security_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key VARCHAR(100) UNIQUE NOT NULL,
  setting_value JSONB NOT NULL,
  description TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_by UUID REFERENCES employees(id)
);
```

### Modified Tables

#### `employees` - New Columns

```sql
ALTER TABLE employees ADD COLUMN IF NOT EXISTS
  -- Two-Factor Authentication
  two_factor_enabled BOOLEAN DEFAULT FALSE,
  two_factor_secret TEXT,
  two_factor_backup_codes TEXT[],

  -- Password Change Management
  password_change_required BOOLEAN DEFAULT FALSE,
  password_change_reason TEXT,
  password_change_required_at TIMESTAMP WITH TIME ZONE,
  last_password_change TIMESTAMP WITH TIME ZONE;
```

## Configuration

### Environment Variables

```bash
# JWT Secret (CRITICAL - Change in production!)
JWT_SECRET=your-secure-random-secret-here

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### Security Settings (Database)

Update via `security_settings` table:

```sql
-- Password Requirements
INSERT INTO security_settings (setting_key, setting_value, description)
VALUES ('password_requirements', '{
  "minLength": 12,
  "requireUppercase": true,
  "requireLowercase": true,
  "requireNumbers": true,
  "requireSpecialChars": true,
  "preventCommonPasswords": true
}', 'Password strength requirements');

-- Rate Limiting
INSERT INTO security_settings (setting_key, setting_value)
VALUES ('rate_limiting', '{
  "maxAttempts": 5,
  "windowMinutes": 15,
  "blockDurationMinutes": 30
}');

-- Session Timeout
INSERT INTO security_settings (setting_key, setting_value)
VALUES ('session_timeout', '{
  "maxIdleMinutes": 30,
  "maxSessionHours": 8,
  "warningMinutes": 5
}');

-- 2FA Required Roles
INSERT INTO security_settings (setting_key, setting_value)
VALUES ('two_factor_required_roles', '{
  "roles": ["CEO", "Admin", "Manager"]
}');
```

## Best Practices

### For Administrators

1. **Regular Audits**
   - Review `failed_login_attempts` weekly
   - Investigate all high/critical `suspicious_activities`
   - Check for unusual patterns

2. **Security Settings**
   - Keep JWT_SECRET secure and rotate every 90 days
   - Review and adjust rate limiting based on usage
   - Monitor false positive rates

3. **Employee Management**
   - Enforce 2FA for sensitive roles
   - Disable accounts immediately when employees leave
   - Regular security awareness training

4. **Incident Response**
   - Have a plan for security breaches
   - Know how to force password resets
   - Monitor alerts actively

### For Employees

1. **Strong Passwords**
   - Use a password manager
   - Create unique passwords for each account
   - Aim for "Strong" rating (80+ score)

2. **2FA Setup**
   - Enable 2FA even if not required
   - Save backup codes securely
   - Use reputable authenticator apps (Google Authenticator, Authy)

3. **Session Security**
   - Lock computer when away
   - Logout when done
   - Don't save passwords in browser on shared computers

4. **Reporting**
   - Report suspicious emails immediately
   - Report unexpected lockouts
   - Report any security concerns to IT

## Incident Response

### Security Breach Detected

1. **Immediate Actions**
   ```typescript
   // Force password change for all affected accounts
   await requirePasswordChange(employeeId, 'compromised');

   // Invalidate all sessions
   await destroyAllSessions();

   // Review suspicious activities
   const activities = await getRecentSuspiciousActivities();
   ```

2. **Investigation**
   - Review audit logs
   - Check failed login attempts
   - Identify compromised accounts
   - Determine breach scope

3. **Remediation**
   - Reset passwords for affected accounts
   - Enable 2FA for all sensitive roles
   - Update security policies if needed
   - Patch vulnerabilities

4. **Communication**
   - Notify affected employees
   - Document incident
   - Update security procedures

### Account Lockout Support

If employee is locked out:

1. Verify identity (phone, email, or in-person)
2. Check failed login attempts:
   ```sql
   SELECT * FROM failed_login_attempts
   WHERE email = 'employee@example.com'
   ORDER BY timestamp DESC LIMIT 10;
   ```
3. Reset rate limit:
   ```typescript
   resetRateLimit(email);
   ```
4. Send password reset link if needed

### Suspicious Activity Review

Weekly review process:

```sql
-- Get uninvestigated high/critical activities
SELECT * FROM suspicious_activities
WHERE investigated = FALSE
  AND severity IN ('high', 'critical')
ORDER BY detected_at DESC;
```

For each activity:
1. Review employee account history
2. Check IP address reputation
3. Contact employee if needed
4. Mark as investigated with notes

## Monitoring & Maintenance

### Scheduled Jobs

Run these regularly:

1. **Cleanup Old Logs** (Weekly)
   ```sql
   SELECT cleanup_old_security_logs();
   ```

2. **Rate Limit Cleanup** (Hourly)
   ```typescript
   cleanupRateLimitStore();
   ```

3. **Password Expiry Check** (Daily)
   ```typescript
   checkPasswordExpirations();
   ```

### Metrics to Track

- Failed login rate
- Lockout frequency
- 2FA adoption rate
- Password strength distribution
- Suspicious activity trends

### Alerts to Configure

- 5+ failed logins for same account in 1 hour
- 3+ high severity suspicious activities in 1 day
- Any critical severity activity
- Unusual spike in failed logins (10x normal)

## Migration

To set up security features:

```bash
# Run the security setup script
npm run db:setup-security

# Or use tsx directly
npx tsx scripts/setup-security-tables.ts
```

This will:
- Add security columns to employees table
- Create security tables
- Insert default security settings
- Create cleanup functions

## Support

For security questions or concerns:

- **Email**: security@2seasonsheating.com
- **Phone**: (555) 123-4567
- **Emergency**: Contact CEO directly

---

**Last Updated**: October 2025
**Version**: 1.0
**Reviewed By**: Security Team
