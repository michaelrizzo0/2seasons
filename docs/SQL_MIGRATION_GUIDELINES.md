# SQL Migration Guidelines for 2 Seasons HVAC

## 🔒 Security Requirements

### 1. Function Search Path Security

**ALWAYS** set explicit search_path for all functions to prevent privilege escalation attacks.

✅ **CORRECT:**
```sql
CREATE OR REPLACE FUNCTION my_function()
RETURNS void
SECURITY DEFINER  -- or SECURITY INVOKER
SET search_path = public, pg_temp  -- ✅ REQUIRED
LANGUAGE plpgsql
AS $$
BEGIN
  -- function code
END;
$$;
```

❌ **INCORRECT:**
```sql
CREATE OR REPLACE FUNCTION my_function()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  -- Missing search_path - SECURITY VULNERABILITY!
END;
$$;
```

**Why?** Without explicit search_path, an attacker could create malicious functions/tables in their own schema and trick your function into using them.

### 2. Row Level Security (RLS)

**ALWAYS** enable RLS on all tables that contain user data.

✅ **CORRECT:**
```sql
CREATE TABLE my_table (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  data TEXT
);

-- Enable RLS
ALTER TABLE my_table ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY service_role_all ON my_table
  FOR ALL
  TO service_role
  USING (true);

CREATE POLICY authenticated_read ON my_table
  FOR SELECT
  TO authenticated
  USING (true);
```

❌ **INCORRECT:**
```sql
CREATE TABLE my_table (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  data TEXT
);
-- Missing RLS - DATA LEAK VULNERABILITY!
```

**Exceptions:** System/reference tables like `spatial_ref_sys` should have RLS enabled with read-only policies.

## 🏗️ Database Best Practices

### 3. UUID Generation

**ALWAYS** use `gen_random_uuid()` (built-in PostgreSQL 13+) instead of `uuid_generate_v4()`.

✅ **CORRECT:**
```sql
CREATE TABLE my_table (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid()
);
```

❌ **INCORRECT:**
```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";  -- Not needed
CREATE TABLE my_table (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4()  -- Requires extension
);
```

### 4. Index Predicates

**NEVER** use volatile functions (NOW(), CURRENT_DATE, CURRENT_TIMESTAMP) in index WHERE clauses.

✅ **CORRECT:**
```sql
-- Just index the column
CREATE INDEX idx_warranty_end ON equipment(warranty_end)
  WHERE warranty_end IS NOT NULL;
```

❌ **INCORRECT:**
```sql
-- NOW() is VOLATILE, not IMMUTABLE - will fail
CREATE INDEX idx_warranty_end ON equipment(warranty_end)
  WHERE warranty_end > NOW();
```

### 5. IF NOT EXISTS

**ALWAYS** use `IF NOT EXISTS` for idempotent migrations.

✅ **CORRECT:**
```sql
CREATE TABLE IF NOT EXISTS my_table (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid()
);

CREATE INDEX IF NOT EXISTS idx_my_table_id ON my_table(id);
```

### 6. Schema Conflicts

**ALWAYS** check if tables exist before trying to recreate them with different schemas.

✅ **CORRECT:**
```sql
-- Drop if schema needs to change
DROP TABLE IF EXISTS my_table CASCADE;

CREATE TABLE my_table (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  new_column TEXT  -- Different schema
);
```

## 🔧 Migration Patterns

### 7. Updated_at Triggers

**ALWAYS** use the standard pattern for `updated_at` columns.

```sql
-- Create updated_at function (once per database)
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER
SET search_path = public, pg_temp  -- ✅ REQUIRED
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Apply to table
CREATE TRIGGER trigger_my_table_updated_at
  BEFORE UPDATE ON my_table
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

### 8. Reserved Keywords

**AVOID** using PostgreSQL reserved keywords as column/variable names.

❌ **INCORRECT:**
```sql
CREATE FUNCTION calculate_date(
  current_date DATE  -- "current_date" is reserved!
)
```

✅ **CORRECT:**
```sql
CREATE FUNCTION calculate_date(
  p_current_date DATE  -- Use prefix to avoid reserved words
)
```

### 9. Function Parameter Prefixes

**ALWAYS** prefix function parameters to avoid conflicts.

✅ **CORRECT:**
```sql
CREATE FUNCTION get_customer(
  p_customer_id UUID,  -- ✅ Prefixed
  p_include_deleted BOOLEAN DEFAULT false
)
```

## 📝 Migration Template

Use this template for all new migrations:

```sql
-- =====================================================
-- Migration: [Brief Description]
-- Description: [Detailed description of what this does]
-- Date: [YYYY-MM-DD]
-- =====================================================

-- =====================================================
-- 1. TABLES
-- =====================================================

CREATE TABLE IF NOT EXISTS my_table (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Columns
  name VARCHAR(255) NOT NULL,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 2. INDEXES
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_my_table_name ON my_table(name);

-- =====================================================
-- 3. FUNCTIONS
-- =====================================================

CREATE OR REPLACE FUNCTION my_function(
  p_param UUID
)
RETURNS void
SET search_path = public, pg_temp  -- ✅ REQUIRED
LANGUAGE plpgsql
AS $$
BEGIN
  -- Function code
END;
$$;

-- =====================================================
-- 4. TRIGGERS
-- =====================================================

CREATE TRIGGER trigger_my_table_updated_at
  BEFORE UPDATE ON my_table
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- 5. RLS POLICIES
-- =====================================================

ALTER TABLE my_table ENABLE ROW LEVEL SECURITY;

CREATE POLICY service_role_all ON my_table
  FOR ALL
  TO service_role
  USING (true);

-- =====================================================
-- 6. COMMENTS
-- =====================================================

COMMENT ON TABLE my_table IS 'Description of what this table stores';
```

## 🚨 Security Checklist

Before committing any migration, verify:

- [ ] All functions have `SET search_path = public, pg_temp`
- [ ] All tables have RLS enabled (except system tables)
- [ ] All tables have appropriate RLS policies
- [ ] No volatile functions in index predicates
- [ ] Using `gen_random_uuid()` instead of `uuid_generate_v4()`
- [ ] Using `IF NOT EXISTS` for idempotent operations
- [ ] No reserved keywords as identifiers
- [ ] Function parameters are prefixed (e.g., `p_*`)
- [ ] All timestamps use `TIMESTAMPTZ` not `TIMESTAMP`

## 📊 Testing Migrations

### Local Testing
```bash
# Apply migration directly with psql
psql "$DATABASE_URL" -f supabase/migrations/YYYYMMDD_migration_name.sql
```

### Verify Security
```bash
# Check for functions without secure search_path
psql "$DATABASE_URL" -c "
SELECT proname, prosrc
FROM pg_proc
WHERE pronamespace = 'public'::regnamespace
  AND prosrc NOT LIKE '%search_path%';
"

# Check for tables without RLS
psql "$DATABASE_URL" -c "
SELECT tablename
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename NOT IN (
    SELECT tablename
    FROM pg_tables t
    JOIN pg_class c ON t.tablename = c.relname
    WHERE c.relrowsecurity = true
  );
"
```

## 🔄 Migration Deployment

### Production Deployment Process

1. **Always use direct psql connection** (not Supabase pooler which times out)
2. **Run migrations in order** using version numbers
3. **Test each migration** before proceeding to next
4. **Mark migrations as applied** in tracking table

```bash
# Use this script for production
/Users/mrizzo/Desktop/2seasons/apply_migrations.sh
```

## 🆘 Common Issues & Fixes

### Issue: "function has role mutable search_path"
**Fix:** Add `SET search_path = public, pg_temp` to function definition

### Issue: "table is public but RLS has not been enabled"
**Fix:** `ALTER TABLE my_table ENABLE ROW LEVEL SECURITY;`

### Issue: "functions in index predicate must be marked IMMUTABLE"
**Fix:** Remove NOW()/CURRENT_DATE from WHERE clause

### Issue: "uuid_generate_v4() does not exist"
**Fix:** Use `gen_random_uuid()` instead

### Issue: "column does not exist"
**Fix:** Verify table schema matches migration expectations

## 📚 Reference

- [PostgreSQL Security Best Practices](https://www.postgresql.org/docs/current/sql-createfunction.html)
- [Supabase RLS Documentation](https://supabase.com/docs/guides/auth/row-level-security)
- [PostgreSQL Reserved Keywords](https://www.postgresql.org/docs/current/sql-keywords-appendix.html)

---

**Last Updated:** 2025-10-15
**Maintained By:** Development Team
