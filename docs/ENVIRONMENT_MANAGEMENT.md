# Environment Management Guide

## Overview

This guide describes how to manage different environments (development, staging, production) for the 2 Seasons HVAC application, including configuration, deployment, and best practices.

## Environments

### Development (Local)

**Purpose**: Local development and testing

**Infrastructure**:
- Local Next.js dev server (`localhost:3000`)
- Supabase local instance or dev project
- Redis local instance (optional)
- Mock external services (optional)

**Configuration**: `environments/development.env`

**Characteristics**:
- Hot reload enabled
- Debug logging
- Permissive rate limiting
- Test payment mode (Stripe test keys)
- Local file storage
- Feature flags all enabled

**Access**:
- Only developers on local machines
- No public access

---

### Staging (Pre-Production)

**Purpose**: Final testing before production deployment

**Infrastructure**:
- Vercel preview deployment
- Separate Supabase project
- Upstash Redis (staging)
- S3 staging bucket

**Configuration**: `environments/staging.env`

**URL**: `https://staging.2seasons.com`

**Characteristics**:
- Identical to production infrastructure
- Stripe test mode (safe testing)
- Real external integrations
- Full logging enabled
- Realistic test data
- All features enabled for testing

**Access**:
- Development team
- QA team
- Product managers
- Selected beta testers

---

### Production (Live)

**Purpose**: Live application serving real customers

**Infrastructure**:
- Vercel production deployment
- Production Supabase project
- Upstash Redis (production)
- S3 production bucket
- CloudFront CDN

**Configuration**: `environments/production.env`

**URL**: `https://app.2seasons.com`

**Characteristics**:
- Stripe LIVE mode (real payments!)
- Strict security settings
- Minimal logging
- High availability
- Auto-scaling
- Performance optimization
- Monitoring and alerting

**Access**:
- Real customers
- Authorized administrators only

## Configuration Management

### Environment Files

```
environments/
├── development.env      # Local development
├── staging.env          # Staging environment
├── production.env       # Production environment (templates only!)
└── README.md           # Configuration guide
```

### Environment Variables Structure

```bash
# Application
NODE_ENV=production
NEXT_PUBLIC_APP_URL=https://app.2seasons.com

# Database
NEXT_PUBLIC_SUPABASE_URL=https://project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...

# Security
JWT_SECRET=your-secure-secret
DATA_ENCRYPTION_KEY=your-encryption-key

# External Services
STRIPE_SECRET_KEY=sk_live_...
TWILIO_ACCOUNT_SID=AC...
RESEND_API_KEY=re_...

# Feature Flags
FEATURE_ONLINE_BOOKING=true
FEATURE_AI_SCHEDULING=false
```

### Setting Up Environment

#### Development

```bash
# 1. Copy development template
cp environments/development.env .env.local

# 2. Update with your values
nano .env.local

# 3. Start Supabase locally (optional)
supabase start

# 4. Run development server
npm run dev
```

#### Staging

```bash
# Deploy to Vercel with staging config
vercel --env-file=environments/staging.env

# Or set environment variables in Vercel dashboard:
# Settings > Environment Variables > Preview
```

#### Production

```bash
# NEVER store production secrets in files!
# Use Vercel's environment variable management

# Add secrets via CLI
vercel env add JWT_SECRET production

# Or via Vercel dashboard:
# Settings > Environment Variables > Production
```

## Feature Flags

Feature flags allow enabling/disabling features without code changes.

### Available Feature Flags

```typescript
// Core Features
FEATURE_ONLINE_BOOKING=true
FEATURE_PAYMENT_PROCESSING=true
FEATURE_SMS_NOTIFICATIONS=true
FEATURE_EMAIL_NOTIFICATIONS=true

// Experimental Features
FEATURE_AI_SCHEDULING=false
FEATURE_PREDICTIVE_MAINTENANCE=false
FEATURE_VOICE_BOOKING=false
```

### Feature Flag Rollout Strategy

1. **Develop**: Implement feature with flag disabled
2. **Development**: Enable flag in development, test thoroughly
3. **Staging**: Enable flag in staging, run E2E tests
4. **Canary Production**: Enable for 10% of users
5. **Full Production**: Enable for 100% after monitoring

### Using Feature Flags in Code

```typescript
import { featureFlags, FeatureFlag } from '@/lib/feature-flags';

// Check if feature is enabled
if (featureFlags.isEnabled(FeatureFlag.AI_SCHEDULING)) {
  // Use AI scheduling
} else {
  // Use traditional scheduling
}

// React Hook
import { useFeatureFlag } from '@/lib/feature-flags';

function BookingComponent() {
  const aiSchedulingEnabled = useFeatureFlag(FeatureFlag.AI_SCHEDULING, {
    userId: currentUser.id,
    userRole: currentUser.role
  });

  if (aiSchedulingEnabled) {
    return <AIScheduling />;
  }

  return <TraditionalScheduling />;
}

// HOC
import { withFeatureFlag } from '@/lib/feature-flags';

const AISchedulingComponent = withFeatureFlag(
  AIScheduling,
  FeatureFlag.AI_SCHEDULING,
  <div>Feature not available</div>
);
```

## Deployment Workflow

### Development → Staging

```bash
# 1. Merge feature branch to staging branch
git checkout staging
git merge feature/new-feature

# 2. Run tests
npm run test:all

# 3. Deploy to staging
git push origin staging

# Vercel automatically deploys staging branch

# 4. Run E2E tests against staging
PLAYWRIGHT_BASE_URL=https://staging.2seasons.com npm run test:e2e

# 5. Manual QA testing
# - Test critical user flows
# - Verify integrations
# - Check performance
```

### Staging → Production

```bash
# 1. Create release PR
gh pr create --base main --head staging --title "Release v1.0.1"

# 2. Review and approve
# - Code review
# - QA sign-off
# - Product manager approval

# 3. Merge to main
git checkout main
git merge staging

# 4. Create release tag
git tag v1.0.1
git push origin v1.0.1

# 5. Deploy to production
# See BLUE_GREEN_DEPLOYMENT.md for detailed procedure

# 6. Monitor production
# - Check error rates
# - Verify metrics
# - Monitor user feedback
```

## Environment Comparison

| Feature | Development | Staging | Production |
|---------|------------|---------|------------|
| **Purpose** | Local dev | Pre-prod testing | Live system |
| **Database** | Local/Dev project | Staging project | Production project |
| **Payments** | Stripe Test | Stripe Test | Stripe LIVE |
| **Logging** | Debug | Info | Info/Warn |
| **Rate Limiting** | Permissive | Normal | Strict |
| **Caching** | Optional | Enabled | Enabled |
| **CDN** | Disabled | Enabled | Enabled |
| **Monitoring** | Optional | Full | Full |
| **Backups** | No | Daily | Daily + WAL |
| **High Availability** | No | No | Yes |
| **Auto-scaling** | No | No | Yes |

## Data Management

### Test Data

**Development**:
- Minimal seed data
- Fake customer data
- Test appointments
- Mock payment data

**Staging**:
- Realistic test data
- Anonymized production data (if applicable)
- Complete test scenarios
- Edge cases and boundary conditions

**Production**:
- Real customer data
- PCI DSS compliant
- GDPR compliant
- Encrypted at rest

### Data Synchronization

```bash
# NEVER copy production data to development!
# NEVER use production secrets in non-production environments!

# Create sanitized staging data from production (if needed)
./scripts/sanitize-production-data.sh > staging_data.sql

# The script should:
# 1. Remove PII (personally identifiable information)
# 2. Anonymize customer names and emails
# 3. Mask payment information
# 4. Remove authentication tokens
# 5. Scramble phone numbers
```

## Secrets Management

### Development Secrets

- Can use placeholder values
- Store in `.env.local` (gitignored)
- Document required secrets in `environments/development.env`

### Staging Secrets

- Use real but separate credentials
- Store in Vercel environment variables
- Never reuse production secrets

### Production Secrets

- **NEVER** commit to version control
- **NEVER** send via email or chat
- **ALWAYS** use secure secret manager
- **ALWAYS** rotate regularly

#### Storing Production Secrets

**Vercel:**
```bash
vercel env add SECRET_NAME production
```

**AWS Secrets Manager:**
```bash
aws secretsmanager create-secret \
  --name 2seasons/production/jwt-secret \
  --secret-string "your-secret-value"
```

**HashiCorp Vault:**
```bash
vault kv put secret/2seasons/production jwt_secret=your-secret
```

### Secret Rotation

Rotate secrets every:
- JWT secrets: 90 days
- API keys: 90 days
- Database passwords: 180 days
- Encryption keys: Annually

## Troubleshooting

### Issue: Environment variables not loading

```bash
# Check if .env.local exists
ls -la .env.local

# Verify syntax (no spaces around =)
cat .env.local | grep "=" | head -5

# Restart development server
npm run dev
```

### Issue: Wrong environment deployed

```bash
# Check current environment
curl https://app.2seasons.com/api/health | jq '.environment'

# Verify Vercel deployment
vercel env ls

# Check git branch
git branch --show-current
```

### Issue: Feature flag not working

```bash
# Check environment variable
echo $FEATURE_AI_SCHEDULING

# Check feature flag configuration
node -e "
  const { featureFlags, FeatureFlag } = require('./src/lib/feature-flags');
  console.log(featureFlags.getConfig(FeatureFlag.AI_SCHEDULING));
"

# Check in browser console
localStorage.getItem('feature_flag_overrides')
```

## Best Practices

### 1. Environment Parity

Keep staging and production as similar as possible:
- Same infrastructure
- Same configuration structure
- Same external services (separate accounts)
- Same deployment process

### 2. Configuration as Code

- Store configuration templates in version control
- Document all required variables
- Use environment-specific override files
- Never commit secrets

### 3. Gradual Rollouts

- Test in development first
- Deploy to staging for QA
- Use feature flags for production rollout
- Monitor each stage carefully

### 4. Access Control

- Limit production access
- Use principle of least privilege
- Audit access regularly
- Require MFA for production

### 5. Monitoring

- Monitor all environments
- Set up environment-specific alerts
- Track deployment success rates
- Monitor feature flag usage

### 6. Documentation

- Keep environment docs up to date
- Document configuration changes
- Maintain runbooks for common tasks
- Share knowledge with team

## Environment Checklist

### Setting Up New Environment

- [ ] Create Supabase project
- [ ] Set up database schema
- [ ] Configure environment variables
- [ ] Set up Redis cache
- [ ] Configure S3 bucket
- [ ] Set up CDN (if applicable)
- [ ] Configure DNS
- [ ] Set up SSL certificates
- [ ] Configure monitoring
- [ ] Set up error tracking
- [ ] Configure backups
- [ ] Document access procedures
- [ ] Test deployment process

### Before Production Deployment

- [ ] All secrets are unique and secure
- [ ] Backups configured and tested
- [ ] Monitoring configured
- [ ] Alerts configured
- [ ] Health checks working
- [ ] Disaster recovery plan documented
- [ ] Rollback procedure tested
- [ ] Team trained on procedures

## Related Documentation

- [Disaster Recovery Plan](./DISASTER_RECOVERY.md)
- [Blue-Green Deployment](./BLUE_GREEN_DEPLOYMENT.md)
- [Backup Procedures](./BACKUP_PROCEDURES.md)
- [Security Documentation](./SECURITY.md)

---

**Document Version**: 1.0
**Last Updated**: October 2025
**Next Review**: January 2026
**Owner**: DevOps Team
