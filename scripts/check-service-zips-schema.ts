/**
 * Check Service Zips Table Schema
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://uugszilvvcrjtcwkpdqc.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV1Z3N6aWx2dmNyanRjd2twZHFjIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1OTk1MTA1NSwiZXhwIjoyMDc1NTI3MDU1fQ.ovQxV20otk4q-IeLnht2vI8kWIEDAG5icA7N-nPxrWI';

async function checkSchema() {
  console.log('🔍 Checking service_zips table schema...\n');

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });

  try {
    // Try to get a single row to see the structure
    const { data, error } = await supabase
      .from('service_zips')
      .select('*')
      .limit(1);

    if (error) {
      console.error('❌ Error:', error);
      return;
    }

    if (data && data.length > 0) {
      console.log('✅ Found table! Sample row:');
      console.log(JSON.stringify(data[0], null, 2));
      console.log('\n📋 Columns:', Object.keys(data[0]).join(', '));
    } else {
      console.log('⚠️ Table exists but is empty');
      // Try to describe the table structure
      const { data: count } = await supabase
        .from('service_zips')
        .select('*', { count: 'exact', head: true });
      console.log('Table exists (count query succeeded)');
    }
  } catch (error) {
    console.error('❌ Failed:', error);
  }
}

checkSchema();
