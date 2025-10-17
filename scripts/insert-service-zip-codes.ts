/**
 * Insert Service Area Zip Codes
 * Simple insertion of zip codes into the service_zips table
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://uugszilvvcrjtcwkpdqc.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV1Z3N6aWx2dmNyanRjd2twZHFjIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1OTk1MTA1NSwiZXhwIjoyMDc1NTI3MDU1fQ.ovQxV20otk4q-IeLnht2vI8kWIEDAG5icA7N-nPxrWI';

// All requested zip codes for service areas
const zipCodes = [
  // Walworth County, WI
  '53101', '53104', '53105', '53115', '53118', '53120', '53121', '53125', '53128', '53147',
  '53149', '53167', '53168', '53170', '53181', '53182', '53184', '53190', '53191', '53192',

  // Kenosha County, WI
  '53040', '53041', '53042', '53043', '53044', '53140', '53141', '53142', '53143', '53144',
  '53158', '53179', '53185', '53194', '53195',

  // Rock County, WI (Janesville/Beloit area)
  '53511', '53520', '53521', '53522', '53523', '53530', '53534', '53538', '53545', '53546',
  '53547', '53548', '53549', '53550', '53555', '53563',

  // McHenry County, IL
  '60001', '60012', '60013', '60014', '60033', '60034', '60050', '60051', '60071', '60081',
  '60097', '60098', '60102', '60142', '60152', '60156',

  // Lake County, IL
  '60002', '60010', '60015', '60020', '60030', '60031', '60035', '60040', '60044', '60045',
  '60046', '60047', '60048', '60060', '60061', '60064', '60073', '60083', '60084', '60085',
  '60087', '60088', '60089', '60096', '60099',
];

async function insertZipCodes() {
  console.log('🚀 Starting service area zip code insertion...\n');

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });

  try {
    // Get existing zip codes
    const { data: existing } = await supabase
      .from('service_zips')
      .select('postal_code');

    const existingZips = new Set(existing?.map(z => z.postal_code) || []);
    console.log(`📊 Found ${existingZips.size} existing zip codes in database`);

    // Filter to only new zip codes
    const newZips = zipCodes.filter(zip => !existingZips.has(zip));

    if (newZips.length === 0) {
      console.log('\n✅ All zip codes already exist in database!');
      console.log(`   Total zip codes in database: ${existingZips.size}`);
      return;
    }

    console.log(`\n📍 Inserting ${newZips.length} new service area zip codes...`);

    // Convert to array of objects for insertion
    const zipRecords = newZips.map(postal_code => ({ postal_code }));

    // Insert in batches of 50 for better performance
    const batchSize = 50;
    let inserted = 0;

    for (let i = 0; i < zipRecords.length; i += batchSize) {
      const batch = zipRecords.slice(i, i + batchSize);
      const { error } = await supabase
        .from('service_zips')
        .insert(batch);

      if (error) {
        console.error(`❌ Error inserting batch ${i / batchSize + 1}:`, error);
        throw error;
      }

      inserted += batch.length;
      console.log(`   Inserted ${inserted}/${newZips.length} zip codes...`);
    }

    console.log(`\n✅ Successfully inserted ${newZips.length} new zip codes!`);

    // Verify final count
    const { count: finalCount } = await supabase
      .from('service_zips')
      .select('*', { count: 'exact', head: true });

    console.log('\n📊 Final Statistics:');
    console.log(`   Total Zip Codes in Database: ${finalCount}`);
    console.log(`   Newly Added: ${newZips.length}`);
    console.log(`   Previously Existing: ${existingZips.size}`);

    console.log('\n🎯 Coverage Areas:');
    console.log('   ✅ Walworth County, WI (Lake Geneva, Delavan)');
    console.log('   ✅ Kenosha County, WI');
    console.log('   ✅ Rock County, WI (Janesville/Beloit)');
    console.log('   ✅ McHenry County, IL');
    console.log('   ✅ Lake County, IL');

    console.log('\n🎉 Service area zip codes complete!\n');

  } catch (error) {
    console.error('❌ Failed:', error);
    process.exit(1);
  }
}

insertZipCodes();
