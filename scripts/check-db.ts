import { config } from 'dotenv';
import { getSupabaseAdmin } from '../src/lib/supabase-admin';

// Load environment variables
config();

async function checkDatabase() {
  const supabase = getSupabaseAdmin();

  console.log('Checking database tables...\n');

  const tables = [
    'customers',
    'addresses',
    'technicians',
    'bookings',
    'employees',
    'employee_permissions',
    'customer_equipment',
    'equipment',
    'work_history',
    'invoices',
    'invoice_items',
    'payments',
    'suppliers',
    'notifications',
    'audit_log'
  ];

  for (const table of tables) {
    try {
      const { data, error } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true });

      if (error) {
        console.log(`❌ ${table}: ${error.message}`);
      } else {
        console.log(`✅ ${table}: exists`);
      }
    } catch (err: unknown) {
      console.log(`❌ ${table}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  // Check for default admin employee
  console.log('\n\nChecking for default admin employee...');
  const { data: admin, error: adminError } = await supabase
    .from('employees')
    .select('*')
    .eq('email', 'admin@2seasonshvac.com')
    .single();

  if (adminError) {
    console.log('❌ No default admin found');
    console.log('Need to create admin employee');
  } else {
    console.log('✅ Default admin exists:', admin);
  }
}

checkDatabase().then(() => {
  console.log('\nDatabase check complete');
  process.exit(0);
}).catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
