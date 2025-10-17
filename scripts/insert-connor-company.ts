/**
 * Insert Connor Company Supplier
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://uugszilvvcrjtcwkpdqc.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV1Z3N6aWx2dmNyanRjd2twZHFjIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1OTk1MTA1NSwiZXhwIjoyMDc1NTI3MDU1fQ.ovQxV20otk4q-IeLnht2vI8kWIEDAG5icA7N-nPxrWI';

const connorCompany = {
  name: 'Connor Company',
  phone: '+1 (815) 385-4404',
  address: '3918 N Richmond Rd Ste B, Johnsburg, IL 60051',
  website: 'https://www.connorco.com',
  notes: 'Primary HVAC parts and equipment supplier in McHenry County. Business hours: M-F 7:00 AM - 4:30 PM, Saturday and Sunday closed. Payment terms: Net 30'
};

async function insertConnorCompany() {
  console.log('🚀 Starting Connor Company insertion...\n');

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });

  try {
    // Check if Connor Company already exists
    const { data: existing } = await supabase
      .from('suppliers')
      .select('*')
      .eq('name', 'Connor Company')
      .single();

    if (existing) {
      console.log('⚠️  Connor Company already exists in database');
      console.log('\n📊 Existing Record:');
      console.log(`   Name: ${existing.name}`);
      console.log(`   Address: ${existing.address}`);
      console.log(`   Phone: ${existing.phone}`);
      console.log(`   Website: ${existing.website}`);

      // Update it to make sure all fields are correct
      console.log('\n🔄 Updating Connor Company with latest information...');
      const { error: updateError } = await supabase
        .from('suppliers')
        .update(connorCompany)
        .eq('name', 'Connor Company');

      if (updateError) {
        console.error('❌ Error updating Connor Company:', updateError);
        throw updateError;
      }

      console.log('✅ Successfully updated Connor Company!');
      return;
    }

    // Insert new record
    console.log('🏢 Inserting Connor Company supplier...');
    const { data, error } = await supabase
      .from('suppliers')
      .insert([connorCompany])
      .select();

    if (error) {
      console.error('❌ Error inserting Connor Company:', error);
      throw error;
    }

    console.log('✅ Successfully inserted Connor Company!\n');
    console.log('📊 Supplier Details:');
    console.log(`   Name: ${connorCompany.name}`);
    console.log(`   Address: ${connorCompany.address}`);
    console.log(`   Phone: ${connorCompany.phone}`);
    console.log(`   Website: ${connorCompany.website}`);
    console.log(`   Notes: ${connorCompany.notes}`);

    // Verify
    const { count: supplierCount } = await supabase
      .from('suppliers')
      .select('*', { count: 'exact', head: true });

    console.log(`\n📊 Total Suppliers in Database: ${supplierCount}`);
    console.log('\n🎉 Connor Company supplier complete!\n');

  } catch (error) {
    console.error('❌ Failed:', error);
    process.exit(1);
  }
}

insertConnorCompany();
