#!/bin/bash

# Apply all migrations using psql directly
# This avoids Supabase pooler connection issues

DB_URL="postgresql://postgres:MAR56140108.@db.uugszilvvcrjtcwkpdqc.supabase.co:5432/postgres?sslmode=require"
MIGRATIONS_DIR="supabase/migrations"

# Get list of applied migrations
APPLIED=$(psql "$DB_URL" -t -c "SELECT version FROM supabase_migrations.schema_migrations ORDER BY version;" | tr -d ' ')

echo "=== Starting Migration Application ==="
echo ""

# Loop through all migration files
for file in $(ls -1 "$MIGRATIONS_DIR"/*.sql | grep -E "/[0-9]" | sort); do
    filename=$(basename "$file")
    version=$(echo "$filename" | grep -oE '^[0-9]+')
    name=$(echo "$filename" | sed 's/^[0-9]*_//' | sed 's/.sql$//')

    # Skip if already applied
    if echo "$APPLIED" | grep -q "^$version$"; then
        echo "SKIP: $filename (already applied)"
        continue
    fi

    echo ""
    echo "========================================="
    echo "APPLYING: $filename"
    echo "========================================="

    # Apply migration
    if psql "$DB_URL" -f "$file" 2>&1 | tail -30; then
        # Mark as applied
        psql "$DB_URL" -c "INSERT INTO supabase_migrations.schema_migrations (version, statements, name) VALUES ('$version', ARRAY['Applied via script'], '$name') ON CONFLICT DO NOTHING;" >/dev/null 2>&1

        if [ $? -eq 0 ]; then
            echo "SUCCESS: $filename applied and marked"
        else
            echo "WARNING: $filename applied but failed to mark in tracking table"
        fi
    else
        echo ""
        echo "ERROR: Failed to apply $filename"
        echo "Stopping migration process."
        exit 1
    fi
done

echo ""
echo "=== Migration Application Complete ==="
echo ""

# Show final count
FINAL_COUNT=$(psql "$DB_URL" -t -c "SELECT COUNT(*) FROM supabase_migrations.schema_migrations;" | tr -d ' ')
echo "Total migrations applied: $FINAL_COUNT"
