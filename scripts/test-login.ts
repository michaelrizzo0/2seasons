#!/usr/bin/env tsx
import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function testLogin() {
  console.log('\n🧪 Testing login process...\n');

  const email = 'admin@2seasons.com';
  const password = 'Seasons!2025';

  console.log('1️⃣ Fetching employee record...');

  // This mimics what the auth.ts file does
  const { data: employee, error } = await supabase
    .from('employees')
    .select(`
      *,
      permissions:employee_permissions(*)
    `)
    .eq('email', email.toLowerCase())
    .eq('active', true)
    .is('deleted_at', null)
    .single();

  if (error) {
    console.error('❌ Error fetching employee:', error);
    return;
  }

  if (!employee) {
    console.error('❌ No employee found');
    return;
  }

  console.log('✅ Employee found:', {
    id: (employee as any).id,
    email: (employee as any).email,
    position: (employee as any).position,
    active: (employee as any).active,
    has_password_hash: !!(employee as any).password_hash
  });

  if (!(employee as any).password_hash) {
    console.error('❌ No password hash found');
    return;
  }

  console.log('\n2️⃣ Testing password comparison...');
  console.log('Password to test:', password);
  console.log('Hash in database:', (employee as any).password_hash.substring(0, 30) + '...');

  const isValid = await bcrypt.compare(password, (employee as any).password_hash);

  if (isValid) {
    console.log('✅ Password is VALID!\n');
    console.log('✅ Login should work\n');
  } else {
    console.log('❌ Password is INVALID\n');
    console.log('This means the hash in the database doesn\'t match "Seasons!2025"\n');

    console.log('3️⃣ Generating new hash and updating...');
    const newHash = await bcrypt.hash('Seasons!2025', 12);
    console.log('New hash:', newHash.substring(0, 30) + '...');

    const { error: updateError } = await supabase
      .from('employees')
      .update({ password_hash: newHash })
      .eq('email', email);

    if (updateError) {
      console.error('❌ Failed to update:', updateError);
    } else {
      console.log('✅ Password updated successfully!');
      console.log('\nTry logging in again with:');
      console.log('Email: admin@2seasons.com');
      console.log('Password: Seasons!2025\n');
    }
  }
}

testLogin()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Error:', err);
    process.exit(1);
  });
