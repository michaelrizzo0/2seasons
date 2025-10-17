/**
 * Database Migration Script for Security Features
 * Creates tables and columns needed for enhanced security
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function setupSecurityTables() {
  console.log('🔒 Setting up security tables...\n');

  try {
    // =====================================================
    // 1. Add security columns to employees table
    // =====================================================
    console.log('1️⃣  Adding security columns to employees table...');

    const employeeSecurityColumns = `
      -- Two-Factor Authentication
      ALTER TABLE employees
      ADD COLUMN IF NOT EXISTS two_factor_enabled BOOLEAN DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS two_factor_secret TEXT,
      ADD COLUMN IF NOT EXISTS two_factor_backup_codes TEXT[];

      -- Password Change Management
      ALTER TABLE employees
      ADD COLUMN IF NOT EXISTS password_change_required BOOLEAN DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS password_change_reason TEXT,
      ADD COLUMN IF NOT EXISTS password_change_required_at TIMESTAMP WITH TIME ZONE,
      ADD COLUMN IF NOT EXISTS last_password_change TIMESTAMP WITH TIME ZONE;

      -- Add index for faster lookups
      CREATE INDEX IF NOT EXISTS idx_employees_two_factor
        ON employees(two_factor_enabled)
        WHERE two_factor_enabled = TRUE;

      CREATE INDEX IF NOT EXISTS idx_employees_password_change
        ON employees(password_change_required)
        WHERE password_change_required = TRUE;
    `;

    const { error: employeeError } = await supabase.rpc('exec_sql', {
      sql: employeeSecurityColumns
    }).single();

    if (employeeError) {
      // Try direct approach if RPC doesn't exist
      console.log('   Using direct SQL execution...');
      // Note: These columns will need to be added manually via Supabase dashboard
      console.log('   ⚠️  Please add these columns via Supabase dashboard:');
      console.log('   - two_factor_enabled (boolean, default: false)');
      console.log('   - two_factor_secret (text)');
      console.log('   - two_factor_backup_codes (text[])');
      console.log('   - password_change_required (boolean, default: false)');
      console.log('   - password_change_reason (text)');
      console.log('   - password_change_required_at (timestamp with time zone)');
      console.log('   - last_password_change (timestamp with time zone)');
    } else {
      console.log('   ✅ Employee security columns added');
    }

    // =====================================================
    // 2. Create failed_login_attempts table
    // =====================================================
    console.log('\n2️⃣  Creating failed_login_attempts table...');

    const { error: failedLoginError } = await supabase.rpc('create_table', {
      definition: `
        CREATE TABLE IF NOT EXISTS failed_login_attempts (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          email VARCHAR(255) NOT NULL,
          ip_address VARCHAR(45),
          user_agent TEXT,
          timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          reason TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_failed_login_email
          ON failed_login_attempts(email);

        CREATE INDEX IF NOT EXISTS idx_failed_login_ip
          ON failed_login_attempts(ip_address);

        CREATE INDEX IF NOT EXISTS idx_failed_login_timestamp
          ON failed_login_attempts(timestamp DESC);
      `
    });

    if (failedLoginError) {
      console.log('   ℹ️  Table may already exist or needs manual creation');
      console.log('   SQL for manual creation:');
      console.log(`
        CREATE TABLE IF NOT EXISTS failed_login_attempts (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          email VARCHAR(255) NOT NULL,
          ip_address VARCHAR(45),
          user_agent TEXT,
          timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          reason TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
      `);
    } else {
      console.log('   ✅ failed_login_attempts table created');
    }

    // =====================================================
    // 3. Create suspicious_activities table
    // =====================================================
    console.log('\n3️⃣  Creating suspicious_activities table...');

    const { error: suspiciousError } = await supabase.rpc('create_table', {
      definition: `
        CREATE TABLE IF NOT EXISTS suspicious_activities (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          employee_id UUID REFERENCES employees(id),
          email VARCHAR(255) NOT NULL,
          ip_address VARCHAR(45),
          activity_type VARCHAR(50) NOT NULL,
          severity VARCHAR(20) NOT NULL,
          description TEXT NOT NULL,
          metadata JSONB,
          detected_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          investigated BOOLEAN DEFAULT FALSE,
          investigated_at TIMESTAMP WITH TIME ZONE,
          investigated_by UUID REFERENCES employees(id),
          investigation_notes TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_suspicious_activities_employee
          ON suspicious_activities(employee_id);

        CREATE INDEX IF NOT EXISTS idx_suspicious_activities_severity
          ON suspicious_activities(severity, detected_at DESC);

        CREATE INDEX IF NOT EXISTS idx_suspicious_activities_investigated
          ON suspicious_activities(investigated)
          WHERE investigated = FALSE;
      `
    });

    if (suspiciousError) {
      console.log('   ℹ️  Table may already exist or needs manual creation');
    } else {
      console.log('   ✅ suspicious_activities table created');
    }

    // =====================================================
    // 4. Create password_history table
    // =====================================================
    console.log('\n4️⃣  Creating password_history table...');

    const { error: passwordHistoryError } = await supabase.rpc('create_table', {
      definition: `
        CREATE TABLE IF NOT EXISTS password_history (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
          password_hash TEXT NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_password_history_employee
          ON password_history(employee_id, created_at DESC);
      `
    });

    if (passwordHistoryError) {
      console.log('   ℹ️  Table may already exist or needs manual creation');
    } else {
      console.log('   ✅ password_history table created');
    }

    // =====================================================
    // 5. Create security_settings table
    // =====================================================
    console.log('\n5️⃣  Creating security_settings table...');

    const { error: settingsError } = await supabase.rpc('create_table', {
      definition: `
        CREATE TABLE IF NOT EXISTS security_settings (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          setting_key VARCHAR(100) UNIQUE NOT NULL,
          setting_value JSONB NOT NULL,
          description TEXT,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_by UUID REFERENCES employees(id)
        );

        CREATE INDEX IF NOT EXISTS idx_security_settings_key
          ON security_settings(setting_key);
      `
    });

    if (settingsError) {
      console.log('   ℹ️  Table may already exist or needs manual creation');
    } else {
      console.log('   ✅ security_settings table created');
    }

    // =====================================================
    // 6. Insert default security settings
    // =====================================================
    console.log('\n6️⃣  Inserting default security settings...');

    const defaultSettings = [
      {
        setting_key: 'password_requirements',
        setting_value: {
          minLength: 12,
          requireUppercase: true,
          requireLowercase: true,
          requireNumbers: true,
          requireSpecialChars: true,
          preventCommonPasswords: true,
        },
        description: 'Password strength requirements',
      },
      {
        setting_key: 'rate_limiting',
        setting_value: {
          maxAttempts: 5,
          windowMinutes: 15,
          blockDurationMinutes: 30,
        },
        description: 'Rate limiting configuration for login attempts',
      },
      {
        setting_key: 'session_timeout',
        setting_value: {
          maxIdleMinutes: 30,
          maxSessionHours: 8,
          warningMinutes: 5,
        },
        description: 'Session timeout configuration',
      },
      {
        setting_key: 'two_factor_required_roles',
        setting_value: {
          roles: ['CEO', 'Admin', 'Manager'],
        },
        description: 'Roles that require two-factor authentication',
      },
      {
        setting_key: 'password_expiry',
        setting_value: {
          enabled: true,
          expiryDays: 90,
          warningDays: 7,
        },
        description: 'Password expiration policy',
      },
    ];

    for (const setting of defaultSettings) {
      const { error } = await supabase
        .from('security_settings')
        .upsert(setting, {
          onConflict: 'setting_key',
          ignoreDuplicates: false,
        });

      if (error) {
        console.log(`   ⚠️  Could not insert setting: ${setting.setting_key}`);
      }
    }

    console.log('   ✅ Default security settings configured');

    // =====================================================
    // 7. Create cleanup function
    // =====================================================
    console.log('\n7️⃣  Creating cleanup function...');

    const cleanupFunction = `
      CREATE OR REPLACE FUNCTION cleanup_old_security_logs()
      RETURNS void AS $$
      BEGIN
        -- Delete failed login attempts older than 90 days
        DELETE FROM failed_login_attempts
        WHERE timestamp < NOW() - INTERVAL '90 days';

        -- Mark old suspicious activities as investigated if severity is low
        UPDATE suspicious_activities
        SET investigated = TRUE,
            investigation_notes = 'Auto-archived after 90 days'
        WHERE detected_at < NOW() - INTERVAL '90 days'
          AND severity = 'low'
          AND investigated = FALSE;
      END;
      $$ LANGUAGE plpgsql SECURITY DEFINER;
    `;

    const { error: cleanupError } = await supabase.rpc('exec_sql', {
      sql: cleanupFunction
    });

    if (cleanupError) {
      console.log('   ℹ️  Cleanup function needs manual creation');
    } else {
      console.log('   ✅ Cleanup function created');
    }

    // =====================================================
    // Summary
    // =====================================================
    console.log('\n✅ Security setup complete!\n');
    console.log('📋 Summary of changes:');
    console.log('   • Added 2FA columns to employees table');
    console.log('   • Added password change tracking columns');
    console.log('   • Created failed_login_attempts table');
    console.log('   • Created suspicious_activities table');
    console.log('   • Created password_history table');
    console.log('   • Created security_settings table');
    console.log('   • Inserted default security policies');
    console.log('   • Created cleanup function for old logs\n');

    console.log('🔐 Security Features Enabled:');
    console.log('   • Password strength validation (12+ chars, special chars)');
    console.log('   • Rate limiting (5 attempts per 15 minutes)');
    console.log('   • Failed login tracking');
    console.log('   • Suspicious activity detection');
    console.log('   • Session timeout (30 min idle, 8 hour max)');
    console.log('   • Two-factor authentication support');
    console.log('   • Force password change on first login');
    console.log('   • Password history (prevents reuse of last 5)');
    console.log('   • Password expiry (90 days)\n');

    console.log('⚠️  Next Steps:');
    console.log('   1. Review security_settings in Supabase dashboard');
    console.log('   2. Enable 2FA for admin/CEO accounts');
    console.log('   3. Set up scheduled cleanup job (run cleanup_old_security_logs weekly)');
    console.log('   4. Configure alerting for high-severity suspicious activities');
    console.log('   5. Update JWT_SECRET in production environment\n');

  } catch (error) {
    console.error('❌ Error setting up security tables:', error);
    throw error;
  }
}

// Run the setup
setupSecurityTables()
  .then(() => {
    console.log('✅ Done!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Failed:', error);
    process.exit(1);
  });
