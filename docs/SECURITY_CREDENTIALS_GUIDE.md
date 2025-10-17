# Security & Credentials Management Guide
**2 Seasons HVAC System**
**Date:** October 13, 2025

---

## Executive Summary

This document provides comprehensive guidance on managing sensitive credentials and maintaining security best practices for the 2 Seasons HVAC management system.

### Current Status
✅ **.env file is properly gitignored** (confirmed: `.env*` in .gitignore)
✅ **No .env files found in git history** (verified: never committed)
⚠️ **Credentials should be rotated** (best practice after security audit)

---

## Table of Contents
1. [Environment Variables Security](#environment-variables-security)
2. [Credential Rotation Checklist](#credential-rotation-checklist)
3. [Production Deployment](#production-deployment)
4. [Development Best Practices](#development-best-practices)
5. [Security Monitoring](#security-monitoring)

---

## Environment Variables Security

### Current Environment Variables

The `.env` file contains the following sensitive credentials:

#### Database Credentials
- `DATABASE_URL` - PostgreSQL connection string
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anon/public key
- `SUPABASE_SERVICE_ROLE_KEY` - **CRITICAL** Full database access

#### Authentication
- `JWT_SECRET` - JWT signing secret

#### Payment Processing
- `STRIPE_SECRET_KEY` - Stripe secret key
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` - Stripe publishable key
- `STRIPE_WEBHOOK_SECRET` - Stripe webhook verification

#### SMS/Communication
- `TWILIO_ACCOUNT_SID` - Twilio account identifier
- `TWILIO_AUTH_TOKEN` - Twilio authentication token
- `TWILIO_PHONE_NUMBER` - Twilio phone number

#### Email
- `RESEND_API_KEY` - Resend email service API key

#### Mapping
- `NEXT_PUBLIC_MAPBOX_TOKEN` - Mapbox access token

#### Integrations
- `QUICKBOOKS_CLIENT_ID` - QuickBooks OAuth client ID
- `QUICKBOOKS_CLIENT_SECRET` - QuickBooks OAuth secret
- `QUICKBOOKS_REDIRECT_URI` - QuickBooks OAuth redirect
- `PLAID_CLIENT_ID` - Plaid client identifier
- `PLAID_SECRET` - Plaid secret key
- `PLAID_ENVIRONMENT` - Plaid environment (sandbox/production)

---

## Credential Rotation Checklist

### When to Rotate Credentials

Rotate credentials immediately if:
- ✅ Security audit completed (like this one)
- Security breach suspected
- Credentials exposed in logs
- Employee with access leaves
- Third-party integration changes
- Annually as best practice

### Rotation Priority Order

#### 🔴 IMMEDIATE (Rotate within 24 hours)
1. **SUPABASE_SERVICE_ROLE_KEY** - Full database access
2. **JWT_SECRET** - Authentication tokens
3. **STRIPE_SECRET_KEY** - Payment processing
4. **DATABASE_URL password** - Direct database access

#### 🟡 HIGH PRIORITY (Rotate within 1 week)
5. **TWILIO_AUTH_TOKEN** - SMS capabilities
6. **QUICKBOOKS_CLIENT_SECRET** - Financial data access
7. **PLAID_SECRET** - Bank account access
8. **RESEND_API_KEY** - Email sending

#### 🟢 MEDIUM PRIORITY (Rotate within 1 month)
9. **STRIPE_WEBHOOK_SECRET** - Can regenerate
10. **NEXT_PUBLIC_MAPBOX_TOKEN** - Public token, lower risk

---

## Rotation Instructions

### 1. Supabase Service Role Key

```bash
# 1. Go to Supabase Dashboard
https://supabase.com/dashboard/project/YOUR_PROJECT/settings/api

# 2. Under "Project API keys", click "Reveal" on Service role
# 3. Click "Roll" to generate new key
# 4. Update .env file:
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.NEW_KEY...

# 5. Restart application
npm run dev

# 6. Old key is immediately invalidated
```

**Impact:** All server-side database operations will fail until updated.

---

### 2. JWT Secret

```bash
# 1. Generate new secret:
node -e "console.log(require('crypto').randomBytes(64).toString('base64'))"

# 2. Update .env:
JWT_SECRET=NEW_SECRET_HERE

# 3. Restart application
# ⚠️ WARNING: All existing user sessions will be invalidated
# Users will need to log in again
```

**Impact:** All logged-in users will be logged out.

---

### 3. Stripe Secret Key

```bash
# 1. Go to Stripe Dashboard
https://dashboard.stripe.com/apikeys

# 2. Click "Create secret key"
# 3. Name it "2seasons-hvac-production" or similar
# 4. Copy the new key (shown once)
# 5. Update .env:
STRIPE_SECRET_KEY=sk_live_NEW_KEY...

# 6. Delete old key in Stripe Dashboard
# 7. Restart application
```

**Impact:** Payment processing will fail until updated.

---

### 4. Database Password

```bash
# 1. Go to Supabase Dashboard
https://supabase.com/dashboard/project/YOUR_PROJECT/settings/database

# 2. Under "Connection string", click "Reset database password"
# 3. Save new password securely
# 4. Update DATABASE_URL in .env:
DATABASE_URL=postgresql://postgres:NEW_PASSWORD@...

# 5. Update any other services using this password
# 6. Restart application
```

**Impact:** All database connections will fail until updated.

---

### 5. Twilio Auth Token

```bash
# 1. Go to Twilio Console
https://console.twilio.com/

# 2. Navigate to Account > API Keys & Tokens
# 3. Click "Create new Auth Token"
# 4. Update .env:
TWILIO_AUTH_TOKEN=NEW_TOKEN_HERE

# 5. Deactivate old token
# 6. Restart application
```

**Impact:** SMS sending will fail until updated.

---

### 6. QuickBooks Credentials

```bash
# 1. Go to QuickBooks Developer
https://developer.intuit.com/app/developer/dashboard

# 2. Select your app
# 3. Go to "Keys & OAuth"
# 4. Click "Reset" to generate new Client Secret
# 5. Update .env:
QUICKBOOKS_CLIENT_SECRET=NEW_SECRET_HERE

# 6. Restart application
# ⚠️ Users will need to reconnect QuickBooks
```

**Impact:** QuickBooks integration will need re-authorization.

---

### 7. Plaid Secret

```bash
# 1. Go to Plaid Dashboard
https://dashboard.plaid.com/team/keys

# 2. Click "Roll" next to secret
# 3. Update .env:
PLAID_SECRET=NEW_SECRET_HERE

# 4. Restart application
```

**Impact:** Bank account connections may need re-verification.

---

### 8. Resend API Key

```bash
# 1. Go to Resend Dashboard
https://resend.com/api-keys

# 2. Create new API key
# 3. Update .env:
RESEND_API_KEY=re_NEW_KEY_HERE

# 4. Delete old key
# 5. Restart application
```

**Impact:** Email sending will fail until updated.

---

### 9. Stripe Webhook Secret

```bash
# 1. Go to Stripe Dashboard
https://dashboard.stripe.com/webhooks

# 2. Click on your webhook endpoint
# 3. Click "Roll secret"
# 4. Update .env:
STRIPE_WEBHOOK_SECRET=whsec_NEW_SECRET_HERE

# 5. Test webhook
# 6. Restart application
```

**Impact:** Webhook events will be rejected until updated.

---

### 10. Mapbox Token

```bash
# 1. Go to Mapbox Account
https://account.mapbox.com/access-tokens/

# 2. Create new public token
# 3. Update .env:
NEXT_PUBLIC_MAPBOX_TOKEN=pk.NEW_TOKEN_HERE

# 4. Delete old token
# 5. Redeploy frontend (no restart needed for public tokens)
```

**Impact:** Maps will fail to load until updated.

---

## Production Deployment

### ❌ NEVER Do This

```bash
# DON'T commit .env to git
git add .env  # ❌ NEVER

# DON'T share .env via email/chat
# DON'T store .env in cloud storage (Dropbox, Google Drive)
# DON'T screenshot .env with credentials visible
# DON'T paste .env contents in support tickets
```

---

### ✅ Best Practices

#### Use Platform-Specific Secret Management

**Vercel (Recommended for Next.js)**
```bash
# Install Vercel CLI
npm i -g vercel

# Add secrets via CLI
vercel env add SUPABASE_SERVICE_ROLE_KEY production
vercel env add JWT_SECRET production
# ... add all secrets

# Or use Vercel Dashboard:
# https://vercel.com/your-team/your-project/settings/environment-variables
```

**AWS Secrets Manager**
```bash
# Store secrets in AWS
aws secretsmanager create-secret \
  --name 2seasons/production/database \
  --secret-string '{"url":"postgresql://...","password":"..."}'

# Retrieve in application
const secret = await secretsManager.getSecretValue({
  SecretId: '2seasons/production/database'
}).promise();
```

**HashiCorp Vault**
```bash
# Store secrets in Vault
vault kv put secret/2seasons/production \
  supabase_key="..." \
  jwt_secret="..."

# Retrieve in application
const secrets = await vault.read('secret/data/2seasons/production');
```

---

### Environment-Specific Files

```bash
# Development
.env.local          # ✅ Local development (gitignored)
.env.development    # ✅ Development-specific settings

# Staging
.env.staging        # ✅ Staging environment

# Production
# ❌ NO FILE - Use platform secret management
```

---

## Development Best Practices

### Local Development Setup

```bash
# 1. Clone repository
git clone https://github.com/yourusername/2seasons.git

# 2. Create .env.local (NOT .env)
cp .env.example .env.local

# 3. Get credentials from team lead
# (via secure channel - password manager, Vault, etc.)

# 4. NEVER commit .env.local
git status  # Should not show .env.local
```

---

### Create .env.example Template

Create `/Users/mrizzo/Desktop/2seasons/.env.example`:

```bash
# Database
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@...
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_KEY

# Authentication
JWT_SECRET=YOUR_JWT_SECRET

# Stripe
STRIPE_SECRET_KEY=sk_test_YOUR_KEY
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_YOUR_KEY
STRIPE_WEBHOOK_SECRET=whsec_YOUR_SECRET

# Twilio
TWILIO_ACCOUNT_SID=YOUR_SID
TWILIO_AUTH_TOKEN=YOUR_TOKEN
TWILIO_PHONE_NUMBER=+1XXXXXXXXXX

# Resend
RESEND_API_KEY=re_YOUR_KEY

# Mapbox
NEXT_PUBLIC_MAPBOX_TOKEN=pk.YOUR_TOKEN

# QuickBooks
QUICKBOOKS_CLIENT_ID=YOUR_CLIENT_ID
QUICKBOOKS_CLIENT_SECRET=YOUR_SECRET
QUICKBOOKS_REDIRECT_URI=http://localhost:3000/api/integrations/quickbooks/callback

# Plaid
PLAID_CLIENT_ID=YOUR_CLIENT_ID
PLAID_SECRET=YOUR_SECRET
PLAID_ENVIRONMENT=sandbox
```

---

### Validate Environment Variables on Startup

This validation is already implemented in `/src/lib/env.ts` (created during input validation task).

```typescript
// /src/lib/env.ts validates all required env vars on startup
import { validateEnv } from '@/lib/env';
validateEnv(); // Crashes app if any required vars are missing
```

---

## Security Monitoring

### Audit Logs

Monitor for suspicious access patterns:

```sql
-- Check recent authentication attempts
SELECT
  created_at,
  email,
  success,
  ip_address,
  user_agent
FROM auth_logs
WHERE created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- Check failed login attempts
SELECT
  email,
  COUNT(*) as failed_attempts,
  MAX(created_at) as last_attempt
FROM auth_logs
WHERE success = FALSE
  AND created_at > NOW() - INTERVAL '1 hour'
GROUP BY email
HAVING COUNT(*) > 5;
```

---

### Alert on Suspicious Activity

Set up alerts for:
- Multiple failed login attempts (>5 in 15 min) ✅ Rate limiting implemented
- Database queries from unknown IPs
- Unusual API usage patterns
- Stripe webhook failures
- Database connection errors

---

### Regular Security Checklist

**Weekly:**
- [ ] Review failed login attempts
- [ ] Check error logs for credential issues
- [ ] Verify rate limiting is working

**Monthly:**
- [ ] Review API key usage (Stripe, Twilio, etc.)
- [ ] Check for unused API keys and revoke
- [ ] Audit user permissions
- [ ] Review recent git commits for accidental secrets

**Quarterly:**
- [ ] Rotate all non-critical credentials
- [ ] Security audit
- [ ] Review .gitignore effectiveness
- [ ] Test credential rotation procedures

**Annually:**
- [ ] Rotate ALL credentials
- [ ] Penetration testing
- [ ] Compliance audit (PCI DSS, GDPR)
- [ ] Update this document

---

## Incident Response

### If Credentials Are Compromised

**IMMEDIATE ACTIONS (within 1 hour):**

1. **Identify scope of exposure**
   - What credentials were exposed?
   - When did exposure occur?
   - Who had access?

2. **Rotate compromised credentials immediately**
   - Follow rotation instructions above
   - Start with highest priority (database, payments)

3. **Check for unauthorized access**
   ```sql
   -- Check for suspicious database activity
   SELECT * FROM audit_log
   WHERE created_at > 'TIME_OF_EXPOSURE'
   ORDER BY created_at DESC;

   -- Check for unauthorized payments
   SELECT * FROM payments
   WHERE created_at > 'TIME_OF_EXPOSURE'
   AND status = 'succeeded';
   ```

4. **Notify stakeholders**
   - Inform team lead
   - Notify customers if PII was exposed (GDPR requirement)
   - Contact Stripe/Twilio if payment credentials exposed

5. **Document incident**
   - What happened
   - When discovered
   - Actions taken
   - Lessons learned

---

**SHORT-TERM (within 24 hours):**

6. **Review logs thoroughly**
7. **Force logout all users** (rotate JWT_SECRET)
8. **Enable additional monitoring**
9. **Conduct security review**

---

**LONG-TERM (within 1 week):**

10. **Implement preventive measures**
11. **Update documentation**
12. **Train team on security best practices**
13. **Consider external security audit**

---

## Compliance Requirements

### GDPR (Data Protection)
- ✅ Credentials secured to protect customer PII
- ✅ Audit logging for data access
- Document retention: Keep security logs for 2 years

### PCI DSS (Payment Card Industry)
- ✅ Stripe API keys secured
- ✅ No card data stored locally
- ✅ Webhook signature verification
- Requirement: Rotate credentials every 90 days

### HIPAA (if handling health data)
- Encrypt credentials at rest
- Implement role-based access control
- Maintain audit trails

---

## Emergency Contacts

### Service Provider Support

**Supabase Support**
- Email: support@supabase.io
- Dashboard: https://supabase.com/dashboard

**Stripe Support**
- Phone: 1-888-926-2289 (24/7)
- Email: support@stripe.com
- Dashboard: https://dashboard.stripe.com/support

**Twilio Support**
- Phone: 1-844-814-4627
- Email: help@twilio.com
- Console: https://console.twilio.com

**Vercel Support**
- Email: support@vercel.com
- Dashboard: https://vercel.com/support

---

## Conclusion

Proper credential management is critical for maintaining the security and integrity of the 2 Seasons HVAC system. By following the practices outlined in this guide, you can significantly reduce the risk of security breaches and ensure compliance with industry standards.

### Quick Action Items

1. ✅ Verify .env is in .gitignore
2. ✅ Verify .env never committed to git
3. ⚠️ **ACTION REQUIRED:** Rotate critical credentials (see Checklist)
4. ⚠️ Create .env.example file
5. ⚠️ Set up production secrets in Vercel/AWS
6. ⚠️ Implement monthly security review process

---

**Document Version:** 1.0
**Last Updated:** October 13, 2025
**Next Review:** November 13, 2025
**Maintained By:** Development Team

---

## Appendix: Additional Resources

- [OWASP Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
- [Vercel Environment Variables Docs](https://vercel.com/docs/environment-variables)
- [AWS Secrets Manager](https://aws.amazon.com/secrets-manager/)
- [HashiCorp Vault](https://www.vaultproject.io/)
- [Git Secrets Tool](https://github.com/awslabs/git-secrets)
