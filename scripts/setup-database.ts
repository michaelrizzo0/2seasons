#!/usr/bin/env tsx
import 'dotenv/config';

/**
 * Database Setup Script
 * Runs all migrations and optionally seeds data
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import bcrypt from 'bcryptjs';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function runMigrations() {
  console.log('🚀 Starting database migration...\n');

  const migrationsDir = join(process.cwd(), 'supabase', 'migrations');
  const migrationFiles = readdirSync(migrationsDir)
    .filter(file => file.endsWith('.sql'))
    .sort();

  console.log(`📁 Found ${migrationFiles.length} migration files\n`);

  for (const file of migrationFiles) {
    console.log(`⏳ Running migration: ${file}`);
    const filePath = join(migrationsDir, file);
    const sql = readFileSync(filePath, 'utf-8');

    try {
      const { error } = await supabase.rpc('exec_sql', { sql_string: sql });

      if (error) {
        // Try direct execution if RPC doesn't exist
        const statements = sql.split(';').filter(s => s.trim());

        for (const statement of statements) {
          if (statement.trim()) {
            const { error: execError } = await supabase.rpc('query', {
              query_text: statement
            });

            if (execError) {
              console.warn(`⚠️  Warning in ${file}: ${execError.message}`);
            }
          }
        }
      }

      console.log(`✅ Successfully ran: ${file}\n`);
    } catch (error: any) {
      console.error(`❌ Error running ${file}:`, error.message);
      console.log('⏭️  Continuing with next migration...\n');
    }
  }

  console.log('✨ Migration complete!\n');
}

async function createAdminUser() {
  console.log('👤 Creating admin user...');

  const adminEmail = 'admin@2seasons.com';
  const adminPassword = await bcrypt.hash('Seasons!2025', 12);

  const { data, error } = await supabase
    .from('employees')
    .upsert({
      first_name: 'Admin',
      last_name: 'User',
      email: adminEmail,
      phone: '+15551234567',
      position: 'admin',
      password_hash: adminPassword,
      hire_date: new Date().toISOString().split('T')[0],
      active: true
    }, { onConflict: 'email' })
    .select()
    .single();

  if (error) {
    console.error('❌ Error creating admin user:', error.message);
  } else {
    console.log('✅ Admin user created successfully');
    console.log(`   Email: ${adminEmail}`);
    console.log(`   Password: Seasons!2025`);
    console.log('   ⚠️  Please change this password after first login!\n');
  }
}

async function seedTestData() {
  console.log('🌱 Seeding test data...\n');

  // Create test customer
  const { data: customer, error: customerError } = await supabase
    .from('customers')
    .upsert({
      first_name: 'John',
      last_name: 'Smith',
      email: 'john.smith@example.com',
      phone: '+15551234567',
      opted_in_email: true,
      opted_in_sms: true,
    }, { onConflict: 'email' })
    .select()
    .single();

  if (customerError) {
    console.warn('⚠️  Customer already exists or error:', customerError.message);
  } else {
    console.log('✅ Test customer created');

    // Create test address
    await supabase.from('addresses').insert({
      customer_id: customer.id,
      line1: '123 Main Street',
      city: 'Lake Geneva',
      state: 'WI',
      zip: '53147',
      is_primary: true
    });

    console.log('✅ Test address created');
  }

  // Create test technician
  const { data: tech, error: techError } = await supabase
    .from('technicians')
    .upsert({
      first_name: 'Mike',
      last_name: 'Johnson',
      email: 'mike.johnson@2seasons.com',
      phone: '+15559876543',
      role: 'lead_technician',
      active: true,
      skills: ['heating', 'cooling', 'installation']
    }, { onConflict: 'email' })
    .select()
    .single();

  if (techError) {
    console.warn('⚠️  Technician already exists or error:', techError.message);
  } else {
    console.log('✅ Test technician created');
  }

  // Create approved ZIP codes
  const testZips = [
    { zip: '53147', city: 'Lake Geneva', state: 'WI' },
    { zip: '53115', city: 'Delavan', state: 'WI' },
    { zip: '53125', city: 'Fontana', state: 'WI' },
    { zip: '53120', city: 'East Troy', state: 'WI' },
    { zip: '53182', city: 'Walworth', state: 'WI' },
  ];

  for (const zip of testZips) {
    await supabase.from('approved_zips').upsert(zip, { onConflict: 'zip,state' });
  }

  console.log('✅ Test ZIP codes added\n');
}

async function main() {
  console.log('╔════════════════════════════════════════════╗');
  console.log('║   2 Seasons HVAC - Database Setup         ║');
  console.log('╚════════════════════════════════════════════╝\n');

  const args = process.argv.slice(2);
  const shouldSeed = args.includes('--seed');
  const shouldCreateAdmin = args.includes('--admin');

  try {
    // Run migrations
    await runMigrations();

    // Create admin user if requested
    if (shouldCreateAdmin) {
      await createAdminUser();
    }

    // Seed test data if requested
    if (shouldSeed) {
      await seedTestData();
    }

    console.log('╔════════════════════════════════════════════╗');
    console.log('║   ✨ Database setup complete!              ║');
    console.log('╚════════════════════════════════════════════╝\n');

    if (!shouldCreateAdmin) {
      console.log('💡 Tip: Run with --admin to create an admin user');
    }
    if (!shouldSeed) {
      console.log('💡 Tip: Run with --seed to add test data\n');
    }

    process.exit(0);
  } catch (error: any) {
    console.error('\n❌ Setup failed:', error.message);
    process.exit(1);
  }
}

main();
