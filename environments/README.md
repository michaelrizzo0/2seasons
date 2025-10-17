# Environment Configuration

This directory contains environment configuration files for different deployment environments.

## Files

- `development.env` - Local development configuration
- `staging.env` - Staging environment (pre-production testing)
- `production.env` - Production environment (live system)

## Usage

### Development

```bash
# Copy development config to .env.local
cp environments/development.env .env.local

# Update with your actual values
nano .env.local

# Start development server
npm run dev
```

### Staging

```bash
# Deploy to staging with staging config
vercel --env-file=environments/staging.env --prod=false

# Or use Vercel's environment variables UI
# Settings > Environment Variables > Import .env file
```

### Production

```bash
# NEVER store production secrets in files
# Use Vercel's secure environment variables
vercel env add <KEY>

# Or use environment variables from secure secret manager
```

## Security Best Practices

### 1. Secret Management

- ✅ **DO**: Use environment-specific secrets
- ✅ **DO**: Store secrets in secure secret managers (Vercel Secrets, AWS Secrets Manager)
- ✅ **DO**: Rotate secrets regularly
- ✅ **DO**: Use strong, randomly generated secrets
- ❌ **DON'T**: Commit secrets to version control
- ❌ **DON'T**: Reuse secrets across environments
- ❌ **DON'T**: Share secrets via email or chat

### 2. Generating Secure Secrets

```bash
# JWT Secret (64 characters)
openssl rand -base64 64

# Encryption Key (32 bytes = 256 bits)
openssl rand -base64 32

# Session Secret (64 characters)
openssl rand -hex 64

# General Secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Environment Variable Validation

The application validates required environment variables on startup:

```typescript
// src/lib/config.ts
const requiredEnvVars = [
  'SUPABASE_URL',
  'SUPABASE_ANON_KEY',
  'JWT_SECRET',
  'DATA_ENCRYPTION_KEY'
];

requiredEnvVars.forEach(varName => {
  if (!process.env[varName]) {
    throw new Error(`Missing required environment variable: ${varName}`);
  }
});
```

## Environment Differences

### Development
- Local database (Supabase local)
- Stripe test mode
- Test email addresses
- Debug logging enabled
- Hot reload enabled
- Mock external services (optional)

### Staging
- Separate Supabase project
- Stripe test mode (safe for testing)
- Production-like configuration
- Realistic test data
- Full logging enabled
- Same infrastructure as production

### Production
- Production Supabase project
- Stripe LIVE mode (real payments!)
- Strict security settings
- Minimal logging
- CDN enabled
- Auto-scaling enabled
- High availability configuration

## Feature Flags

Feature flags allow enabling/disabling features without code deployment:

```bash
# Enable feature in development
FEATURE_AI_SCHEDULING=true

# Test in staging first
FEATURE_AI_SCHEDULING=true  # staging.env

# Enable in production after testing
FEATURE_AI_SCHEDULING=true  # production.env
```

Available feature flags:
- `FEATURE_ONLINE_BOOKING` - Customer self-service booking
- `FEATURE_PAYMENT_PROCESSING` - Online payment processing
- `FEATURE_SMS_NOTIFICATIONS` - SMS notifications via Twilio
- `FEATURE_EMAIL_NOTIFICATIONS` - Email notifications
- `FEATURE_AI_SCHEDULING` - AI-powered scheduling (experimental)
- `FEATURE_PREDICTIVE_MAINTENANCE` - Predictive maintenance (experimental)

See `src/lib/feature-flags.ts` for complete list.

## Deployment Checklist

### Before Deploying to Staging

- [ ] Update `NEXT_PUBLIC_APP_VERSION` in staging.env
- [ ] Verify all required environment variables are set
- [ ] Confirm Stripe is in test mode
- [ ] Run database migrations
- [ ] Deploy application
- [ ] Run smoke tests
- [ ] Run E2E test suite
- [ ] Verify error tracking (Sentry)
- [ ] Check monitoring dashboards

### Before Deploying to Production

- [ ] Update `NEXT_PUBLIC_APP_VERSION` in production.env
- [ ] Verify ALL secrets are secure (64+ characters)
- [ ] Confirm Stripe is in LIVE mode
- [ ] Create database backup
- [ ] Run database migrations
- [ ] Deploy using blue-green strategy
- [ ] Run smoke tests on production
- [ ] Verify health checks passing
- [ ] Monitor error rates
- [ ] Monitor performance metrics
- [ ] Verify all integrations working
- [ ] Test critical user flows
- [ ] Announce deployment in team channel

## Troubleshooting

### Environment Variables Not Loading

```bash
# Check if .env.local exists
ls -la .env.local

# Verify syntax (no spaces around =)
cat .env.local | grep "="

# Restart development server
npm run dev
```

### Database Connection Issues

```bash
# Test database connection
psql -h $SUPABASE_DB_HOST -p $SUPABASE_DB_PORT -U $SUPABASE_DB_USER -d $SUPABASE_DB_NAME

# Check if database is accessible
curl -I https://<project>.supabase.co
```

### Stripe Webhook Not Working

```bash
# Verify webhook secret is correct
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# Check webhook signature in logs
```

## Environment Variable Reference

### Required Variables

These MUST be set in all environments:

```bash
# Application
NODE_ENV
NEXT_PUBLIC_APP_URL

# Database
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY

# Security
JWT_SECRET
DATA_ENCRYPTION_KEY
SESSION_SECRET
```

### Optional Variables

These are optional but recommended:

```bash
# Error Tracking
SENTRY_DSN

# Monitoring
NEW_RELIC_LICENSE_KEY

# Analytics
GOOGLE_ANALYTICS_ID
```

## Adding New Environment Variables

1. **Add to all environment files** (development.env, staging.env, production.env)
2. **Add to validation** in `src/lib/config.ts`
3. **Update this README** with description
4. **Update `.env.example`** if present
5. **Document in code** where it's used

## Support

For questions about environment configuration:

1. Check this README
2. Review `src/lib/config.ts` for variable usage
3. Consult the team in #devops Slack channel
4. Contact DevOps lead

## Related Documentation

- [Disaster Recovery Plan](../docs/DISASTER_RECOVERY.md)
- [Deployment Guide](../docs/DEPLOYMENT.md)
- [Security Documentation](../docs/SECURITY.md)
- [Database Documentation](../docs/DATABASE.md)
