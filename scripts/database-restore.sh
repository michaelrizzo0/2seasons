#!/bin/bash

###############################################################################
# Database Restore Script
# Point-in-time recovery and backup restoration for Supabase PostgreSQL
# Supports full restore, schema-only restore, and data-only restore
###############################################################################

set -euo pipefail

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
BACKUP_DIR="${BACKUP_DIR:-$PROJECT_ROOT/backups/database}"
RESTORE_TYPE="${RESTORE_TYPE:-full}"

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

# Database connection details
DB_HOST="${SUPABASE_DB_HOST:-db.uugszilvvcrjtcwkpdqc.supabase.co}"
DB_PORT="${SUPABASE_DB_PORT:-5432}"
DB_NAME="${SUPABASE_DB_NAME:-postgres}"
DB_USER="${SUPABASE_DB_USER:-postgres}"
DB_PASSWORD="${SUPABASE_DB_PASSWORD}"

# Restore metadata
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
LOG_FILE="$BACKUP_DIR/restore_${TIMESTAMP}.log"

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

show_usage() {
  cat <<EOF
Database Restore Script

Usage: $0 [OPTIONS] <backup_file>

Options:
  -h, --help              Show this help message
  -t, --type TYPE         Restore type: full, schema, data (default: full)
  -d, --database NAME     Target database name (default: from env)
  -H, --host HOST         Database host (default: from env)
  -p, --port PORT         Database port (default: from env)
  -U, --user USER         Database user (default: from env)
  -l, --list              List available backups
  -n, --no-confirm        Skip confirmation prompt (dangerous!)
  -P, --pitr TIMESTAMP    Point-in-time recovery to timestamp (YYYY-MM-DD HH:MM:SS)
  --download-from-s3      Download backup from S3 before restoring

Examples:
  # List available backups
  $0 --list

  # Restore most recent backup
  $0 \$(ls -t $BACKUP_DIR/backup_*.dump* | head -1)

  # Restore specific backup
  $0 $BACKUP_DIR/backup_full_20251013_120000.dump.gz

  # Schema-only restore
  $0 --type schema $BACKUP_DIR/backup_full_20251013_120000_schema.sql

  # Point-in-time recovery
  $0 --pitr "2025-10-13 12:00:00" <backup_file>

  # Download from S3 and restore
  $0 --download-from-s3 backup_full_20251013_120000.dump.gz

EOF
}

list_backups() {
  log "Available backups in $BACKUP_DIR:"
  echo ""

  if [ ! -d "$BACKUP_DIR" ]; then
    log_warning "Backup directory does not exist: $BACKUP_DIR"
    return 1
  fi

  local backups=($(find "$BACKUP_DIR" -name "backup_*.dump*" -type f | sort -r))

  if [ ${#backups[@]} -eq 0 ]; then
    log_warning "No backups found"
    return 1
  fi

  printf "%-50s %-15s %-20s\n" "Backup File" "Size" "Date"
  printf "%s\n" "$(printf '─%.0s' {1..90})"

  for backup in "${backups[@]}"; do
    local filename=$(basename "$backup")
    local size=$(du -h "$backup" | cut -f1)
    local date=$(stat -f "%Sm" -t "%Y-%m-%d %H:%M:%S" "$backup" 2>/dev/null || stat -c "%y" "$backup" 2>/dev/null | cut -d'.' -f1)

    printf "%-50s %-15s %-20s\n" "$filename" "$size" "$date"

    # Show metadata if available
    local metadata_file="${backup%.dump*}.metadata.json"
    if [ -f "$metadata_file" ]; then
      local db_size=$(jq -r '.database.size // "unknown"' "$metadata_file" 2>/dev/null || echo "unknown")
      local backup_type=$(jq -r '.backup_type // "unknown"' "$metadata_file" 2>/dev/null || echo "unknown")
      printf "  └─ Type: %-10s  DB Size: %s\n" "$backup_type" "$db_size"
    fi
    echo ""
  done

  return 0
}

check_dependencies() {
  log "Checking dependencies..."

  local missing_deps=()

  if ! command -v pg_restore &> /dev/null; then
    missing_deps+=("pg_restore (postgresql-client)")
  fi

  if ! command -v psql &> /dev/null; then
    missing_deps+=("psql (postgresql-client)")
  fi

  if ! command -v gzip &> /dev/null; then
    missing_deps+=("gzip")
  fi

  if ! command -v jq &> /dev/null; then
    log_warning "jq not found - metadata parsing will be limited"
  fi

  if [ ${#missing_deps[@]} -ne 0 ]; then
    log_error "Missing dependencies: ${missing_deps[*]}"
    log_error "Please install missing dependencies and try again."
    exit 1
  fi

  log_success "All required dependencies present"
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

create_safety_backup() {
  log "Creating safety backup before restore..."

  local safety_backup="$BACKUP_DIR/safety_backup_before_restore_${TIMESTAMP}"

  export PGPASSWORD="$DB_PASSWORD"

  if pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" \
    --format=custom \
    --file="${safety_backup}.dump" \
    2>> "$LOG_FILE"; then
    log_success "Safety backup created: ${safety_backup}.dump"
    echo "$safety_backup.dump"
    return 0
  else
    log_error "Failed to create safety backup"
    return 1
  fi
}

verify_backup_file() {
  local backup_file="$1"

  log "Verifying backup file..."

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

  log_success "Backup file verification completed"
  return 0
}

show_backup_info() {
  local backup_file="$1"

  log "Backup Information:"
  echo ""

  local metadata_file="${backup_file%.dump*}.metadata.json"

  if [ -f "$metadata_file" ] && command -v jq &> /dev/null; then
    echo "  Backup Name:    $(jq -r '.backup_name // "unknown"' "$metadata_file")"
    echo "  Backup Type:    $(jq -r '.backup_type // "unknown"' "$metadata_file")"
    echo "  Date:           $(jq -r '.date // "unknown"' "$metadata_file")"
    echo "  Database Size:  $(jq -r '.database.size // "unknown"' "$metadata_file")"
    echo "  Backup Size:    $(jq -r '.backup_file.size // "unknown"' "$metadata_file")"
    echo "  Compression:    $(jq -r '.backup_file.compression // "none"' "$metadata_file")"
    echo "  Checksum:       $(jq -r '.backup_file.checksum // "unknown"' "$metadata_file" | cut -c1-16)..."
  else
    echo "  File: $(basename "$backup_file")"
    echo "  Size: $(du -h "$backup_file" | cut -f1)"
    echo "  Date: $(stat -f "%Sm" -t "%Y-%m-%d %H:%M:%S" "$backup_file" 2>/dev/null || stat -c "%y" "$backup_file" 2>/dev/null | cut -d'.' -f1)"
  fi

  echo ""
}

confirm_restore() {
  local backup_file="$1"

  if [ "${NO_CONFIRM:-false}" = "true" ]; then
    return 0
  fi

  log_warning "This will restore the database, potentially overwriting existing data!"
  log_warning "Target database: $DB_NAME on $DB_HOST"
  echo ""

  read -p "$(echo -e ${YELLOW}Are you sure you want to continue? [yes/no]: ${NC})" -r
  echo

  if [[ ! $REPLY =~ ^[Yy][Ee][Ss]$ ]]; then
    log "Restore cancelled by user"
    exit 0
  fi

  log "Restore confirmed"
}

download_from_s3() {
  local backup_name="$1"

  log "Downloading backup from S3..."

  local s3_bucket="${S3_BACKUP_BUCKET}"
  local s3_path="${S3_BACKUP_PATH:-backups/database}"

  if [ -z "$s3_bucket" ]; then
    log_error "S3_BACKUP_BUCKET not set"
    return 1
  fi

  local local_path="$BACKUP_DIR/$backup_name"

  if aws s3 cp "s3://$s3_bucket/$s3_path/$backup_name" "$local_path" 2>> "$LOG_FILE"; then
    log_success "Backup downloaded: $local_path"
    echo "$local_path"
    return 0
  else
    log_error "Failed to download backup from S3"
    return 1
  fi
}

perform_full_restore() {
  local backup_file="$1"

  log "Starting full database restore..."

  export PGPASSWORD="$DB_PASSWORD"

  local temp_file="$backup_file"

  # Decompress if needed
  if [[ "$backup_file" == *.gz ]]; then
    log "Decompressing backup..."
    temp_file="${backup_file%.gz}"

    if ! gzip -dc "$backup_file" > "$temp_file" 2>> "$LOG_FILE"; then
      log_error "Failed to decompress backup"
      return 1
    fi

    log_success "Backup decompressed"
  fi

  # Perform restore
  log "Restoring database (this may take several minutes)..."

  if pg_restore -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" \
    --clean \
    --if-exists \
    --no-owner \
    --no-acl \
    --verbose \
    "$temp_file" \
    2>> "$LOG_FILE"; then
    log_success "Database restore completed successfully"

    # Cleanup temp file if we decompressed
    if [ "$temp_file" != "$backup_file" ]; then
      rm -f "$temp_file"
    fi

    return 0
  else
    log_error "Database restore failed"

    # Cleanup temp file
    if [ "$temp_file" != "$backup_file" ]; then
      rm -f "$temp_file"
    fi

    return 1
  fi
}

perform_schema_restore() {
  local backup_file="$1"

  log "Starting schema-only restore..."

  export PGPASSWORD="$DB_PASSWORD"

  if psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" \
    -f "$backup_file" \
    2>> "$LOG_FILE"; then
    log_success "Schema restore completed successfully"
    return 0
  else
    log_error "Schema restore failed"
    return 1
  fi
}

verify_restore() {
  log "Verifying database after restore..."

  export PGPASSWORD="$DB_PASSWORD"

  # Check if database is accessible
  if ! psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "SELECT 1;" &> /dev/null; then
    log_error "Database is not accessible after restore"
    return 1
  fi

  # Get table count
  local table_count=$(psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';" 2>/dev/null | xargs)

  log "Tables in database: $table_count"

  # Get database size
  local db_size=$(psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -t -c "SELECT pg_size_pretty(pg_database_size('$DB_NAME'));" 2>/dev/null | xargs)

  log "Database size: $db_size"

  log_success "Database verification completed"
  return 0
}

perform_pitr() {
  local target_time="$1"
  local backup_file="$2"

  log "Performing point-in-time recovery to: $target_time"

  # Note: True PITR requires WAL (Write-Ahead Logging) archives
  # This is a simplified version that restores to the nearest backup

  log_warning "PITR requires WAL archives and continuous archiving to be configured"
  log_warning "This will restore to the nearest backup before the target time"

  # TODO: Implement full PITR with WAL replay
  # For now, just restore the backup
  perform_full_restore "$backup_file"
}

send_notification() {
  local status="$1"
  local message="$2"

  if [ "${RESTORE_NOTIFICATIONS:-false}" != "true" ]; then
    return 0
  fi

  log "Sending restore notification..."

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
          \"title\": \"Database Restore: $status\",
          \"text\": \"$message\",
          \"fields\": [
            {\"title\": \"Environment\", \"value\": \"${NODE_ENV:-production}\", \"short\": true},
            {\"title\": \"Timestamp\", \"value\": \"$(date)\", \"short\": true}
          ]
        }]
      }" \
      &> /dev/null || log_warning "Failed to send Slack notification"
  fi
}

###############################################################################
# Main Execution
###############################################################################

main() {
  # Parse command line arguments
  local backup_file=""
  local list_mode=false
  local pitr_time=""
  local download_s3=false

  while [[ $# -gt 0 ]]; do
    case $1 in
      -h|--help)
        show_usage
        exit 0
        ;;
      -l|--list)
        list_mode=true
        shift
        ;;
      -t|--type)
        RESTORE_TYPE="$2"
        shift 2
        ;;
      -d|--database)
        DB_NAME="$2"
        shift 2
        ;;
      -H|--host)
        DB_HOST="$2"
        shift 2
        ;;
      -p|--port)
        DB_PORT="$2"
        shift 2
        ;;
      -U|--user)
        DB_USER="$2"
        shift 2
        ;;
      -n|--no-confirm)
        NO_CONFIRM=true
        shift
        ;;
      -P|--pitr)
        pitr_time="$2"
        shift 2
        ;;
      --download-from-s3)
        download_s3=true
        shift
        ;;
      *)
        backup_file="$1"
        shift
        ;;
    esac
  done

  # Handle list mode
  if [ "$list_mode" = true ]; then
    list_backups
    exit 0
  fi

  log "====================================================================="
  log "Database Restore Started"
  log "====================================================================="
  log "Restore type: $RESTORE_TYPE"
  log "Timestamp: $(date)"
  log ""

  # Download from S3 if requested
  if [ "$download_s3" = true ]; then
    if [ -z "$backup_file" ]; then
      log_error "Backup filename required when using --download-from-s3"
      exit 1
    fi

    backup_file=$(download_from_s3 "$backup_file")
    if [ $? -ne 0 ]; then
      log_error "Failed to download backup from S3"
      exit 1
    fi
  fi

  # Validate backup file
  if [ -z "$backup_file" ]; then
    log_error "No backup file specified"
    show_usage
    exit 1
  fi

  # Pre-flight checks
  check_dependencies
  validate_connection
  verify_backup_file "$backup_file"

  # Show backup info and confirm
  show_backup_info "$backup_file"
  confirm_restore "$backup_file"

  # Create safety backup
  local safety_backup=$(create_safety_backup)

  # Perform restore
  local restore_status="success"
  local restore_message="Restore completed successfully"

  if [ -n "$pitr_time" ]; then
    if ! perform_pitr "$pitr_time" "$backup_file"; then
      restore_status="error"
      restore_message="PITR restore failed"
    fi
  elif [ "$RESTORE_TYPE" = "schema" ]; then
    if ! perform_schema_restore "$backup_file"; then
      restore_status="error"
      restore_message="Schema restore failed"
    fi
  else
    if ! perform_full_restore "$backup_file"; then
      restore_status="error"
      restore_message="Full restore failed"
    fi
  fi

  # Verify restore
  if [ "$restore_status" = "success" ]; then
    if ! verify_restore; then
      restore_status="warning"
      restore_message="Restore completed but verification had issues"
    fi
  fi

  # Send notification
  send_notification "$restore_status" "$restore_message"

  log ""
  log "====================================================================="
  if [ "$restore_status" = "success" ]; then
    log_success "Database Restore Completed Successfully"
    if [ -n "$safety_backup" ]; then
      log "Safety backup location: $safety_backup"
    fi
  elif [ "$restore_status" = "warning" ]; then
    log_warning "Database Restore Completed with Warnings"
    if [ -n "$safety_backup" ]; then
      log "Safety backup location: $safety_backup"
    fi
  else
    log_error "Database Restore Failed"
    if [ -n "$safety_backup" ]; then
      log "You can restore from the safety backup: $safety_backup"
    fi
    exit 1
  fi
  log "====================================================================="

  # Cleanup
  unset PGPASSWORD
}

# Run main function
main "$@"
