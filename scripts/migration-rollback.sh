#!/bin/bash

###############################################################################
# Database Migration Rollback Script
# Safely rollback database migrations with version control
###############################################################################

set -euo pipefail

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
MIGRATIONS_DIR="$PROJECT_ROOT/supabase/migrations"
ROLLBACK_DIR="$PROJECT_ROOT/backups/rollbacks"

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

# Metadata
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
LOG_FILE="$ROLLBACK_DIR/rollback_${TIMESTAMP}.log"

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
Database Migration Rollback Script

Usage: $0 [OPTIONS]

Options:
  -h, --help                   Show this help message
  -t, --target VERSION         Target migration version to rollback to
  -s, --steps N                Number of migrations to rollback (default: 1)
  -l, --list                   List applied migrations
  -d, --dry-run                Show what would be rolled back without executing
  -n, --no-confirm             Skip confirmation prompt (dangerous!)
  -f, --force                  Force rollback even with data loss warnings
  --create-backup              Create backup before rollback (recommended)

Examples:
  # List applied migrations
  $0 --list

  # Rollback last migration
  $0 --steps 1

  # Rollback to specific version
  $0 --target 20251013120000

  # Dry run rollback
  $0 --steps 2 --dry-run

  # Rollback with backup
  $0 --steps 1 --create-backup

Migration File Naming Convention:
  YYYYMMDDHHMMSS_description.sql
  Example: 20251013120000_add_customer_preferences.sql

EOF
}

check_dependencies() {
  log "Checking dependencies..."

  local missing_deps=()

  if ! command -v psql &> /dev/null; then
    missing_deps+=("psql (postgresql-client)")
  fi

  if ! command -v supabase &> /dev/null; then
    log_warning "supabase CLI not found - using manual rollback"
  fi

  if [ ${#missing_deps[@]} -ne 0 ]; then
    log_error "Missing dependencies: ${missing_deps[*]}"
    exit 1
  fi

  log_success "Dependencies checked"
}

create_rollback_directory() {
  if [ ! -d "$ROLLBACK_DIR" ]; then
    mkdir -p "$ROLLBACK_DIR"
    log_success "Created rollback directory: $ROLLBACK_DIR"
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
    exit 1
  fi

  log_success "Database connection validated"
}

setup_migrations_table() {
  log "Setting up migrations tracking table..."

  export PGPASSWORD="$DB_PASSWORD"

  psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" <<EOF 2>> "$LOG_FILE"
CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(255) PRIMARY KEY,
  applied_at TIMESTAMP DEFAULT NOW(),
  description TEXT,
  checksum VARCHAR(64),
  execution_time_ms INTEGER,
  rollback_sql TEXT
);

CREATE TABLE IF NOT EXISTS migration_rollbacks (
  id SERIAL PRIMARY KEY,
  version VARCHAR(255) NOT NULL,
  rolled_back_at TIMESTAMP DEFAULT NOW(),
  rolled_back_by VARCHAR(255),
  reason TEXT,
  backup_location TEXT
);
EOF

  log_success "Migrations table ready"
}

list_applied_migrations() {
  log "Applied migrations:"
  echo ""

  export PGPASSWORD="$DB_PASSWORD"

  psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "
    SELECT
      version,
      description,
      TO_CHAR(applied_at, 'YYYY-MM-DD HH24:MI:SS') as applied_at,
      ROUND(execution_time_ms / 1000.0, 2) || 's' as duration
    FROM schema_migrations
    ORDER BY version DESC;
  " 2>> "$LOG_FILE"
}

get_migration_history() {
  export PGPASSWORD="$DB_PASSWORD"

  psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -t -A -c "
    SELECT version FROM schema_migrations ORDER BY version DESC;
  " 2>> "$LOG_FILE"
}

find_migration_file() {
  local version="$1"
  local migration_file=""

  # Try .sql extension
  if [ -f "$MIGRATIONS_DIR/${version}_*.sql" ]; then
    migration_file="$MIGRATIONS_DIR/${version}_*.sql"
  elif [ -f "$MIGRATIONS_DIR/${version}.sql" ]; then
    migration_file="$MIGRATIONS_DIR/${version}.sql"
  else
    # Search for file starting with version
    migration_file=$(find "$MIGRATIONS_DIR" -name "${version}*.sql" -type f | head -1)
  fi

  echo "$migration_file"
}

create_rollback_sql() {
  local version="$1"
  local migration_file="$2"

  log "Generating rollback SQL for migration $version..."

  local rollback_file="$ROLLBACK_DIR/rollback_${version}_${TIMESTAMP}.sql"

  # Check if rollback SQL is stored in database
  export PGPASSWORD="$DB_PASSWORD"

  local stored_rollback=$(psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -t -A -c "
    SELECT rollback_sql FROM schema_migrations WHERE version = '$version';
  " 2>> "$LOG_FILE")

  if [ -n "$stored_rollback" ] && [ "$stored_rollback" != "" ]; then
    echo "$stored_rollback" > "$rollback_file"
    log_success "Using stored rollback SQL"
    echo "$rollback_file"
    return 0
  fi

  # Check for companion .down.sql file
  local down_file="${migration_file%.sql}.down.sql"
  if [ -f "$down_file" ]; then
    cp "$down_file" "$rollback_file"
    log_success "Using .down.sql file: $down_file"
    echo "$rollback_file"
    return 0
  fi

  # Generate automatic rollback (basic - may need manual intervention)
  log_warning "No explicit rollback SQL found - generating automatic rollback"

  cat > "$rollback_file" <<EOF
-- Automatic rollback for migration $version
-- WARNING: This is a best-effort automatic rollback
-- Manual review is recommended!

BEGIN;

-- Rollback strategy based on common patterns
-- You may need to customize this!

-- If migration created tables
-- DROP TABLE IF EXISTS table_name CASCADE;

-- If migration added columns
-- ALTER TABLE table_name DROP COLUMN IF EXISTS column_name;

-- If migration created indexes
-- DROP INDEX IF EXISTS index_name;

-- If migration added constraints
-- ALTER TABLE table_name DROP CONSTRAINT IF EXISTS constraint_name;

-- Add your custom rollback logic here

ROLLBACK; -- Change to COMMIT after reviewing
EOF

  log_warning "Generated template rollback SQL: $rollback_file"
  log_warning "MANUAL REVIEW REQUIRED before executing!"

  echo "$rollback_file"
}

analyze_migration_impact() {
  local migration_file="$1"

  log "Analyzing migration impact..."

  # Check for data loss indicators
  local has_drop_table=$(grep -i "DROP TABLE" "$migration_file" | wc -l)
  local has_drop_column=$(grep -i "DROP COLUMN" "$migration_file" | wc -l)
  local has_truncate=$(grep -i "TRUNCATE" "$migration_file" | wc -l)

  local data_loss_risk=false

  if [ $has_drop_table -gt 0 ]; then
    log_warning "Migration drops table(s) - POTENTIAL DATA LOSS"
    data_loss_risk=true
  fi

  if [ $has_drop_column -gt 0 ]; then
    log_warning "Migration drops column(s) - POTENTIAL DATA LOSS"
    data_loss_risk=true
  fi

  if [ $has_truncate -gt 0 ]; then
    log_warning "Migration truncates data - DATA LOSS"
    data_loss_risk=true
  fi

  if [ "$data_loss_risk" = true ]; then
    return 1
  else
    log "No obvious data loss risks detected"
    return 0
  fi
}

create_pre_rollback_backup() {
  log "Creating pre-rollback backup..."

  if [ -f "$SCRIPT_DIR/database-backup.sh" ]; then
    BACKUP_DIR="$ROLLBACK_DIR" "$SCRIPT_DIR/database-backup.sh"

    if [ $? -eq 0 ]; then
      log_success "Pre-rollback backup created"
      return 0
    else
      log_error "Failed to create pre-rollback backup"
      return 1
    fi
  else
    log_warning "Backup script not found, skipping backup"
    return 0
  fi
}

execute_rollback() {
  local rollback_file="$1"
  local version="$2"
  local dry_run="${3:-false}"

  log "Executing rollback for migration $version..."

  if [ "$dry_run" = true ]; then
    log "DRY RUN - showing rollback SQL:"
    echo ""
    cat "$rollback_file"
    echo ""
    log "DRY RUN - no changes made"
    return 0
  fi

  export PGPASSWORD="$DB_PASSWORD"

  # Execute rollback SQL
  if psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "$rollback_file" 2>> "$LOG_FILE"; then
    log_success "Rollback SQL executed successfully"

    # Record rollback in database
    psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" <<EOF 2>> "$LOG_FILE"
INSERT INTO migration_rollbacks (version, rolled_back_by, reason)
VALUES ('$version', CURRENT_USER, 'Manual rollback via script');

DELETE FROM schema_migrations WHERE version = '$version';
EOF

    log_success "Migration $version rolled back"
    return 0
  else
    log_error "Rollback execution failed"
    return 1
  fi
}

confirm_rollback() {
  local version="$1"
  local no_confirm="${2:-false}"

  if [ "$no_confirm" = true ]; then
    return 0
  fi

  log_warning "You are about to rollback migration: $version"
  log_warning "This action may be irreversible!"
  echo ""

  read -p "$(echo -e ${YELLOW}Are you sure you want to continue? Type 'rollback' to confirm: ${NC})" -r
  echo

  if [[ "$REPLY" != "rollback" ]]; then
    log "Rollback cancelled by user"
    exit 0
  fi

  log "Rollback confirmed"
}

rollback_single_migration() {
  local version="$1"
  local dry_run="${2:-false}"
  local create_backup="${3:-false}"
  local force="${4:-false}"

  log "Processing rollback for migration: $version"

  # Find migration file
  local migration_file=$(find_migration_file "$version")

  if [ -z "$migration_file" ] || [ ! -f "$migration_file" ]; then
    log_error "Migration file not found for version: $version"
    return 1
  fi

  log "Migration file: $migration_file"

  # Analyze impact
  if ! analyze_migration_impact "$migration_file" && [ "$force" != true ]; then
    log_error "Migration has data loss risks. Use --force to proceed anyway."
    return 1
  fi

  # Create backup if requested
  if [ "$create_backup" = true ] && [ "$dry_run" != true ]; then
    if ! create_pre_rollback_backup; then
      log_error "Backup failed. Aborting rollback."
      return 1
    fi
  fi

  # Generate rollback SQL
  local rollback_file=$(create_rollback_sql "$version" "$migration_file")

  if [ ! -f "$rollback_file" ]; then
    log_error "Failed to create rollback SQL"
    return 1
  fi

  # Execute rollback
  if ! execute_rollback "$rollback_file" "$version" "$dry_run"; then
    log_error "Rollback failed for migration: $version"
    return 1
  fi

  log_success "Successfully rolled back migration: $version"
  return 0
}

rollback_multiple_migrations() {
  local steps="$1"
  local dry_run="${2:-false}"
  local create_backup="${3:-false}"
  local force="${4:-false}"

  log "Rolling back $steps migration(s)..."

  # Get migration history
  local migrations=($(get_migration_history | head -n "$steps"))

  if [ ${#migrations[@]} -eq 0 ]; then
    log_error "No migrations found to rollback"
    return 1
  fi

  if [ ${#migrations[@]} -lt "$steps" ]; then
    log_warning "Only ${#migrations[@]} migration(s) available, rolling back all"
  fi

  log "Migrations to rollback:"
  for version in "${migrations[@]}"; do
    echo "  - $version"
  done
  echo ""

  # Create single backup before all rollbacks
  if [ "$create_backup" = true ] && [ "$dry_run" != true ]; then
    if ! create_pre_rollback_backup; then
      log_error "Backup failed. Aborting rollback."
      return 1
    fi
  fi

  # Rollback each migration
  local success_count=0
  for version in "${migrations[@]}"; do
    if rollback_single_migration "$version" "$dry_run" false "$force"; then
      ((success_count++))
    else
      log_error "Failed to rollback migration: $version"
      log_error "Stopping rollback process"
      break
    fi
  done

  log "Successfully rolled back $success_count of ${#migrations[@]} migration(s)"

  if [ $success_count -eq ${#migrations[@]} ]; then
    return 0
  else
    return 1
  fi
}

rollback_to_version() {
  local target_version="$1"
  local dry_run="${2:-false}"
  local create_backup="${3:-false}"
  local force="${4:-false}"

  log "Rolling back to version: $target_version"

  # Get all migrations after target version
  export PGPASSWORD="$DB_PASSWORD"

  local migrations=($(psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -t -A -c "
    SELECT version FROM schema_migrations
    WHERE version > '$target_version'
    ORDER BY version DESC;
  " 2>> "$LOG_FILE"))

  if [ ${#migrations[@]} -eq 0 ]; then
    log "Database is already at or before version $target_version"
    return 0
  fi

  log "Found ${#migrations[@]} migration(s) to rollback"

  rollback_multiple_migrations "${#migrations[@]}" "$dry_run" "$create_backup" "$force"
}

###############################################################################
# Main Execution
###############################################################################

main() {
  # Parse command line arguments
  local list_mode=false
  local dry_run=false
  local no_confirm=false
  local create_backup=false
  local force=false
  local steps=1
  local target_version=""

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
      -t|--target)
        target_version="$2"
        shift 2
        ;;
      -s|--steps)
        steps="$2"
        shift 2
        ;;
      -d|--dry-run)
        dry_run=true
        shift
        ;;
      -n|--no-confirm)
        no_confirm=true
        shift
        ;;
      -f|--force)
        force=true
        shift
        ;;
      --create-backup)
        create_backup=true
        shift
        ;;
      *)
        log_error "Unknown option: $1"
        show_usage
        exit 1
        ;;
    esac
  done

  log "====================================================================="
  log "Database Migration Rollback"
  log "====================================================================="
  log "Timestamp: $(date)"
  log ""

  # Create rollback directory
  create_rollback_directory

  # Check dependencies
  check_dependencies

  # Validate connection
  validate_connection

  # Setup migrations table
  setup_migrations_table

  # Handle list mode
  if [ "$list_mode" = true ]; then
    list_applied_migrations
    exit 0
  fi

  # Determine rollback mode
  if [ -n "$target_version" ]; then
    # Rollback to specific version
    confirm_rollback "$target_version" "$no_confirm"
    rollback_to_version "$target_version" "$dry_run" "$create_backup" "$force"
  else
    # Rollback N steps
    confirm_rollback "last $steps migration(s)" "$no_confirm"
    rollback_multiple_migrations "$steps" "$dry_run" "$create_backup" "$force"
  fi

  local exit_code=$?

  log ""
  log "====================================================================="
  if [ $exit_code -eq 0 ]; then
    log_success "Migration Rollback Completed Successfully"
  else
    log_error "Migration Rollback Failed"
  fi
  log "====================================================================="

  # Cleanup
  unset PGPASSWORD

  exit $exit_code
}

# Run main function
main "$@"
