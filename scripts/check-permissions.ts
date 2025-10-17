#!/usr/bin/env tsx
import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkPermissions() {
  console.log('\n🔍 Checking employee permissions...\n');

  const email = 'admin@2seasons.com';

  // Get the employee
  const { data: employee, error: empError } = await supabase
    .from('employees')
    .select('*')
    .eq('email', email)
    .single();

  if (empError || !employee) {
    console.error('❌ Employee not found:', empError);
    return;
  }

  const employeeId = (employee as any).id;
  console.log('✅ Employee ID:', employeeId);
  console.log('   Position:', (employee as any).position);

  // Check for permissions record
  const { data: permissions, error: permError } = await supabase
    .from('employee_permissions')
    .select('*')
    .eq('employee_id', employeeId);

  console.log('\n📋 Permissions query result:');
  console.log('   Error:', permError);
  console.log('   Records found:', permissions?.length || 0);

  if (permissions && permissions.length > 0) {
    console.log('   Permissions:', permissions[0]);
  } else {
    console.log('\n⚠️  No permissions record found! Creating one now...\n');

    const { data: newPerm, error: createError } = await supabase
      .from('employee_permissions')
      .insert({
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
        can_manage_users: true
      })
      .select()
      .single();

    if (createError) {
      console.error('❌ Error creating permissions:', createError);
    } else {
      console.log('✅ Permissions created successfully!');
      console.log('   Permissions:', newPerm);
    }
  }

  // Now test the full query with join
  console.log('\n🧪 Testing full authentication query...\n');

  const { data: fullEmployee, error: fullError } = await supabase
    .from('employees')
    .select(`
      *,
      permissions:employee_permissions(*)
    `)
    .eq('email', email.toLowerCase())
    .eq('active', true)
    .is('deleted_at', null)
    .single();

  if (fullError) {
    console.error('❌ Full query error:', fullError);
  } else {
    console.log('✅ Full query successful!');
    console.log('   Employee ID:', (fullEmployee as any).id);
    console.log('   Has password:', !!(fullEmployee as any).password_hash);
    console.log('   Permissions array length:', (fullEmployee as any).permissions?.length || 0);
    if ((fullEmployee as any).permissions?.length > 0) {
      console.log('   First permission record:', (fullEmployee as any).permissions[0]);
    }
  }
}

checkPermissions()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Error:', err);
    process.exit(1);
  });
