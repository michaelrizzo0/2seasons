# Database Backup & Recovery Procedures

## Overview

This document describes the backup and recovery procedures for the 2 Seasons HVAC application database. Our backup strategy ensures data protection, business continuity, and compliance with data retention requirements.

## Backup Strategy

### Backup Types

1. **Full Backups**
   - Complete database dump
   - Frequency: Daily at 2:00 AM EST
   - Retention: 30 days local, 90 days S3
   - Size: ~500MB compressed

2. **Continuous Backups (WAL)**
   - Write-Ahead Log archiving
   - Frequency: Real-time
   - Enables point-in-time recovery (PITR)
   - Retention: 7 days

3. **Schema-Only Backups**
   - Database schema without data
   - Frequency: With each migration
   - Used for schema comparison and rollback

4. **Safety Backups**
   - Created before major operations
   - Frequency: On-demand
   - Examples: Before migrations, before restore

## Automated Backup Script

### Location

```
scripts/database-backup.sh
```

### Configuration

Environment variables in `.env.local`:

```bash
# Database Connection
SUPABASE_DB_HOST=db.project.supabase.co
SUPABASE_DB_PORT=5432
SUPABASE_DB_NAME=postgres
SUPABASE_DB_USER=postgres
SUPABASE_DB_PASSWORD=your-password

# Backup Settings
BACKUP_DIR=./backups/database
BACKUP_RETENTION_DAYS=30
MAX_BACKUPS=30
COMPRESSION=gzip

# S3 Upload (Optional)
BACKUP_TO_S3=true
S3_BACKUP_BUCKET=2seasons-backups
S3_BACKUP_PATH=production/database

# Notifications
BACKUP_NOTIFICATIONS=true
SLACK_WEBHOOK_URL=https://hooks.slack.com/...
BACKUP_EMAIL=devops@2seasons.com
```

### Usage

```bash
# Manual backup
./scripts/database-backup.sh

# Full backup (default)
BACKUP_TYPE=full ./scripts/database-backup.sh

# With S3 upload
BACKUP_TO_S3=true ./scripts/database-backup.sh
```

### Automated Daily Backups

Add to crontab:

```bash
# Edit crontab
crontab -e

# Add daily backup at 2:00 AM
0 2 * * * cd /path/to/2seasons && ./scripts/database-backup.sh >> /var/log/backup.log 2>&1
```

Or use systemd timer:

```ini
# /etc/systemd/system/database-backup.timer
[Unit]
Description=Daily database backup

[Timer]
OnCalendar=daily
OnCalendar=02:00
Persistent=true

[Install]
WantedBy=timers.target
```

```ini
# /etc/systemd/system/database-backup.service
[Unit]
Description=Database backup service

[Service]
Type=oneshot
User=app
WorkingDirectory=/var/www/2seasons
ExecStart=/var/www/2seasons/scripts/database-backup.sh
```

Enable the timer:

```bash
sudo systemctl enable database-backup.timer
sudo systemctl start database-backup.timer
```

## Backup Verification

### Weekly Verification Script

```bash
#!/bin/bash
# scripts/verify-backup.sh

LATEST_BACKUP=$(ls -t backups/database/backup_*.dump.gz | head -1)

echo "Verifying backup: $LATEST_BACKUP"

# Test restore to temporary database
createdb test_restore_$$

if ./scripts/database-restore.sh --database test_restore_$$ "$LATEST_BACKUP"; then
  echo "✓ Backup verification successful"

  # Run data integrity checks
  psql -d test_restore_$$ -c "SELECT COUNT(*) FROM customers;"
  psql -d test_restore_$$ -c "SELECT COUNT(*) FROM appointments;"

  # Cleanup
  dropdb test_restore_$$
else
  echo "✗ Backup verification FAILED - ALERT!"
  # Send alert
  exit 1
fi
```

Run weekly:

```bash
# Add to crontab
0 3 * * 0 /path/to/2seasons/scripts/verify-backup.sh >> /var/log/backup-verify.log 2>&1
```

## Recovery Procedures

### Restore from Backup

#### 1. List Available Backups

```bash
./scripts/database-restore.sh --list
```

Output:
```
Backup File                              Size     Date
────────────────────────────────────────────────────────────────
backup_full_20251013_020000.dump.gz     450MB    2025-10-13 02:00:00
  └─ Type: full        DB Size: 1.2GB

backup_full_20251012_020000.dump.gz     445MB    2025-10-12 02:00:00
  └─ Type: full        DB Size: 1.19GB
```

#### 2. Restore Full Backup

```bash
# Restore most recent backup
./scripts/database-restore.sh backups/database/backup_full_20251013_020000.dump.gz

# The script will:
# 1. Verify database connection
# 2. Create safety backup
# 3. Ask for confirmation
# 4. Restore database
# 5. Verify restoration
```

#### 3. Point-in-Time Recovery (PITR)

```bash
# Restore to specific time
./scripts/database-restore.sh \
  --pitr "2025-10-13 14:30:00" \
  backups/database/backup_full_20251013_020000.dump.gz
```

#### 4. Schema-Only Restore

```bash
# Restore only the database schema
./scripts/database-restore.sh \
  --type schema \
  backups/database/backup_full_20251013_020000_schema.sql
```

### Recovery Time Objectives

| Scenario | RTO (Target) | Procedure |
|----------|--------------|-----------|
| Single table recovery | 30 minutes | Selective restore |
| Full database restore | 2-4 hours | Full restore procedure |
| Point-in-time recovery | 4-6 hours | PITR procedure |
| Disaster recovery | 8-12 hours | DR plan activation |

## Backup Monitoring

### Backup Health Checks

Monitor the following metrics:

1. **Backup Completion**
   - Alert if backup fails
   - Alert if backup takes > 1 hour

2. **Backup Size**
   - Track growth trends
   - Alert if size changes > 20% day-over-day
   - Alert if size is suspiciously small

3. **Backup Duration**
   - Track backup time trends
   - Alert if duration increases significantly

4. **S3 Upload Success**
   - Alert if S3 upload fails
   - Verify S3 bucket accessibility

5. **Backup Verification**
   - Alert if weekly verification fails
   - Track verification success rate

### Monitoring Dashboard

Create dashboard with:

```sql
-- Backup history query
SELECT
  backup_name,
  backup_size_mb,
  duration_seconds,
  s3_uploaded,
  created_at
FROM backup_logs
ORDER BY created_at DESC
LIMIT 30;

-- Backup success rate (last 30 days)
SELECT
  COUNT(*) FILTER (WHERE success = true) * 100.0 / COUNT(*) as success_rate
FROM backup_logs
WHERE created_at > NOW() - INTERVAL '30 days';

-- Average backup size trend
SELECT
  DATE(created_at) as date,
  AVG(backup_size_mb) as avg_size_mb
FROM backup_logs
WHERE created_at > NOW() - INTERVAL '90 days'
GROUP BY DATE(created_at)
ORDER BY date;
```

## S3 Backup Configuration

### S3 Bucket Setup

```bash
# Create S3 bucket
aws s3 mb s3://2seasons-backups --region us-east-1

# Enable versioning
aws s3api put-bucket-versioning \
  --bucket 2seasons-backups \
  --versioning-configuration Status=Enabled

# Set lifecycle policy
aws s3api put-bucket-lifecycle-configuration \
  --bucket 2seasons-backups \
  --lifecycle-configuration file://s3-lifecycle.json
```

S3 Lifecycle Policy (`s3-lifecycle.json`):

```json
{
  "Rules": [
    {
      "Id": "Move to Glacier after 90 days",
      "Status": "Enabled",
      "Filter": {
        "Prefix": "production/database/"
      },
      "Transitions": [
        {
          "Days": 90,
          "StorageClass": "GLACIER"
        }
      ]
    },
    {
      "Id": "Delete after 7 years",
      "Status": "Enabled",
      "Filter": {
        "Prefix": "production/database/"
      },
      "Expiration": {
        "Days": 2555
      }
    }
  ]
}
```

### S3 Access Configuration

```bash
# Create IAM policy
aws iam create-policy \
  --policy-name 2seasons-backup-policy \
  --policy-document file://backup-policy.json

# Attach to user/role
aws iam attach-user-policy \
  --user-name backup-user \
  --policy-arn arn:aws:iam::ACCOUNT:policy/2seasons-backup-policy
```

IAM Policy (`backup-policy.json`):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::2seasons-backups",
        "arn:aws:s3:::2seasons-backups/*"
      ]
    }
  ]
}
```

## Backup Security

### Encryption

1. **At Rest**
   - All backups encrypted with AES-256
   - S3 server-side encryption enabled
   - Database encryption enabled

2. **In Transit**
   - TLS 1.3 for S3 uploads
   - SSL for database connections

3. **Access Control**
   - Restricted IAM permissions
   - MFA required for S3 access
   - Audit logging enabled

### Backup File Checksums

Every backup includes SHA-256 checksum:

```json
{
  "backup_file": {
    "checksum": "a1b2c3d4e5f6...",
    "algorithm": "sha256"
  }
}
```

Verify checksum:

```bash
# Verify backup integrity
sha256sum -c backup_20251013_020000.sha256

# Or manually
sha256sum backup_20251013_020000.dump.gz
```

## Retention Policy

### Retention Schedule

| Backup Type | Local Retention | S3 Retention | Glacier Archive |
|-------------|----------------|--------------|-----------------|
| Daily Full | 30 days | 90 days | 7 years |
| WAL Archives | 7 days | 30 days | N/A |
| Schema Only | 90 days | 1 year | N/A |
| Safety Backups | 30 days | 90 days | N/A |

### Compliance Requirements

- **GDPR**: Data retention max 7 years
- **PCI DSS**: Audit data retention 1 year minimum
- **Business**: Financial records 7 years
- **Legal**: Contractual data 7 years

## Testing & Drills

### Monthly Restore Test

```bash
# 1. Select random backup from last month
BACKUP=$(ls -t backups/database/backup_*.dump.gz | shuf | head -1)

# 2. Restore to test database
./scripts/database-restore.sh \
  --database test_restore \
  --no-confirm \
  "$BACKUP"

# 3. Run integrity checks
psql -d test_restore -f scripts/data-integrity-check.sql

# 4. Measure restore time
# 5. Document results
# 6. Cleanup test database
dropdb test_restore
```

### Quarterly DR Drill

Follow procedures in [DISASTER_RECOVERY.md](./DISASTER_RECOVERY.md):

1. Full database restore simulation
2. Application deployment to backup infrastructure
3. End-to-end functionality verification
4. Documentation review and update

## Troubleshooting

### Backup Failures

#### Issue: Backup script fails with "disk full"

```bash
# Check disk space
df -h

# Clean up old backups
find backups/database -name "backup_*.dump*" -mtime +30 -delete

# Or increase disk space
```

#### Issue: S3 upload fails

```bash
# Test S3 connectivity
aws s3 ls s3://2seasons-backups/

# Check credentials
aws sts get-caller-identity

# Check IAM permissions
aws iam get-user-policy --user-name backup-user --policy-name backup-policy

# Manual upload
aws s3 cp backup_file.dump.gz s3://2seasons-backups/production/database/
```

#### Issue: Backup takes too long

```bash
# Check database size
psql -c "SELECT pg_size_pretty(pg_database_size('postgres'));"

# Check active connections
psql -c "SELECT COUNT(*) FROM pg_stat_activity;"

# Consider:
# - Parallel backup (pg_dump --jobs=4)
# - Exclude large tables that can be rebuilt
# - Schedule during low-traffic hours
```

### Restore Failures

#### Issue: Restore fails with "permission denied"

```bash
# Check database user permissions
psql -c "SELECT rolname, rolsuper FROM pg_roles WHERE rolname = 'postgres';"

# Grant necessary permissions
psql -c "ALTER USER postgres WITH SUPERUSER;"
```

#### Issue: Database connection errors during restore

```bash
# Check if database is accessible
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d postgres -c "SELECT 1;"

# Check connection limits
psql -c "SHOW max_connections;"
psql -c "SELECT COUNT(*) FROM pg_stat_activity;"

# Terminate other connections if needed
psql -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = 'postgres' AND pid <> pg_backend_pid();"
```

## Backup Checklist

### Daily

- [ ] Verify automated backup completed
- [ ] Check backup file size (within expected range)
- [ ] Verify S3 upload successful
- [ ] Review backup logs for errors

### Weekly

- [ ] Run backup verification test
- [ ] Review backup size trends
- [ ] Check S3 bucket storage usage
- [ ] Review retention policy compliance

### Monthly

- [ ] Perform restore test to test database
- [ ] Review backup/restore procedures
- [ ] Update documentation if needed
- [ ] Check S3 lifecycle policies

### Quarterly

- [ ] Conduct disaster recovery drill
- [ ] Review and update DR plan
- [ ] Test point-in-time recovery
- [ ] Audit backup security controls
- [ ] Review retention policy

## Related Documentation

- [Disaster Recovery Plan](./DISASTER_RECOVERY.md)
- [Database Documentation](./DATABASE.md)
- [Deployment Guide](./DEPLOYMENT.md)
- [Security Procedures](./SECURITY.md)

## Support

For backup and recovery assistance:

1. Check this documentation
2. Review backup logs: `backups/database/*.log`
3. Check Slack #devops channel
4. Contact DevOps on-call engineer
5. Escalate to Database Administrator if needed

---

**Document Version**: 1.0
**Last Updated**: October 2025
**Next Review**: January 2026
**Owner**: DevOps Team
