// Script to verify database structure and show table counts
import { getSupabaseAdmin } from '../src/lib/supabase-admin';

async function verifyDatabase() {
  const supabase = getSupabaseAdmin();

  console.log('🔍 Verifying database structure...\n');

  // List of critical tables to check
  const tables = [
    'employees',
    'employee_permissions',
    'employee_preferences',
    'technicians',
    'customers',
    'bookings',
    'work_history',
    'work_order_parts',
    'work_order_labor',
    'work_order_photos',
    'invoices',
    'payments',
    'customer_equipment',
    'equipment',
    'suppliers',
    'notifications',
    'time_entries',
    'pto_requests',
    'pto_balances',
    'payroll_data',
    'customer_portal_users',
    'customer_reviews',
    'marketing_campaigns',
    'marketing_leads',
    'inventory_items',
    'analytics_daily_summary'
  ];

  console.log('📊 Table Statistics:\n');

  let totalRecords = 0;
  let tablesFound = 0;
  let tablesMissing = 0;

  for (const table of tables) {
    try {
      const { count, error } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true });

      if (error) {
        console.log(`  ❌ ${table.padEnd(30)} - ERROR: ${error.message}`);
        tablesMissing++;
      } else {
        console.log(`  ✅ ${table.padEnd(30)} - ${count} records`);
        totalRecords += count || 0;
        tablesFound++;
      }
    } catch (err: any) {
      console.log(`  ❌ ${table.padEnd(30)} - ERROR: ${err.message}`);
      tablesMissing++;
    }
  }

  console.log('\n📈 Summary:');
  console.log(`  Total tables checked: ${tables.length}`);
  console.log(`  Tables found: ${tablesFound}`);
  console.log(`  Tables missing/errors: ${tablesMissing}`);
  console.log(`  Total records: ${totalRecords}`);

  // Check employees with passwords
  console.log('\n👥 Employee Accounts:');
  const { data: employees } = await supabase
    .from('employees')
    .select('email, first_name, last_name, position, active, password_hash')
    .order('email');

  if (employees) {
    employees.forEach((emp: any) => {
      const hasPassword = emp.password_hash ? '🔑' : '❌';
      const isActive = emp.active ? '✅' : '⏸️';
      console.log(`  ${hasPassword} ${isActive} ${emp.email.padEnd(30)} - ${emp.first_name} ${emp.last_name} (${emp.position})`);
    });
  }

  console.log('\n💡 Login Instructions:');
  console.log('  If you need to reset a password, you can use the forgot password flow');
  console.log('  or directly update the password_hash in the database.');
}

verifyDatabase()
  .then(() => {
    console.log('\n✨ Verification complete!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  });
