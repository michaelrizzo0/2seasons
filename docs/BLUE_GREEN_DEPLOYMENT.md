# Blue-Green Deployment Strategy

## Overview

Blue-green deployment is a deployment strategy that reduces downtime and risk by running two identical production environments: **Blue** (current production) and **Green** (new version). Traffic is switched from Blue to Green once the new version is verified, allowing for instant rollback if issues arise.

## Benefits

- **Zero Downtime**: Seamless cutover between versions
- **Instant Rollback**: Quick revert to previous version if issues occur
- **Safe Testing**: Test in production-like environment before cutover
- **Reduced Risk**: New version fully tested before receiving traffic
- **Easy Rollback**: Previous version remains running and ready

## Architecture

```
                        ┌─────────────────┐
                        │   Load Balancer │
                        │   (Cloudflare)  │
                        └────────┬────────┘
                                 │
                    ┌────────────┴────────────┐
                    │                         │
              ┌─────▼─────┐            ┌─────▼─────┐
              │   BLUE    │            │   GREEN   │
              │ (Current) │            │   (New)   │
              │  v1.0.0   │            │  v1.0.1   │
              └───────────┘            └───────────┘
                    │                         │
                    └────────────┬────────────┘
                                 │
                         ┌───────▼────────┐
                         │    Database    │
                         │   (Shared)     │
                         └────────────────┘
```

## Deployment Process

### Phase 1: Preparation

1. **Create Backup**
   ```bash
   # Create database backup before deployment
   ./scripts/database-backup.sh

   # Verify backup
   ls -lh backups/database/backup_*.dump.gz
   ```

2. **Run Tests**
   ```bash
   # Run full test suite
   npm run test:unit
   npm run test:integration
   npm run test:e2e

   # Verify all tests pass
   ```

3. **Review Changes**
   ```bash
   # Review commits since last deployment
   git log v1.0.0..HEAD --oneline

   # Review database migrations
   ls supabase/migrations/*.sql
   ```

### Phase 2: Deploy Green Environment

1. **Deploy New Version**
   ```bash
   # Deploy to Vercel (automatically creates new environment)
   vercel --prod

   # Or deploy to separate URL
   vercel --prod --alias green.2seasons.com
   ```

2. **Run Database Migrations**
   ```bash
   # IMPORTANT: Migrations must be backward compatible!
   # Blue environment must continue to work during Green deployment

   # Apply migrations
   npm run db:migrate

   # Verify migrations
   psql -h $DB_HOST -U $DB_USER -d $DB_NAME -c "SELECT * FROM schema_migrations ORDER BY version DESC LIMIT 5;"
   ```

3. **Verify Green Environment**
   ```bash
   # Health check
   curl -f https://green.2seasons.com/api/health || echo "Health check failed!"

   # Run smoke tests
   npm run test:e2e -- --project=smoke-tests

   # Manual verification
   # - Test login
   # - Create test appointment
   # - Process test payment
   # - Generate test invoice
   # - Verify all integrations
   ```

### Phase 3: Cutover

1. **Gradual Traffic Shift** (Recommended)
   ```bash
   # Shift 10% of traffic to Green
   # Monitor for 15 minutes

   # Shift 50% of traffic to Green
   # Monitor for 15 minutes

   # Shift 100% of traffic to Green
   ```

   **Using Cloudflare Load Balancing:**
   ```yaml
   # Cloudflare Load Balancer Configuration
   pools:
     - name: blue-pool
       origins:
         - name: blue
           address: blue.2seasons.com
           weight: 0.0  # 0% traffic

     - name: green-pool
       origins:
         - name: green
           address: green.2seasons.com
           weight: 1.0  # 100% traffic
   ```

2. **Instant Cutover** (Alternative)
   ```bash
   # Update DNS to point to Green
   # Or update load balancer configuration

   # Verify traffic switch
   curl -I https://app.2seasons.com
   ```

### Phase 4: Monitoring

1. **Monitor Key Metrics** (First 30 minutes critical)
   ```bash
   # Error rate
   # - Should remain below 1%

   # Response time
   # - p95 < 500ms
   # - p99 < 1000ms

   # Success rate
   # - Critical endpoints > 99.5%

   # Database connections
   # - No connection pool exhaustion
   ```

2. **Watch Logs**
   ```bash
   # Vercel logs
   vercel logs --prod

   # Sentry errors
   # Check: https://sentry.io/organizations/2seasons/issues/

   # Database logs
   # Check Supabase dashboard
   ```

3. **User Monitoring**
   ```bash
   # Active users
   # Session duration
   # Bounce rate
   # Feature usage
   ```

### Phase 5: Rollback (If Needed)

If issues are detected, rollback immediately:

```bash
# OPTION 1: Instant DNS/Load Balancer Switch
# Switch traffic back to Blue (takes 30 seconds)

# Cloudflare
# Update load balancer weights:
# Blue: 100%, Green: 0%

# OPTION 2: Vercel Rollback
vercel rollback

# OPTION 3: Database Rollback (if needed)
./scripts/migration-rollback.sh --steps 1

# Verify rollback
curl -I https://app.2seasons.com
# Should show old version

# Monitor for stability
watch -n 5 'curl -s https://app.2seasons.com/api/health | jq .'
```

### Phase 6: Cleanup

After 24-48 hours of stable operation:

```bash
# Tear down Blue environment
# (Keep for 48 hours as safety net)

# Update version tags
git tag v1.0.1
git push origin v1.0.1

# Update documentation
# - CHANGELOG.md
# - version numbers
# - API documentation

# Notify team
# Post in #deployments Slack channel
```

## Database Migration Strategy

### Backward-Compatible Migrations

**Rule**: All migrations must be backward-compatible during blue-green deployment.

#### ✅ Safe Migrations

1. **Adding Tables**
   ```sql
   -- Safe: New table doesn't affect existing code
   CREATE TABLE new_feature (
     id SERIAL PRIMARY KEY,
     name VARCHAR(255)
   );
   ```

2. **Adding Columns with Defaults**
   ```sql
   -- Safe: Old code can ignore new column
   ALTER TABLE customers
   ADD COLUMN loyalty_points INTEGER DEFAULT 0;
   ```

3. **Adding Indexes**
   ```sql
   -- Safe: Improves performance, doesn't break existing queries
   CREATE INDEX idx_customers_email ON customers(email);
   ```

4. **Adding Constraints (Non-Strict)**
   ```sql
   -- Safe: Check constraint allows existing data
   ALTER TABLE appointments
   ADD CONSTRAINT check_future_date
   CHECK (scheduled_at > '2025-01-01' OR scheduled_at IS NULL);
   ```

#### ❌ Unsafe Migrations

1. **Dropping Columns**
   ```sql
   -- UNSAFE: Blue environment still uses this column!
   ALTER TABLE customers DROP COLUMN old_field;

   -- Solution: Two-phase deployment
   -- Phase 1: Stop using column in code (deploy Green)
   -- Phase 2: Drop column in next deployment
   ```

2. **Renaming Columns**
   ```sql
   -- UNSAFE: Blue environment expects old name
   ALTER TABLE customers
   RENAME COLUMN first_name TO given_name;

   -- Solution: Create new column, copy data, update code gradually
   ```

3. **Changing Column Types**
   ```sql
   -- UNSAFE: May break existing queries
   ALTER TABLE appointments
   ALTER COLUMN duration TYPE VARCHAR(50);

   -- Solution: Create new column, migrate data, update code, drop old column
   ```

### Multi-Phase Migration Pattern

For breaking changes, use multi-phase deployment:

**Phase 1**: Add new column
```sql
ALTER TABLE customers
ADD COLUMN given_name VARCHAR(255);

-- Trigger to keep columns in sync
CREATE TRIGGER sync_names
BEFORE INSERT OR UPDATE ON customers
FOR EACH ROW
EXECUTE FUNCTION sync_name_columns();
```

**Phase 2**: Update application code to use new column

**Phase 3**: Migrate existing data
```sql
UPDATE customers
SET given_name = first_name
WHERE given_name IS NULL;
```

**Phase 4**: Drop old column
```sql
ALTER TABLE customers
DROP COLUMN first_name;
```

## Health Checks

### Application Health Check

```typescript
// src/app/api/health/route.ts
export async function GET() {
  const health = {
    status: 'healthy',
    version: process.env.NEXT_PUBLIC_APP_VERSION,
    timestamp: new Date().toISOString(),
    checks: {
      database: await checkDatabase(),
      redis: await checkRedis(),
      stripe: await checkStripe(),
      storage: await checkStorage(),
    }
  };

  const allHealthy = Object.values(health.checks).every(check => check.status === 'healthy');

  return Response.json(health, {
    status: allHealthy ? 200 : 503
  });
}
```

### Load Balancer Health Check Configuration

```yaml
# Cloudflare Load Balancer
health_checks:
  - path: /api/health
    interval: 30  # seconds
    timeout: 5    # seconds
    retries: 2
    expected_codes: "200"
    method: GET

    # Follow redirects
    follow_redirects: true

    # Check specific fields in response
    expected_body: '"status":"healthy"'
```

## Rollout Strategies

### Strategy 1: Canary Deployment (Gradual)

```
Time    | Blue  | Green | Action
--------|-------|-------|--------------------------------
T+0     | 100%  | 0%    | Deploy Green
T+15    | 90%   | 10%   | Monitor for errors
T+30    | 50%   | 50%   | Monitor performance
T+45    | 10%   | 90%   | Final verification
T+60    | 0%    | 100%  | Complete cutover
```

**Advantages:**
- Lowest risk
- Can detect issues with small user subset
- Time to react before full impact

**Disadvantages:**
- Slower deployment
- More complex to manage

### Strategy 2: Instant Cutover

```
Time    | Blue  | Green | Action
--------|-------|-------|--------------------------------
T+0     | 100%  | 0%    | Deploy Green
T+5     | 0%    | 100%  | Instant switch
```

**Advantages:**
- Fastest deployment
- Simplest to execute
- All users get same experience

**Disadvantages:**
- Higher risk
- Issues affect all users immediately

### Strategy 3: Feature Flag Rollout

```typescript
// Combine blue-green with feature flags
if (featureFlags.isEnabled('new_booking_flow', { userId })) {
  // Use new Green version feature
} else {
  // Use existing Blue version feature
}
```

## Monitoring & Alerts

### Critical Metrics to Monitor

1. **Error Rate**
   ```
   Alert if: error_rate > 1% for 5 minutes
   Action: Consider rollback
   ```

2. **Response Time**
   ```
   Alert if: p95_response_time > 1000ms for 10 minutes
   Action: Investigate performance
   ```

3. **Success Rate**
   ```
   Alert if: success_rate < 99% for 5 minutes
   Action: Immediate rollback
   ```

4. **Database Connections**
   ```
   Alert if: active_connections > 80% of pool
   Action: Check for connection leaks
   ```

5. **Memory Usage**
   ```
   Alert if: memory_usage > 90% for 10 minutes
   Action: Check for memory leaks
   ```

### Automated Rollback Triggers

```yaml
# automated-rollback-rules.yml
rules:
  - name: High Error Rate
    condition: error_rate > 5%
    duration: 5m
    action: rollback

  - name: Critical Endpoint Failure
    condition: success_rate(/api/appointments) < 95%
    duration: 2m
    action: rollback

  - name: Database Connection Failure
    condition: db_connection_errors > 10
    duration: 1m
    action: rollback
```

## Deployment Checklist

### Pre-Deployment

- [ ] All tests passing (unit, integration, E2E)
- [ ] Database backup created and verified
- [ ] Migrations are backward-compatible
- [ ] Health checks implemented and tested
- [ ] Rollback plan documented
- [ ] On-call engineer available
- [ ] Stakeholders notified
- [ ] Deployment window scheduled (low-traffic period)

### During Deployment

- [ ] Green environment deployed successfully
- [ ] Health checks passing on Green
- [ ] Smoke tests passing on Green
- [ ] Database migrations applied successfully
- [ ] No errors in Green logs
- [ ] Performance metrics look normal
- [ ] Gradual traffic shift executed
- [ ] Monitoring dashboards actively watched

### Post-Deployment

- [ ] All traffic on Green (100%)
- [ ] Error rates normal (< 1%)
- [ ] Response times acceptable (p95 < 500ms)
- [ ] No user-reported issues
- [ ] Critical user flows tested
- [ ] External integrations working
- [ ] 24-hour stability achieved
- [ ] Blue environment decommissioned
- [ ] Documentation updated
- [ ] Post-mortem completed (if issues occurred)

## Troubleshooting

### Issue: Health Checks Failing

```bash
# Check application logs
vercel logs --prod | grep ERROR

# Check database connectivity
psql -h $DB_HOST -U $DB_USER -d $DB_NAME -c "SELECT 1;"

# Check external services
curl -I https://api.stripe.com
```

### Issue: High Error Rate After Cutover

```bash
# Immediate rollback
# Switch load balancer back to Blue

# Investigate errors
vercel logs --prod | grep ERROR | head -n 100

# Check Sentry
# Review error frequency and patterns
```

### Issue: Performance Degradation

```bash
# Check database query performance
# Review slow query log

# Check Redis cache hit rate
redis-cli INFO stats | grep hit_rate

# Review New Relic APM
# Identify slow endpoints
```

## Best Practices

1. **Always Test Rollback**
   - Practice rollback procedure regularly
   - Ensure team knows rollback process
   - Document rollback in runbook

2. **Monitor Aggressively**
   - Watch metrics closely for first hour
   - Set up alerts for anomalies
   - Have dashboards ready

3. **Deploy During Low Traffic**
   - Schedule deployments for early morning
   - Avoid Fridays and holidays
   - Consider user timezone

4. **Keep Blue Running**
   - Don't tear down Blue immediately
   - Wait 24-48 hours for stability
   - Blue is your safety net

5. **Backward-Compatible Migrations**
   - Never break Blue environment
   - Use multi-phase migrations for breaking changes
   - Test migrations on staging first

6. **Automate Everything**
   - Automate deployment process
   - Automate health checks
   - Automate rollback (when possible)

7. **Communicate**
   - Notify team before deployment
   - Post status updates during deployment
   - Document any issues in post-mortem

## Related Documentation

- [Disaster Recovery Plan](./DISASTER_RECOVERY.md)
- [Database Migrations](./DATABASE.md#migrations)
- [Monitoring & Alerts](./MONITORING.md)
- [Runbooks](./RUNBOOKS.md)

---

**Document Version**: 1.0
**Last Updated**: October 2025
**Next Review**: January 2026
**Owner**: DevOps Team
