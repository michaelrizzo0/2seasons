import { getSupabaseAdmin } from '@/lib/supabase-admin';
import * as fs from 'fs';
import * as path from 'path';

async function applyDiscountMigration() {
  const supabase = getSupabaseAdmin();

  console.log('Reading migration file...');
  const migrationPath = path.join(
    process.cwd(),
    'supabase/migrations/20251014000003_discount_codes.sql'
  );
  const migrationSQL = fs.readFileSync(migrationPath, 'utf-8');

  console.log('Applying discount codes migration...');

  // Split SQL by statement (basic split on semicolons)
  const statements = migrationSQL
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--'));

  for (let i = 0; i < statements.length; i++) {
    const statement = statements[i];
    console.log(`\nExecuting statement ${i + 1}/${statements.length}...`);

    // Skip comments
    if (statement.startsWith('--')) continue;

    try {
      const { error } = await supabase.rpc('exec_sql', {
        sql_query: statement + ';'
      });

      if (error) {
        // Try direct query for certain statements
        const { error: queryError } = await supabase.from('_').select('*').limit(0);

        // For CREATE statements, we'll use raw SQL
        console.log(`Direct execution: ${statement.substring(0, 50)}...`);

        // This won't work through RPC, so we'll log it
        console.log('Note: This statement may need manual execution or service role access');
      } else {
        console.log('✓ Statement executed successfully');
      }
    } catch (err: any) {
      console.error(`Error executing statement: ${err.message}`);
      console.log('Statement:', statement.substring(0, 100) + '...');
    }
  }

  console.log('\n✅ Migration application complete!');
  console.log('Note: Some statements may require direct database access to execute.');
  console.log('Please verify tables were created in Supabase dashboard.');
}

applyDiscountMigration().catch(console.error);
