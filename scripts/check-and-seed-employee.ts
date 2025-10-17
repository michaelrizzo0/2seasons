// Script to check for employees and create a test admin account if needed
import { getSupabaseAdmin } from '../src/lib/supabase-admin';
import bcrypt from 'bcryptjs';

async function checkAndSeedEmployee() {
  const supabase = getSupabaseAdmin();

  console.log('🔍 Checking for existing employees...');

  // Check if any employees exist
  const { data: employees, error: checkError } = await supabase
    .from('employees')
    .select('id, email, first_name, last_name, position')
    .limit(10);

  if (checkError) {
    console.error('❌ Error checking employees:', checkError);
    return;
  }

  console.log(`📊 Found ${employees?.length || 0} employees in database`);

  if (employees && employees.length > 0) {
    console.log('\n👥 Existing employees:');
    employees.forEach((emp: any) => {
      console.log(`  - ${emp.first_name} ${emp.last_name} (${emp.email}) - ${emp.position}`);
    });
  }

  // Check if admin exists
  const { data: adminExists } = await supabase
    .from('employees')
    .select('id')
    .eq('email', 'admin@2seasons.com')
    .single();

  if (adminExists) {
    console.log('\n✅ Admin account already exists (admin@2seasons.com)');
    return;
  }

  console.log('\n🔨 Creating test admin account...');

  // Create admin employee
  const passwordHash = await bcrypt.hash('Seasons!2025', 12);

  const { data: newEmployee, error: employeeError } = await supabase
    .from('employees')
    .insert({
      email: 'admin@2seasons.com',
      first_name: 'Admin',
      last_name: 'User',
      phone: '555-0100',
      position: 'manager',
      active: true,
      password_hash: passwordHash
    })
    .select()
    .single();

  if (employeeError || !newEmployee) {
    console.error('❌ Error creating employee:', employeeError);
    return;
  }

  console.log('✅ Created employee:', (newEmployee as any).id);

  // Create admin permissions
  const { error: permError } = await supabase
    .from('employee_permissions')
    .insert({
      employee_id: (newEmployee as any).id,
      calendar_access: 'admin',
      client_database_access: 'admin',
      equipment_database_access: 'admin',
      supplier_database_access: 'admin',
      employee_management_access: 'admin',
      financial_dashboard_access: 'admin',
      unpaid_balance_access: 'admin',
      service_areas_access: 'admin',
      audit_log_access: 'admin'
    });

  if (permError) {
    console.error('❌ Error creating permissions:', permError);
    return;
  }

  console.log('✅ Created admin permissions');

  console.log('\n🎉 Test admin account created successfully!');
  console.log('📧 Email: admin@2seasons.com');
  console.log('🔑 Password: Seasons!2025');
}

checkAndSeedEmployee()
  .then(() => {
    console.log('\n✨ Done!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  });
