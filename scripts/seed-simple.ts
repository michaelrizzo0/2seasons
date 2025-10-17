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

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function seedData() {
  console.log('\n🌱 Seeding initial data...\n');

  try {
    // 1. Create Admin User
    console.log('👤 Creating admin user...');
    const passwordHash = await bcrypt.hash('Seasons!2025', 12);

    const { error: adminError } = await supabase
      .from('employees')
      .insert([{
        first_name: 'Admin',
        last_name: 'User',
        email: 'admin@2seasons.com',
        phone: '+15551234567',
        position: 'admin',
        password_hash: passwordHash,
        hire_date: new Date().toISOString().split('T')[0],
        active: true
      }]);

    if (adminError) {
      if (adminError.message.includes('duplicate') || adminError.code === '23505') {
        console.log('   ℹ️  Admin user already exists');
      } else {
        console.error('   ❌ Error:', adminError.message);
      }
    } else {
      console.log('   ✅ Admin user created');
    }

    // 2. Create Test Customer
    console.log('\n👥 Creating test customer...');
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .insert([{
        first_name: 'John',
        last_name: 'Smith',
        email: 'john.smith@example.com',
        phone: '+15551234568',
        opted_in_email: true,
        opted_in_sms: true
      }])
      .select()
      .single();

    if (customerError) {
      if (customerError.message.includes('duplicate') || customerError.code === '23505') {
        console.log('   ℹ️  Test customer already exists');
      } else {
        console.error('   ❌ Error:', customerError.message);
      }
    } else {
      console.log('   ✅ Test customer created');

      // Create address for customer
      if (customer) {
        const { error: addressError } = await supabase
          .from('addresses')
          .insert([{
            customer_id: customer.id,
            line1: '123 Main Street',
            city: 'Lake Geneva',
            state: 'WI',
            zip: '53147',
            is_primary: true,
            lat: 42.5917,
            lng: -88.4334
          }]);

        if (addressError) {
          console.error('   ❌ Address error:', addressError.message);
        } else {
          console.log('   ✅ Test address created');
        }
      }
    }

    // 3. Create Test Technician
    console.log('\n🔧 Creating test technician...');
    const { error: techError } = await supabase
      .from('technicians')
      .insert([{
        first_name: 'Mike',
        last_name: 'Johnson',
        email: 'mike.johnson@2seasons.com',
        phone: '+15559876543',
        role: 'lead_technician',
        active: true,
        skills: ['heating', 'cooling', 'installation']
      }]);

    if (techError) {
      if (techError.message.includes('duplicate') || techError.code === '23505') {
        console.log('   ℹ️  Test technician already exists');
      } else {
        console.error('   ❌ Error:', techError.message);
      }
    } else {
      console.log('   ✅ Test technician created');
    }

    // 4. Create Approved ZIP Codes
    console.log('\n📍 Creating approved ZIP codes...');
    const zips = [
      { zip: '53147', city: 'Lake Geneva', state: 'WI', active: true },
      { zip: '53115', city: 'Delavan', state: 'WI', active: true },
      { zip: '53125', city: 'Fontana', state: 'WI', active: true },
      { zip: '53120', city: 'East Troy', state: 'WI', active: true },
      { zip: '53182', city: 'Walworth', state: 'WI', active: true },
      { zip: '53168', city: 'Twin Lakes', state: 'WI', active: true },
      { zip: '53184', city: 'Williams Bay', state: 'WI', active: true },
      { zip: '53121', city: 'Elkhorn', state: 'WI', active: true },
    ];

    for (const zip of zips) {
      const { error: zipError } = await supabase
        .from('approved_zips')
        .insert([zip]);

      if (zipError) {
        if (!zipError.message.includes('duplicate') && zipError.code !== '23505') {
          console.error(`   ❌ Error for ${zip.zip}:`, zipError.message);
        }
      }
    }
    console.log('   ✅ ZIP codes added');

    console.log('\n╔════════════════════════════════════════════╗');
    console.log('║   ✨ Seeding Complete!                     ║');
    console.log('╠════════════════════════════════════════════╣');
    console.log('║   Admin Login Credentials:                 ║');
    console.log('║   Email: admin@2seasons.com                ║');
    console.log('║   Password: Seasons!2025                   ║');
    console.log('╠════════════════════════════════════════════╣');
    console.log('║   ⚠️  Change password after first login!   ║');
    console.log('╚════════════════════════════════════════════╝\n');

  } catch (error: any) {
    console.error('\n❌ Seeding failed:', error.message);
    throw error;
  }
}

seedData()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
