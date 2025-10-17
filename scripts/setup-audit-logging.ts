#!/usr/bin/env tsx
/**
 * Setup Audit Logging System
 * Creates audit_log table and triggers for tracking all database changes
 *
 * Run with: npm run db:setup-audit
 */

import { createClient } from "@supabase/supabase-js";
import "dotenv/config";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("❌ Missing Supabase credentials");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function setupAuditLogging() {
  console.log("\n🔍 Setting up Audit Logging System...\n");

  try {
    // 1. Create audit_log table
    console.log("📋 Creating audit_log table...");

    const { error: tableError } = await supabase.rpc("exec_sql", {
      sql: `
        -- Create audit_log table
        CREATE TABLE IF NOT EXISTS audit_log (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
          actor_email VARCHAR(255),
          actor_name VARCHAR(255),
          action VARCHAR(50) NOT NULL, -- INSERT, UPDATE, DELETE
          entity VARCHAR(100) NOT NULL, -- Table name
          entity_id VARCHAR(255), -- ID of the affected record
          before JSONB, -- Previous state (for UPDATE/DELETE)
          after JSONB, -- New state (for INSERT/UPDATE)
          ip_address INET,
          user_agent TEXT,
          timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          metadata JSONB -- Additional context
        );

        -- Create indexes for efficient querying
        CREATE INDEX IF NOT EXISTS idx_audit_log_actor_id ON audit_log(actor_id);
        CREATE INDEX IF NOT EXISTS idx_audit_log_entity ON audit_log(entity);
        CREATE INDEX IF NOT EXISTS idx_audit_log_entity_id ON audit_log(entity_id);
        CREATE INDEX IF NOT EXISTS idx_audit_log_timestamp ON audit_log(timestamp DESC);
        CREATE INDEX IF NOT EXISTS idx_audit_log_action ON audit_log(action);

        -- Create composite index for common queries
        CREATE INDEX IF NOT EXISTS idx_audit_log_entity_entity_id
          ON audit_log(entity, entity_id, timestamp DESC);
      `
    });

    if (tableError) {
      console.error("❌ Error creating audit_log table:", tableError);
      throw tableError;
    }

    console.log("✅ audit_log table created successfully");

    // 2. Create audit logging function
    console.log("\n📝 Creating audit logging function...");

    const { error: functionError } = await supabase.rpc("exec_sql", {
      sql: `
        -- Function to log changes
        CREATE OR REPLACE FUNCTION log_audit_event(
          p_actor_id UUID,
          p_actor_email VARCHAR,
          p_actor_name VARCHAR,
          p_action VARCHAR,
          p_entity VARCHAR,
          p_entity_id VARCHAR,
          p_before JSONB,
          p_after JSONB,
          p_ip_address INET,
          p_user_agent TEXT,
          p_metadata JSONB
        ) RETURNS UUID AS $$
        DECLARE
          v_audit_id UUID;
        BEGIN
          INSERT INTO audit_log (
            actor_id,
            actor_email,
            actor_name,
            action,
            entity,
            entity_id,
            before,
            after,
            ip_address,
            user_agent,
            metadata
          ) VALUES (
            p_actor_id,
            p_actor_email,
            p_actor_name,
            p_action,
            p_entity,
            p_entity_id,
            p_before,
            p_after,
            p_ip_address,
            p_user_agent,
            p_metadata
          ) RETURNING id INTO v_audit_id;

          RETURN v_audit_id;
        END;
        $$ LANGUAGE plpgsql SECURITY DEFINER;
      `
    });

    if (functionError) {
      console.error("❌ Error creating audit function:", functionError);
      throw functionError;
    }

    console.log("✅ Audit logging function created successfully");

    // 3. Create trigger function for automatic audit logging
    console.log("\n⚡ Creating trigger functions...");

    const { error: triggerFunctionError } = await supabase.rpc("exec_sql", {
      sql: `
        -- Generic trigger function for audit logging
        CREATE OR REPLACE FUNCTION audit_trigger_func()
        RETURNS TRIGGER AS $$
        DECLARE
          v_action VARCHAR;
          v_before JSONB;
          v_after JSONB;
          v_entity_id VARCHAR;
        BEGIN
          -- Determine action
          IF (TG_OP = 'INSERT') THEN
            v_action := 'INSERT';
            v_before := NULL;
            v_after := row_to_json(NEW)::jsonb;
            v_entity_id := NEW.id::TEXT;
          ELSIF (TG_OP = 'UPDATE') THEN
            v_action := 'UPDATE';
            v_before := row_to_json(OLD)::jsonb;
            v_after := row_to_json(NEW)::jsonb;
            v_entity_id := NEW.id::TEXT;
          ELSIF (TG_OP = 'DELETE') THEN
            v_action := 'DELETE';
            v_before := row_to_json(OLD)::jsonb;
            v_after := NULL;
            v_entity_id := OLD.id::TEXT;
          END IF;

          -- Log the event (actor info will be set by application layer)
          PERFORM log_audit_event(
            NULL, -- actor_id (set by app)
            NULL, -- actor_email (set by app)
            NULL, -- actor_name (set by app)
            v_action,
            TG_TABLE_NAME,
            v_entity_id,
            v_before,
            v_after,
            NULL, -- ip_address (set by app)
            NULL, -- user_agent (set by app)
            NULL  -- metadata (set by app)
          );

          IF (TG_OP = 'DELETE') THEN
            RETURN OLD;
          ELSE
            RETURN NEW;
          END IF;
        END;
        $$ LANGUAGE plpgsql SECURITY DEFINER;
      `
    });

    if (triggerFunctionError) {
      console.error("❌ Error creating trigger function:", triggerFunctionError);
      throw triggerFunctionError;
    }

    console.log("✅ Trigger functions created successfully");

    // 4. Apply triggers to critical tables
    console.log("\n🔗 Applying audit triggers to tables...");

    const tablesToAudit = [
      'users',
      'clients',
      'equipment',
      'service_requests',
      'invoices',
      'payments',
      'approved_zips'
    ];

    for (const table of tablesToAudit) {
      const { error: triggerError } = await supabase.rpc("exec_sql", {
        sql: `
          DROP TRIGGER IF EXISTS audit_${table}_trigger ON ${table};

          CREATE TRIGGER audit_${table}_trigger
          AFTER INSERT OR UPDATE OR DELETE ON ${table}
          FOR EACH ROW
          EXECUTE FUNCTION audit_trigger_func();
        `
      });

      if (triggerError) {
        console.warn(`⚠️  Warning: Could not apply trigger to ${table}:`, triggerError.message);
      } else {
        console.log(`  ✅ Trigger applied to ${table}`);
      }
    }

    // 5. Create RLS policies for audit_log
    console.log("\n🔒 Setting up RLS policies...");

    const { error: rlsError } = await supabase.rpc("exec_sql", {
      sql: `
        -- Enable RLS on audit_log
        ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

        -- Drop existing policies if any
        DROP POLICY IF EXISTS "Admin users can view all audit logs" ON audit_log;
        DROP POLICY IF EXISTS "Users can view their own audit logs" ON audit_log;
        DROP POLICY IF EXISTS "Service role can insert audit logs" ON audit_log;

        -- Policy: Admin users (rank 5) can view all audit logs
        CREATE POLICY "Admin users can view all audit logs"
        ON audit_log FOR SELECT
        TO authenticated
        USING (
          EXISTS (
            SELECT 1 FROM users
            WHERE users.id = auth.uid()
            AND users.rank = 5
          )
        );

        -- Policy: Users can view their own audit logs
        CREATE POLICY "Users can view their own audit logs"
        ON audit_log FOR SELECT
        TO authenticated
        USING (actor_id = auth.uid());

        -- Policy: Service role can insert (application layer handles this)
        CREATE POLICY "Service role can insert audit logs"
        ON audit_log FOR INSERT
        TO service_role
        WITH CHECK (true);
      `
    });

    if (rlsError) {
      console.error("❌ Error setting up RLS:", rlsError);
      throw rlsError;
    }

    console.log("✅ RLS policies configured successfully");

    // 6. Create helper view for audit log queries
    console.log("\n📊 Creating audit log views...");

    const { error: viewError } = await supabase.rpc("exec_sql", {
      sql: `
        -- View with joined user information
        CREATE OR REPLACE VIEW audit_log_detailed AS
        SELECT
          al.id,
          al.actor_id,
          al.actor_email,
          al.actor_name,
          u.email as user_email,
          u.first_name || ' ' || u.last_name as user_full_name,
          al.action,
          al.entity,
          al.entity_id,
          al.before,
          al.after,
          al.ip_address,
          al.user_agent,
          al.timestamp,
          al.metadata
        FROM audit_log al
        LEFT JOIN users u ON al.actor_id = u.id
        ORDER BY al.timestamp DESC;
      `
    });

    if (viewError) {
      console.warn("⚠️  Warning: Could not create view:", viewError.message);
    } else {
      console.log("✅ Audit log views created successfully");
    }

    console.log("\n✅ Audit Logging System setup complete!\n");
    console.log("📋 Summary:");
    console.log("  - audit_log table created with indexes");
    console.log("  - Audit logging functions created");
    console.log("  - Triggers applied to critical tables");
    console.log("  - RLS policies configured");
    console.log("  - Helper views created\n");

  } catch (error) {
    console.error("\n❌ Setup failed:", error);
    process.exit(1);
  }
}

// Run setup
setupAuditLogging().then(() => process.exit(0));
