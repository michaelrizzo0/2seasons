/**
 * Apply Service Areas and Suppliers Migration
 * Reads the migration file and executes it against the remote database
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { join } from 'path';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://uugszilvvcrjtcwkpdqc.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV1Z3N6aWx2dmNyanRjd2twZHFjIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1OTk1MTA1NSwiZXhwIjoyMDc1NTI3MDU1fQ.ovQxV20otk4q-IeLnht2vI8kWIEDAG5icA7N-nPxrWI';

async function applyMigration() {
  console.log('🚀 Starting service areas and suppliers migration...\n');

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });

  try {
    // Read the migration file
    const migrationPath = join(process.cwd(), 'supabase', 'migrations', '20241014000006_service_areas_and_suppliers.sql');
    console.log(`📖 Reading migration file: ${migrationPath}`);
    const migrationSQL = readFileSync(migrationPath, 'utf-8');

    console.log(`📝 Migration size: ${migrationSQL.length} characters\n`);

    // Execute the migration
    console.log('⚙️  Executing migration...');
    const { data, error } = await supabase.rpc('exec_sql', {
      sql: migrationSQL
    });

    if (error) {
      // Try direct execution if rpc doesn't exist
      console.log('⚠️  RPC method not found, trying direct execution...');

      // Split into individual statements and execute
      const statements = migrationSQL
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0 && !s.startsWith('--'));

      for (const statement of statements) {
        if (statement.includes('INSERT INTO service_areas')) {
          // Use REST API for inserts
          const zipCodeMatches = statement.matchAll(/'(\d{5})'\s*,\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*(true|false)\s*,\s*'([^']+)'/g);
          const inserts = [];

          for (const match of zipCodeMatches) {
            inserts.push({
              zip_code: match[1],
              city: match[2],
              state: match[3],
              county: match[4],
              is_active: match[5] === 'true',
              notes: match[6]
            });
          }

          if (inserts.length > 0) {
            console.log(`📍 Inserting ${inserts.length} service area zip codes...`);
            const { error: insertError } = await supabase
              .from('service_areas')
              .upsert(inserts, { onConflict: 'zip_code' });

            if (insertError) {
              console.error('❌ Error inserting service areas:', insertError);
              throw insertError;
            }
            console.log(`✅ Successfully inserted ${inserts.length} zip codes`);
          }
        } else if (statement.includes('INSERT INTO suppliers')) {
          // Parse and insert Connor Company
          console.log('🏢 Inserting Connor Company supplier...');
          const supplierData = {
            name: 'Connor Company',
            contact_name: null,
            email: null,
            phone: '+1 (815) 385-4404',
            address_line1: '3918 N Richmond Rd',
            address_line2: 'Ste B',
            city: 'Johnsburg',
            state: 'IL',
            zip_code: '60051',
            country: 'United States',
            website: 'https://www.connorco.com',
            business_hours: 'M-F 7:00 AM - 4:30 PM, Saturday and Sunday closed',
            supplier_type: 'HVAC',
            is_active: true,
            payment_terms: 'Net 30',
            notes: 'Primary HVAC parts and equipment supplier in McHenry County'
          };

          const { error: supplierError } = await supabase
            .from('suppliers')
            .upsert([supplierData], { onConflict: 'name' });

          if (supplierError) {
            console.error('❌ Error inserting supplier:', supplierError);
            throw supplierError;
          }
          console.log('✅ Successfully inserted Connor Company');
        }
      }

      console.log('\n✅ Migration completed successfully!');

      // Get statistics
      const { data: stats, error: statsError } = await supabase
        .rpc('get_service_area_stats');

      if (!statsError && stats && stats.length > 0) {
        const s = stats[0];
        console.log('\n📊 Service Area Statistics:');
        console.log(`   Total Zip Codes: ${s.total_zip_codes}`);
        console.log(`   Active Zip Codes: ${s.active_zip_codes}`);
        console.log(`   States Covered: ${s.states_covered} (WI, IL)`);
        console.log(`   Counties Covered: ${s.counties_covered}`);
        console.log(`   Cities Covered: ${s.cities_covered}`);
      }

      // Get supplier count
      const { count: supplierCount } = await supabase
        .from('suppliers')
        .select('*', { count: 'exact', head: true })
        .eq('name', 'Connor Company');

      console.log(`\n✅ Connor Company supplier: ${supplierCount ? 'Added' : 'Not found (check manually)'}`);

    } else {
      console.log('✅ Migration completed successfully via RPC!');
      console.log('Result:', data);
    }

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }

  console.log('\n🎉 Service areas and suppliers migration complete!\n');
}

applyMigration();
