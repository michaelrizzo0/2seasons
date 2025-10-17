// Script to set passwords for all employees
import { getSupabaseAdmin } from '../src/lib/supabase-admin';
import bcrypt from 'bcryptjs';

async function setEmployeePasswords() {
  const supabase = getSupabaseAdmin();

  console.log('🔐 Setting passwords for employees...\n');

  const employeePasswords = [
    { email: 'admin@2seasons.com', password: 'Seasons!2025' },
    { email: 'manager@2seasons.com', password: 'manager123' },
    { email: 'tech1@2seasons.com', password: 'tech123' }
  ];

  for (const { email, password } of employeePasswords) {
    const passwordHash = await bcrypt.hash(password, 12);

    const { error } = await supabase
      .from('employees')
      .update({ password_hash: passwordHash })
      .eq('email', email);

    if (error) {
      console.log(`❌ ${email.padEnd(30)} - ERROR: ${error.message}`);
    } else {
      console.log(`✅ ${email.padEnd(30)} - Password: ${password}`);
    }
  }

  console.log('\n✨ Done! You can now login with these credentials:');
  console.log('\n📧 Admin Account:');
  console.log('   Email: admin@2seasons.com');
  console.log('   Password: Seasons!2025');
  console.log('\n📧 Manager Account:');
  console.log('   Email: manager@2seasons.com');
  console.log('   Password: manager123');
  console.log('\n📧 Technician Account:');
  console.log('   Email: tech1@2seasons.com');
  console.log('   Password: tech123');
}

setEmployeePasswords()
  .then(() => {
    console.log('\n✨ Complete!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  });
