import bcrypt from 'bcryptjs';
import { getSupabaseAdmin } from '../src/lib/supabase-admin';

async function resetAdminAccount() {
  const supabase = getSupabaseAdmin();
  const email = 'admin@2seasons.com';
  const normalizedEmail = email.toLowerCase();
  const password = 'Seasons!2025';

  console.log('🔄 Resetting admin account...');

  // Fetch existing employee
  const { data: existingEmployee, error: employeeLookupError } = await supabase
    .from('employees')
    .select('id')
    .ilike('email', normalizedEmail)
    .maybeSingle();

  if (employeeLookupError) {
    throw new Error(`Failed to lookup employee: ${employeeLookupError.message}`);
  }

  if (existingEmployee?.id) {
    console.log('🧹 Removing existing admin employee...');

    const employeeId = existingEmployee.id as string;

    await supabase.from('employee_permissions').delete().eq('employee_id', employeeId);
    await supabase.from('employee_password_resets').delete().eq('employee_id', employeeId);
    await supabase.from('employees').delete().eq('id', employeeId);
  }

  // Fetch existing customer
  const { data: existingCustomer, error: customerLookupError } = await supabase
    .from('customers')
    .select('id')
    .ilike('email', normalizedEmail)
    .is('deleted_at', null)
    .maybeSingle();

  if (customerLookupError) {
    throw new Error(`Failed to lookup customer: ${customerLookupError.message}`);
  }

  if (existingCustomer?.id) {
    console.log('🧹 Removing existing customer portal account...');
    await supabase.from('customers').delete().eq('id', existingCustomer.id as string);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  console.log('👤 Creating admin employee account...');
  const { data: newEmployee, error: employeeInsertError } = await supabase
    .from('employees')
    .insert({
      email: normalizedEmail,
      first_name: 'Admin',
      last_name: 'User',
      phone: '+15550100000',
      position: 'admin',
      password_hash: passwordHash,
      hire_date: new Date().toISOString(),
      employment_type: 'full_time',
      hourly_rate: 50,
      active: true,
      theme: 'system',
    })
    .select('id')
    .single();

  if (employeeInsertError || !newEmployee) {
    throw new Error(`Failed to create admin employee: ${employeeInsertError?.message ?? 'Unknown error'}`);
  }

  const employeeId = (newEmployee as any).id as string;

  console.log('🔐 Granting admin permissions...');
  const { error: permissionError } = await supabase.from('employee_permissions').insert({
    employee_id: employeeId,
    calendar_access: 'admin',
    client_database_access: 'admin',
    equipment_database_access: 'admin',
    supplier_database_access: 'admin',
    employee_management_access: 'admin',
    financial_dashboard_access: 'admin',
    unpaid_balance_access: 'admin',
    service_areas_access: 'admin',
    audit_log_access: 'admin',
    can_approve_time_off: true,
    can_edit_rates: true,
    can_delete_records: true,
    can_export_data: true,
    can_manage_users: true,
  });

  if (permissionError) {
    throw new Error(`Failed to assign admin permissions: ${permissionError.message}`);
  }

  console.log('👥 Creating customer portal account...');
  const { error: customerInsertError } = await supabase.from('customers').insert({
    first_name: 'Admin',
    last_name: 'User',
    email: normalizedEmail,
    password_hash: passwordHash,
    verified_email: true,
    email_verified_at: new Date().toISOString(),
    is_portal_active: true,
    customer_since: new Date().toISOString(),
  });

  if (customerInsertError) {
    throw new Error(`Failed to create customer portal account: ${customerInsertError.message}`);
  }

  console.log('\n✅ Admin credential reset complete!');
  console.log('   Email: admin@2seasons.com');
  console.log('   Password:', password);
}

resetAdminAccount()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('\n❌ Failed to reset admin account:', error.message || error);
    process.exit(1);
  });
