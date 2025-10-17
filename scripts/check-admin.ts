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

async function checkAdmin() {
  console.log('\n🔍 Checking admin user status...\n');

  // Check if admin exists
  const { data: employees, error } = await supabase
    .from('employees')
    .select('*')
    .eq('email', 'admin@2seasons.com');

  if (error) {
    console.error('❌ Error querying employees:', error.message);
    return;
  }

  if (!employees || employees.length === 0) {
    console.log('❌ No admin user found with email admin@2seasons.com\n');
    console.log('Creating admin user now...\n');

    const passwordHash = await bcrypt.hash('Seasons!2025', 12);

    const { data: newAdmin, error: createError } = await supabase
      .from('employees')
      .insert({
        first_name: 'Admin',
        last_name: 'User',
        email: 'admin@2seasons.com',
        phone: '+15551234567',
        position: 'admin',
        password_hash: passwordHash,
        active: true
      })
      .select()
      .single();

    if (createError) {
      console.error('❌ Error creating admin:', createError.message);
    } else {
      console.log('✅ Admin user created successfully!');
      console.log('\nCredentials:');
      console.log('Email: admin@2seasons.com');
      console.log('Password: Seasons!2025\n');
    }
    return;
  }

  const admin = employees[0] as any;

  console.log('✅ Admin user found!\n');
  console.log('Details:');
  console.log('  ID:', admin.id);
  console.log('  Name:', admin.first_name, admin.last_name);
  console.log('  Email:', admin.email);
  console.log('  Position:', admin.position);
  console.log('  Active:', admin.active);
  console.log('  Has password:', admin.password_hash ? 'Yes' : 'No');

  if (admin.password_hash) {
    console.log('\n🔐 Testing password...');
    const testPassword = 'Seasons!2025';
    const isValid = await bcrypt.compare(testPassword, admin.password_hash);

    if (isValid) {
      console.log('✅ Password "Seasons!2025" is correct!\n');
    } else {
      console.log('❌ Password "Seasons!2025" does NOT match!\n');
      console.log('Resetting password to Seasons!2025...\n');

      const newHash = await bcrypt.hash('Seasons!2025', 12);
      const { error: updateError } = await supabase
        .from('employees')
        .update({ password_hash: newHash })
        .eq('id', admin.id);

      if (updateError) {
        console.error('❌ Error updating password:', updateError.message);
      } else {
        console.log('✅ Password reset successfully!\n');
        console.log('You can now login with:');
        console.log('Email: admin@2seasons.com');
        console.log('Password: Seasons!2025\n');
      }
    }
  } else {
    console.log('\n⚠️  No password set! Setting password to Seasons!2025...\n');

    const newHash = await bcrypt.hash('Seasons!2025', 12);
    const { error: updateError } = await supabase
      .from('employees')
      .update({ password_hash: newHash })
      .eq('id', admin.id);

    if (updateError) {
      console.error('❌ Error setting password:', updateError.message);
    } else {
      console.log('✅ Password set successfully!\n');
      console.log('You can now login with:');
      console.log('Email: admin@2seasons.com');
      console.log('Password: Seasons!2025\n');
    }
  }
}

checkAdmin()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Error:', err);
    process.exit(1);
  });
