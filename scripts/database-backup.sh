#!/bin/bash

###############################################################################
# Database Backup Script
# Automated daily backups for Supabase PostgreSQL database
# Supports full backups, incremental backups, and compression
###############################################################################

set -euo pipefail

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
BACKUP_DIR="${BACKUP_DIR:-$PROJECT_ROOT/backups/database}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
MAX_BACKUPS="${MAX_BACKUPS:-30}"
COMPRESSION="${COMPRESSION:-gzip}"
BACKUP_TYPE="${BACKUP_TYPE:-full}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Load environment variables
if [ -f "$PROJECT_ROOT/.env.local" ]; then
  source "$PROJECT_ROOT/.env.local"
fi

# Database connection details from environment
DB_HOST="${SUPABASE_DB_HOST:-db.uugszilvvcrjtcwkpdqc.supabase.co}"
DB_PORT="${SUPABASE_DB_PORT:-5432}"
DB_NAME="${SUPABASE_DB_NAME:-postgres}"
DB_USER="${SUPABASE_DB_USER:-postgres}"
DB_PASSWORD="${SUPABASE_DB_PASSWORD}"

# Backup metadata
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_NAME="backup_${BACKUP_TYPE}_${TIMESTAMP}"
BACKUP_PATH="$BACKUP_DIR/$BACKUP_NAME"
LOG_FILE="$BACKUP_DIR/backup_${TIMESTAMP}.log"

###############################################################################
# Helper Functions
###############################################################################

log() {
  echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $*" | tee -a "$LOG_FILE"
}

log_success() {
  echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')] ✓${NC} $*" | tee -a "$LOG_FILE"
}

log_error() {
  echo -e "${RED}[$(date +'%Y-%m-%d %H:%M:%S')] ✗${NC} $*" | tee -a "$LOG_FILE"
}

log_warning() {
  echo -e "${YELLOW}[$(date +'%Y-%m-%d %H:%M:%S')] ⚠${NC} $*" | tee -a "$LOG_FILE"
}

check_dependencies() {
  log "Checking dependencies..."

  local missing_deps=()

  if ! command -v pg_dump &> /dev/null; then
    missing_deps+=("pg_dump (postgresql-client)")
  fi

  if ! command -v gzip &> /dev/null && [ "$COMPRESSION" = "gzip" ]; then
    missing_deps+=("gzip")
  fi

  if ! command -v aws &> /dev/null && [ "${BACKUP_TO_S3:-false}" = "true" ]; then
    missing_deps+=("aws-cli")
  fi

  if [ ${#missing_deps[@]} -ne 0 ]; then
    log_error "Missing dependencies: ${missing_deps[*]}"
    log_error "Please install missing dependencies and try again."
    exit 1
  fi

  log_success "All dependencies present"
}

create_backup_directory() {
  log "Creating backup directory..."

  if [ ! -d "$BACKUP_DIR" ]; then
    mkdir -p "$BACKUP_DIR"
    log_success "Created backup directory: $BACKUP_DIR"
  else
    log_success "Backup directory exists: $BACKUP_DIR"
  fi
}

validate_connection() {
  log "Validating database connection..."

  if [ -z "$DB_PASSWORD" ]; then
    log_error "Database password not set. Please set SUPABASE_DB_PASSWORD environment variable."
    exit 1
  fi

  export PGPASSWORD="$DB_PASSWORD"

  if ! psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "SELECT 1;" &> /dev/null; then
    log_error "Cannot connect to database at $DB_HOST:$DB_PORT"
    log_error "Please check your database credentials and connection."
    exit 1
  fi

  log_success "Database connection validated"
}

get_database_size() {
  export PGPASSWORD="$DB_PASSWORD"

  local size=$(psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -t -c "SELECT pg_size_pretty(pg_database_size('$DB_NAME'));" 2>/dev/null | xargs)

  echo "$size"
}

perform_full_backup() {
  log "Starting full database backup..."

  local db_size=$(get_database_size)
  log "Database size: $db_size"

  export PGPASSWORD="$DB_PASSWORD"

  # Perform backup
  if [ "$COMPRESSION" = "gzip" ]; then
    if pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" \
      --format=custom \
      --verbose \
      --no-owner \
      --no-acl \
      2>> "$LOG_FILE" | gzip > "${BACKUP_PATH}.dump.gz"; then
      log_success "Full backup completed: ${BACKUP_PATH}.dump.gz"
    else
      log_error "Backup failed"
      return 1
    fi
  else
    if pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" \
      --format=custom \
      --verbose \
      --no-owner \
      --no-acl \
      --file="${BACKUP_PATH}.dump" \
      2>> "$LOG_FILE"; then
      log_success "Full backup completed: ${BACKUP_PATH}.dump"
    else
      log_error "Backup failed"
      return 1
    fi
  fi

  return 0
}

perform_schema_backup() {
  log "Starting schema-only backup..."

  export PGPASSWORD="$DB_PASSWORD"

  if pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" \
    --schema-only \
    --format=plain \
    --no-owner \
    --no-acl \
    --file="${BACKUP_PATH}_schema.sql" \
    2>> "$LOG_FILE"; then
    log_success "Schema backup completed: ${BACKUP_PATH}_schema.sql"
    return 0
  else
    log_error "Schema backup failed"
    return 1
  fi
}

create_backup_metadata() {
  log "Creating backup metadata..."

  local backup_file="${BACKUP_PATH}.dump.gz"
  if [ ! -f "$backup_file" ]; then
    backup_file="${BACKUP_PATH}.dump"
  fi

  local file_size=$(du -h "$backup_file" 2>/dev/null | cut -f1 || echo "unknown")
  local checksum=$(sha256sum "$backup_file" 2>/dev/null | cut -d' ' -f1 || echo "unknown")

  cat > "${BACKUP_PATH}.metadata.json" <<EOF
{
  "backup_name": "$BACKUP_NAME",
  "backup_type": "$BACKUP_TYPE",
  "timestamp": "$TIMESTAMP",
  "date": "$(date -u +"%Y-%m-%dT%H:%M:%SZ")",
  "database": {
    "host": "$DB_HOST",
    "port": $DB_PORT,
    "name": "$DB_NAME",
    "size": "$(get_database_size)"
  },
  "backup_file": {
    "path": "$backup_file",
    "size": "$file_size",
    "checksum": "$checksum",
    "compression": "$COMPRESSION"
  },
  "environment": {
    "node_env": "${NODE_ENV:-production}",
    "app_version": "${NEXT_PUBLIC_APP_VERSION:-unknown}"
  }
}
EOF

  log_success "Metadata created: ${BACKUP_PATH}.metadata.json"
}

upload_to_s3() {
  if [ "${BACKUP_TO_S3:-false}" != "true" ]; then
    return 0
  fi

  log "Uploading backup to S3..."

  local s3_bucket="${S3_BACKUP_BUCKET}"
  local s3_path="${S3_BACKUP_PATH:-backups/database}"

  if [ -z "$s3_bucket" ]; then
    log_warning "S3_BACKUP_BUCKET not set, skipping S3 upload"
    return 0
  fi

  local backup_file="${BACKUP_PATH}.dump.gz"
  if [ ! -f "$backup_file" ]; then
    backup_file="${BACKUP_PATH}.dump"
  fi

  if aws s3 cp "$backup_file" "s3://$s3_bucket/$s3_path/$(basename $backup_file)" 2>> "$LOG_FILE"; then
    log_success "Backup uploaded to S3: s3://$s3_bucket/$s3_path/$(basename $backup_file)"

    # Upload metadata
    aws s3 cp "${BACKUP_PATH}.metadata.json" "s3://$s3_bucket/$s3_path/$(basename ${BACKUP_PATH}.metadata.json)" 2>> "$LOG_FILE"
    log_success "Metadata uploaded to S3"
  else
    log_error "S3 upload failed"
    return 1
  fi

  return 0
}

cleanup_old_backups() {
  log "Cleaning up old backups (retention: $RETENTION_DAYS days)..."

  local deleted_count=0

  # Delete backups older than retention period
  if [ -d "$BACKUP_DIR" ]; then
    while IFS= read -r -d '' backup_file; do
      if [ -f "$backup_file" ]; then
        rm -f "$backup_file"
        ((deleted_count++))
      fi
    done < <(find "$BACKUP_DIR" -name "backup_*.dump*" -type f -mtime +$RETENTION_DAYS -print0 2>/dev/null)

    # Also delete associated metadata and log files
    find "$BACKUP_DIR" -name "backup_*.metadata.json" -type f -mtime +$RETENTION_DAYS -delete 2>/dev/null || true
    find "$BACKUP_DIR" -name "backup_*.log" -type f -mtime +$RETENTION_DAYS -delete 2>/dev/null || true
  fi

  if [ $deleted_count -gt 0 ]; then
    log_success "Deleted $deleted_count old backup(s)"
  else
    log "No old backups to delete"
  fi

  # Enforce max backup limit
  local backup_count=$(find "$BACKUP_DIR" -name "backup_*.dump*" -type f 2>/dev/null | wc -l)

  if [ "$backup_count" -gt "$MAX_BACKUPS" ]; then
    log_warning "Backup count ($backup_count) exceeds maximum ($MAX_BACKUPS)"
    log "Deleting oldest backups..."

    local excess=$((backup_count - MAX_BACKUPS))

    find "$BACKUP_DIR" -name "backup_*.dump*" -type f -printf '%T+ %p\n' 2>/dev/null | \
      sort | \
      head -n $excess | \
      cut -d' ' -f2- | \
      while read -r file; do
        rm -f "$file"
        rm -f "${file%.dump*}.metadata.json" 2>/dev/null || true
        ((deleted_count++))
      done

    log_success "Deleted $excess excess backup(s)"
  fi
}

verify_backup() {
  log "Verifying backup integrity..."

  local backup_file="${BACKUP_PATH}.dump.gz"
  if [ ! -f "$backup_file" ]; then
    backup_file="${BACKUP_PATH}.dump"
  fi

  if [ ! -f "$backup_file" ]; then
    log_error "Backup file not found: $backup_file"
    return 1
  fi

  # Check file size
  local file_size=$(stat -f%z "$backup_file" 2>/dev/null || stat -c%s "$backup_file" 2>/dev/null || echo 0)

  if [ "$file_size" -lt 1024 ]; then
    log_error "Backup file is suspiciously small (${file_size} bytes)"
    return 1
  fi

  log_success "Backup file size: $(du -h "$backup_file" | cut -f1)"

  # Verify gzip integrity if compressed
  if [[ "$backup_file" == *.gz ]]; then
    if gzip -t "$backup_file" 2>> "$LOG_FILE"; then
      log_success "Backup compression verified"
    else
      log_error "Backup compression verification failed"
      return 1
    fi
  fi

  log_success "Backup verification completed"
  return 0
}

send_notification() {
  local status="$1"
  local message="$2"

  if [ "${BACKUP_NOTIFICATIONS:-false}" != "true" ]; then
    return 0
  fi

  log "Sending backup notification..."

  # Slack notification
  if [ -n "${SLACK_WEBHOOK_URL:-}" ]; then
    local color="good"
    if [ "$status" = "error" ]; then
      color="danger"
    elif [ "$status" = "warning" ]; then
      color="warning"
    fi

    curl -X POST "$SLACK_WEBHOOK_URL" \
      -H 'Content-Type: application/json' \
      -d "{
        \"attachments\": [{
          \"color\": \"$color\",
          \"title\": \"Database Backup: $status\",
          \"text\": \"$message\",
          \"fields\": [
            {\"title\": \"Environment\", \"value\": \"${NODE_ENV:-production}\", \"short\": true},
            {\"title\": \"Timestamp\", \"value\": \"$(date)\", \"short\": true}
          ]
        }]
      }" \
      &> /dev/null || log_warning "Failed to send Slack notification"
  fi

  # Email notification (if configured)
  if [ -n "${BACKUP_EMAIL:-}" ] && command -v mail &> /dev/null; then
    echo "$message" | mail -s "Database Backup: $status" "$BACKUP_EMAIL" || log_warning "Failed to send email notification"
  fi
}

###############################################################################
# Main Execution
###############################################################################

main() {
  log "====================================================================="
  log "Database Backup Started"
  log "====================================================================="
  log "Backup type: $BACKUP_TYPE"
  log "Timestamp: $(date)"
  log ""

  # Pre-flight checks
  check_dependencies
  create_backup_directory
  validate_connection

  # Perform backup
  local backup_status="success"
  local backup_message="Backup completed successfully"

  if ! perform_full_backup; then
    backup_status="error"
    backup_message="Backup failed"
  elif ! verify_backup; then
    backup_status="error"
    backup_message="Backup verification failed"
  else
    # Create metadata and additional artifacts
    create_backup_metadata
    perform_schema_backup

    # Upload to S3 if configured
    if ! upload_to_s3; then
      backup_status="warning"
      backup_message="Backup completed but S3 upload failed"
    fi

    # Cleanup old backups
    cleanup_old_backups
  fi

  # Send notification
  send_notification "$backup_status" "$backup_message"

  log ""
  log "====================================================================="
  if [ "$backup_status" = "success" ]; then
    log_success "Database Backup Completed Successfully"
    log_success "Backup location: $BACKUP_PATH"
  elif [ "$backup_status" = "warning" ]; then
    log_warning "Database Backup Completed with Warnings"
    log_warning "Backup location: $BACKUP_PATH"
  else
    log_error "Database Backup Failed"
    exit 1
  fi
  log "====================================================================="

  # Cleanup
  unset PGPASSWORD
}

# Run main function
main "$@"
