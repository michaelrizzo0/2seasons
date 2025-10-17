#!/usr/bin/env tsx
import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { join } from 'path';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function seedData() {
  console.log('🌱 Seeding initial data...\n');

  // Read and execute the SQL file
  const sqlPath = join(process.cwd(), 'scripts', 'seed-initial-data.sql');
  const sql = readFileSync(sqlPath, 'utf-8');

  // Split into individual statements and execute
  const statements = sql
    .split(';')
    .map(s => s.trim())
    .filter(s => s && !s.startsWith('--'));

  for (const statement of statements) {
    if (statement.trim()) {
      try {
        // Execute raw SQL through PostgREST
        const { error } = await supabase.rpc('exec_sql' as any, {
          query: statement
        } as any);

        if (error) {
          console.warn(`⚠️  Statement warning: ${error.message}`);
        }
      } catch (err: any) {
        console.warn(`⚠️  ${err.message}`);
      }
    }
  }

  console.log('\n✅ Seeding complete!\n');
  console.log('╔════════════════════════════════════════════╗');
  console.log('║   Admin Login Credentials                  ║');
  console.log('╠════════════════════════════════════════════╣');
  console.log('║   Email: admin@2seasons.com                ║');
  console.log('║   Password: Seasons!2025                   ║');
  console.log('╠════════════════════════════════════════════╣');
  console.log('║   ⚠️  Change password after first login!   ║');
  console.log('╚════════════════════════════════════════════╝\n');
}

seedData()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  });
