# Disaster Recovery Plan

## Overview

This document outlines the disaster recovery (DR) procedures for the 2 Seasons HVAC application. It provides step-by-step guidance for recovering from various disaster scenarios, including database loss, application failures, infrastructure outages, and security incidents.

## Table of Contents

- [Recovery Objectives](#recovery-objectives)
- [Disaster Scenarios](#disaster-scenarios)
- [Recovery Procedures](#recovery-procedures)
- [Backup Strategy](#backup-strategy)
- [Testing & Validation](#testing--validation)
- [Contact Information](#contact-information)
- [Post-Incident Review](#post-incident-review)

## Recovery Objectives

### RTO (Recovery Time Objective)

Target time to restore service after a disaster:

| Service Component | RTO Target | Priority |
|-------------------|------------|----------|
| Database | 4 hours | Critical |
| Application (Web) | 2 hours | Critical |
| Authentication | 2 hours | Critical |
| Payment Processing | 4 hours | High |
| Email/Notifications | 8 hours | Medium |
| Reporting | 24 hours | Low |

### RPO (Recovery Point Objective)

Maximum acceptable data loss:

| Data Type | RPO Target | Backup Frequency |
|-----------|------------|------------------|
| Customer Data | 1 hour | Continuous (WAL) + Daily backup |
| Transactions | 15 minutes | Continuous (WAL) |
| Appointments | 1 hour | Daily backup |
| Configuration | 24 hours | Manual changes |
| User Files | 1 hour | Continuous sync |

## Disaster Scenarios

### Scenario 1: Database Corruption or Loss

**Impact**: Complete or partial loss of database

**Recovery Steps**:

1. **Assess the Damage**
   ```bash
   # Check database accessibility
   psql -h $DB_HOST -U $DB_USER -d $DB_NAME -c "SELECT 1;"

   # Check database size and integrity
   psql -h $DB_HOST -U $DB_USER -d $DB_NAME -c "SELECT pg_size_pretty(pg_database_size('$DB_NAME'));"
   ```

2. **Identify Last Good Backup**
   ```bash
   # List available backups
   ./scripts/database-restore.sh --list

   # Review backup metadata
   cat backups/database/backup_full_YYYYMMDD_HHMMSS.metadata.json
   ```

3. **Notify Stakeholders**
   - Alert operations team
   - Notify customers via status page
   - Contact Supabase support if hosted infrastructure is affected

4. **Restore from Backup**
   ```bash
   # Full database restore
   ./scripts/database-restore.sh backups/database/backup_full_YYYYMMDD_HHMMSS.dump.gz

   # Or point-in-time recovery
   ./scripts/database-restore.sh --pitr "2025-10-13 14:30:00" <backup_file>
   ```

5. **Verify Data Integrity**
   ```bash
   # Check critical tables
   psql -h $DB_HOST -U $DB_USER -d $DB_NAME -c "SELECT COUNT(*) FROM customers;"
   psql -h $DB_HOST -U $DB_USER -d $DB_NAME -c "SELECT COUNT(*) FROM appointments;"
   psql -h $DB_HOST -U $DB_USER -d $DB_NAME -c "SELECT COUNT(*) FROM invoices;"

   # Verify recent data
   psql -h $DB_HOST -U $DB_USER -d $DB_NAME -c "SELECT MAX(created_at) FROM appointments;"
   ```

6. **Resume Application**
   ```bash
   # Restart application services
   vercel --prod  # or your deployment command
   ```

7. **Monitor and Validate**
   - Check application logs for errors
   - Verify user login functionality
   - Test critical workflows (booking, payment)
   - Monitor error tracking (Sentry)

**Estimated Recovery Time**: 2-4 hours

---

### Scenario 2: Complete Infrastructure Failure

**Impact**: All services down (hosting provider outage, regional failure)

**Recovery Steps**:

1. **Activate Backup Infrastructure**
   - Switch DNS to backup hosting provider
   - Deploy application to backup environment
   - Restore database to backup region

2. **DNS Failover**
   ```bash
   # Update DNS records (example with Cloudflare API)
   curl -X PUT "https://api.cloudflare.com/client/v4/zones/$ZONE_ID/dns_records/$RECORD_ID" \
     -H "Authorization: Bearer $CLOUDFLARE_TOKEN" \
     -H "Content-Type: application/json" \
     --data '{
       "type": "A",
       "name": "app.2seasons.com",
       "content": "$BACKUP_IP",
       "ttl": 120
     }'
   ```

3. **Deploy Application**
   ```bash
   # Clone repository to backup server
   git clone https://github.com/org/2seasons.git
   cd 2seasons

   # Install dependencies
   npm install

   # Build application
   npm run build

   # Start application
   npm start
   ```

4. **Restore Database**
   ```bash
   # Download latest backup from S3
   aws s3 cp s3://2seasons-backups/database/latest.dump.gz ./

   # Restore to backup database
   ./scripts/database-restore.sh --host $BACKUP_DB_HOST latest.dump.gz
   ```

5. **Update Configuration**
   ```bash
   # Update environment variables
   export SUPABASE_URL=$BACKUP_SUPABASE_URL
   export SUPABASE_ANON_KEY=$BACKUP_SUPABASE_KEY
   export DATABASE_URL=$BACKUP_DATABASE_URL

   # Restart services with new config
   pm2 restart all
   ```

6. **Verify Service**
   - Test application accessibility
   - Verify database connectivity
   - Check external integrations (Stripe, Twilio, email)
   - Run smoke tests

**Estimated Recovery Time**: 4-8 hours

---

### Scenario 3: Ransomware or Security Breach

**Impact**: Data encrypted or compromised, potential data theft

**Recovery Steps**:

1. **Immediate Response**
   - **DO NOT** pay ransom
   - Isolate affected systems immediately
   - Disable all external access
   - Preserve forensic evidence
   - Contact law enforcement (if required)
   - Notify legal counsel

2. **Assess Impact**
   ```bash
   # Check for unauthorized access
   psql -h $DB_HOST -U $DB_USER -d $DB_NAME -c "SELECT * FROM audit_logs WHERE created_at > NOW() - INTERVAL '24 hours' ORDER BY created_at DESC LIMIT 100;"

   # Review suspicious activities
   grep "unauthorized" /var/log/application.log

   # Check for data exfiltration
   # Review network logs, firewall logs
   ```

3. **Isolate and Contain**
   ```bash
   # Disable compromised user accounts
   psql -h $DB_HOST -U $DB_USER -d $DB_NAME -c "UPDATE users SET status = 'disabled' WHERE id IN (...);"

   # Revoke API keys
   # Reset all passwords
   # Rotate all secrets and tokens
   ```

4. **Restore from Clean Backup**
   ```bash
   # Identify last known good backup (before breach)
   ./scripts/database-restore.sh --list

   # Restore from backup BEFORE the breach
   ./scripts/database-restore.sh backups/database/backup_full_[PRE_BREACH_DATE].dump.gz
   ```

5. **Security Hardening**
   - Patch all vulnerabilities
   - Update all dependencies
   - Implement additional security controls
   - Enable 2FA for all admin accounts
   - Review and update firewall rules
   - Implement IP whitelisting

6. **GDPR Compliance**
   ```bash
   # Document the breach
   # Notify data protection authority (within 72 hours if required)
   # Notify affected customers
   # Prepare breach report
   ```

7. **Resume Operations**
   - Gradual rollout with enhanced monitoring
   - Continuous security scanning
   - Increased logging and auditing

**Estimated Recovery Time**: 24-72 hours

---

### Scenario 4: Data Corruption (Application Bug)

**Impact**: Incorrect data written to database due to application bug

**Recovery Steps**:

1. **Stop the Bleeding**
   ```bash
   # Immediately disable affected feature
   # Use feature flags to turn off problematic code

   # Or rollback deployment
   vercel rollback
   ```

2. **Identify Scope**
   ```bash
   # Find affected records
   psql -h $DB_HOST -U $DB_USER -d $DB_NAME -c "
     SELECT COUNT(*) FROM table_name
     WHERE updated_at > 'INCIDENT_START_TIME'
     AND updated_at < 'INCIDENT_END_TIME';
   "

   # Export affected records for analysis
   psql -h $DB_HOST -U $DB_USER -d $DB_NAME -c "
     COPY (SELECT * FROM table_name WHERE ...)
     TO '/tmp/affected_records.csv' CSV HEADER;
   "
   ```

3. **Determine Recovery Strategy**

   **Option A: Selective Restore**
   ```sql
   -- Restore specific tables from backup
   -- 1. Export table from backup
   pg_restore -h $DB_HOST -U $DB_USER -d $DB_NAME \
     --table=table_name \
     --data-only \
     backup_file.dump
   ```

   **Option B: Point-in-Time Recovery**
   ```bash
   # Restore database to time before corruption
   ./scripts/database-restore.sh --pitr "2025-10-13 10:00:00" backup_file.dump.gz
   ```

   **Option C: Manual Data Fix**
   ```sql
   -- Write SQL script to fix corrupted data
   BEGIN;

   UPDATE table_name
   SET column_name = correct_value
   WHERE condition;

   -- Verify fix
   SELECT COUNT(*) FROM table_name WHERE condition;

   COMMIT;
   ```

4. **Verify Fix**
   ```bash
   # Run data integrity checks
   npm run test:integration

   # Manual verification
   # Check sample records
   # Verify business logic
   ```

5. **Deploy Fix**
   ```bash
   # Deploy corrected code
   git commit -m "fix: correct data corruption issue"
   git push origin main

   # Deploy to production
   vercel --prod
   ```

6. **Monitor**
   - Watch error logs for recurrence
   - Monitor affected data for anomalies
   - Set up alerts for similar patterns

**Estimated Recovery Time**: 2-8 hours (depending on scope)

---

### Scenario 5: Third-Party Service Outage

**Impact**: Critical third-party service unavailable (Stripe, Twilio, SendGrid, Supabase)

**Recovery Steps**:

1. **Identify Service Outage**
   ```bash
   # Check service status pages
   curl https://status.stripe.com
   curl https://status.twilio.com
   curl https://status.supabase.com

   # Test connectivity
   curl -I https://api.stripe.com
   ```

2. **Enable Degraded Mode**
   ```javascript
   // Activate feature flags for graceful degradation
   // Example: Disable payment processing, queue for later

   if (!stripeAvailable) {
     // Save payment intent for later processing
     await queuePaymentForRetry(paymentData);
     return { status: 'queued', message: 'Payment will be processed shortly' };
   }
   ```

3. **Notify Users**
   - Display service status banner
   - Send email notifications
   - Update status page

4. **Implement Workarounds**

   **Payment Processing Outage (Stripe)**:
   - Queue payment requests
   - Accept manual payment methods
   - Process payments when service recovers

   **SMS Outage (Twilio)**:
   - Fall back to email notifications
   - Use alternative SMS provider (if configured)

   **Email Outage (SendGrid/Resend)**:
   - Fall back to alternative provider
   - Queue emails for later delivery

5. **Monitor Service Recovery**
   ```bash
   # Continuous monitoring script
   while true; do
     if curl -f -s https://api.stripe.com/v1/charges > /dev/null; then
       echo "Service recovered!"
       # Trigger recovery procedures
       break
     fi
     sleep 60
   done
   ```

6. **Resume Normal Operations**
   ```bash
   # Process queued transactions
   npm run process-queued-payments

   # Send queued notifications
   npm run process-queued-notifications

   # Disable degraded mode
   # Update feature flags
   ```

**Estimated Recovery Time**: 0-24 hours (depends on third-party)

---

## Backup Strategy

### Automated Daily Backups

```bash
# Add to crontab
0 2 * * * /path/to/scripts/database-backup.sh >> /var/log/backup.log 2>&1
```

### Backup Storage

- **Primary**: Local storage (30 days retention)
- **Secondary**: S3/Cloud Storage (90 days retention)
- **Archive**: Glacier/Cold storage (7 years for compliance)

### Backup Verification

```bash
# Weekly backup verification script
#!/bin/bash

LATEST_BACKUP=$(ls -t backups/database/backup_*.dump.gz | head -1)

# Test restore to temporary database
./scripts/database-restore.sh --database test_restore_db $LATEST_BACKUP

if [ $? -eq 0 ]; then
  echo "Backup verification successful"
  # Cleanup test database
  dropdb test_restore_db
else
  echo "Backup verification FAILED - ALERT!"
  # Send alert
fi
```

### Backup Monitoring

Monitor backup health:
- Backup completion status
- Backup file size (detect anomalies)
- Backup duration
- S3 upload success
- Checksum verification

## Testing & Validation

### Quarterly DR Drills

**Schedule**: Every 3 months

**Procedure**:

1. **Week 1: Planning**
   - Select DR scenario to test
   - Schedule drill with team
   - Prepare test environment

2. **Week 2: Execution**
   - Execute DR procedures
   - Document time taken for each step
   - Note any issues or blockers

3. **Week 3: Analysis**
   - Compare actual vs. target RTO/RPO
   - Identify gaps in procedures
   - Update documentation

4. **Week 4: Improvements**
   - Implement improvements
   - Train team on updates
   - Schedule next drill

### DR Drill Checklist

- [ ] Database restoration from backup
- [ ] Application deployment to backup environment
- [ ] DNS failover
- [ ] External service integration verification
- [ ] User authentication and authorization
- [ ] Data integrity verification
- [ ] Performance testing
- [ ] Communication procedures
- [ ] Documentation accuracy

### Test Scenarios

1. **Database Restore Test** (Monthly)
   - Restore latest backup to test environment
   - Verify data integrity
   - Measure restoration time

2. **Infrastructure Failover Test** (Quarterly)
   - Switch to backup hosting provider
   - Verify application functionality
   - Measure failover time

3. **Ransomware Response Test** (Annually)
   - Simulate security breach
   - Practice incident response
   - Test communication procedures

## Contact Information

### Emergency Contacts

| Role | Name | Phone | Email |
|------|------|-------|-------|
| CTO/Technical Lead | [Name] | [Phone] | [Email] |
| DevOps Lead | [Name] | [Phone] | [Email] |
| Database Admin | [Name] | [Phone] | [Email] |
| Security Lead | [Name] | [Phone] | [Email] |

### Vendor Support

| Vendor | Support URL | Phone | Priority Level |
|--------|-------------|-------|----------------|
| Vercel | https://vercel.com/support | N/A | Critical |
| Supabase | https://supabase.com/support | N/A | Critical |
| Stripe | https://stripe.com/support | 1-888-926-2289 | Critical |
| AWS | https://console.aws.amazon.com/support | 1-866-823-4943 | High |
| Cloudflare | https://www.cloudflare.com/support | N/A | High |

### Escalation Path

1. **Level 1**: On-call engineer (initial response within 15 minutes)
2. **Level 2**: DevOps lead (if unresolved within 1 hour)
3. **Level 3**: CTO (if unresolved within 2 hours or critical impact)
4. **Level 4**: External consultants/vendors (if specialized expertise needed)

## Post-Incident Review

After any disaster recovery event, conduct a post-incident review within 48 hours.

### Review Template

```markdown
# Post-Incident Review: [Incident Name]

## Incident Summary
- **Date/Time**:
- **Duration**:
- **Impact**:
- **Root Cause**:

## Timeline
- [Time] - Incident detected
- [Time] - Team notified
- [Time] - Recovery initiated
- [Time] - Service restored
- [Time] - Full resolution

## What Went Well
-
-
-

## What Went Wrong
-
-
-

## Action Items
- [ ] Item 1 (Owner: [Name], Due: [Date])
- [ ] Item 2 (Owner: [Name], Due: [Date])
- [ ] Item 3 (Owner: [Name], Due: [Date])

## Lessons Learned
-
-
-

## Documentation Updates
- [ ] Update DR procedures
- [ ] Update runbooks
- [ ] Update contact information
- [ ] Update backup procedures
```

## Appendix

### Quick Reference Commands

```bash
# List available backups
./scripts/database-restore.sh --list

# Create manual backup
./scripts/database-backup.sh

# Restore database
./scripts/database-restore.sh <backup_file>

# Point-in-time recovery
./scripts/database-restore.sh --pitr "YYYY-MM-DD HH:MM:SS" <backup_file>

# Check database status
psql -h $DB_HOST -U $DB_USER -d $DB_NAME -c "SELECT version();"

# Check application status
curl -f https://app.2seasons.com/api/health || echo "DOWN"

# View application logs
vercel logs --prod

# Rollback deployment
vercel rollback

# Check backup integrity
gzip -t backups/database/backup_*.dump.gz
```

### Recovery Checklist

Print and keep this checklist accessible:

- [ ] Assess disaster scope and impact
- [ ] Notify stakeholders and team
- [ ] Activate incident response team
- [ ] Stop ongoing damage (if applicable)
- [ ] Identify recovery strategy
- [ ] Execute recovery procedures
- [ ] Verify restoration
- [ ] Resume operations
- [ ] Monitor for issues
- [ ] Conduct post-incident review
- [ ] Update documentation
- [ ] Implement improvements

---

**Document Version**: 1.0
**Last Updated**: October 2025
**Next Review**: January 2026
**Owner**: DevOps Team
