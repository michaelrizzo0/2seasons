#!/usr/bin/env node
/**
 * Apply SMS Threading Migration
 * Applies the SMS threading migration to the production database using Supabase SDK
 */

import { readFileSync } from 'fs';
import { join } from 'path';
import { createClient } from '@supabase/supabase-js';

async function applyMigration() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Missing Supabase configuration');
    console.error('Please set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
  }

  console.log('Reading migration file...');
  const migrationPath = join(
    process.cwd(),
    'supabase/migrations/20251015000001_sms_threading.sql'
  );
  const migrationSQL = readFileSync(migrationPath, 'utf8');

  console.log('Connecting to Supabase...');
  const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });

  try {
    console.log('✅ Connected to Supabase');

    console.log('Applying migration...');
    // Execute the migration SQL
    const { error } = await supabase.rpc('exec_sql', { sql: migrationSQL });

    if (error) {
      // If exec_sql doesn't exist, split and execute statements individually
      console.log('Splitting migration into individual statements...');
      const statements = migrationSQL
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0 && !s.startsWith('--'));

      for (const statement of statements) {
        if (statement.trim()) {
          const { error: stmtError } = await supabase.rpc('exec_sql', { sql: statement });
          if (stmtError) {
            console.error(`Statement failed: ${statement.substring(0, 100)}...`);
            throw stmtError;
          }
        }
      }
    }

    console.log('✅ Migration applied successfully!');

    // Verify tables were created
    const { data: tables } = await supabase
      .from('information_schema.tables')
      .select('table_name')
      .in('table_name', ['sms_messages', 'sms_conversations'])
      .eq('table_schema', 'public');

    if (tables && tables.length > 0) {
      console.log('\n✅ Verified tables created:');
      tables.forEach((table: any) => {
        console.log(`  - ${table.table_name}`);
      });
    }

    console.log('\n✅ SMS Threading system is ready!');
    console.log('\nYou can now:');
    console.log('  1. View conversations at /employee/messages');
    console.log('  2. Send SMS messages to customers');
    console.log('  3. Receive and thread incoming SMS');
  } catch (error: any) {
    console.error('\n❌ Migration failed:', error.message);
    if (error.details) {
      console.error('Details:', error.details);
    }
    if (error.hint) {
      console.error('Hint:', error.hint);
    }
    console.error('\n💡 Note: You may need to apply this migration manually through Supabase dashboard');
    console.error('   Dashboard: https://app.supabase.com/project/uugszilvvcrjtcwkpdqc/editor');
  }
}

applyMigration();
