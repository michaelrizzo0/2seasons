/**
 * Verify and Insert Service Areas and Supplier Data
 * This script directly inserts the data using Supabase client
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://uugszilvvcrjtcwkpdqc.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV1Z3N6aWx2dmNyanRjd2twZHFjIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1OTk1MTA1NSwiZXhwIjoyMDc1NTI3MDU1fQ.ovQxV20otk4q-IeLnht2vI8kWIEDAG5icA7N-nPxrWI';

const serviceAreas = [
  // Walworth County, WI
  { zip_code: '53101', city: 'Bassett', state: 'WI', county: 'Kenosha', is_active: true, notes: 'Near Lake Geneva area' },
  { zip_code: '53104', city: 'Bristol', state: 'WI', county: 'Kenosha', is_active: true, notes: 'Kenosha County service area' },
  { zip_code: '53105', city: 'Burlington', state: 'WI', county: 'Racine', is_active: true, notes: 'Near Walworth County' },
  { zip_code: '53115', city: 'Delavan', state: 'WI', county: 'Walworth', is_active: true, notes: 'Delavan - Primary service area' },
  { zip_code: '53118', city: 'Dousman', state: 'WI', county: 'Waukesha', is_active: true, notes: 'Extended service area' },
  { zip_code: '53120', city: 'East Troy', state: 'WI', county: 'Walworth', is_active: true, notes: 'Walworth County' },
  { zip_code: '53121', city: 'Elkhorn', state: 'WI', county: 'Walworth', is_active: true, notes: 'Walworth County seat' },
  { zip_code: '53125', city: 'Fontana', state: 'WI', county: 'Walworth', is_active: true, notes: 'Lake Geneva area' },
  { zip_code: '53128', city: 'Genoa City', state: 'WI', county: 'Walworth', is_active: true, notes: 'Walworth County' },
  { zip_code: '53147', city: 'Lake Geneva', state: 'WI', county: 'Walworth', is_active: true, notes: 'Lake Geneva - Primary service area' },
  { zip_code: '53149', city: 'Lyons', state: 'WI', county: 'Walworth', is_active: true, notes: 'Walworth County' },
  { zip_code: '53167', city: 'Mukwonago', state: 'WI', county: 'Waukesha', is_active: true, notes: 'Near Walworth County' },
  { zip_code: '53168', city: 'North Prairie', state: 'WI', county: 'Waukesha', is_active: true, notes: 'Extended service area' },
  { zip_code: '53170', city: 'Pell Lake', state: 'WI', county: 'Walworth', is_active: true, notes: 'Walworth County' },
  { zip_code: '53181', city: 'Sharon', state: 'WI', county: 'Walworth', is_active: true, notes: 'Walworth County' },
  { zip_code: '53182', city: 'Silver Lake', state: 'WI', county: 'Kenosha', is_active: true, notes: 'Near Walworth County' },
  { zip_code: '53184', city: 'Springfield', state: 'WI', county: 'Walworth', is_active: true, notes: 'Walworth County' },
  { zip_code: '53190', city: 'Whitewater', state: 'WI', county: 'Walworth', is_active: true, notes: 'Walworth County' },
  { zip_code: '53191', city: 'Williams Bay', state: 'WI', county: 'Walworth', is_active: true, notes: 'Lake Geneva area' },
  { zip_code: '53192', city: 'Zenda', state: 'WI', county: 'Walworth', is_active: true, notes: 'Walworth County' },

  // Kenosha County, WI
  { zip_code: '53040', city: 'Kenosha', state: 'WI', county: 'Kenosha', is_active: true, notes: 'Kenosha - Primary service area' },
  { zip_code: '53041', city: 'Kenosha', state: 'WI', county: 'Kenosha', is_active: true, notes: 'Kenosha' },
  { zip_code: '53042', city: 'Kenosha', state: 'WI', county: 'Kenosha', is_active: true, notes: 'Kenosha' },
  { zip_code: '53043', city: 'Kenosha', state: 'WI', county: 'Kenosha', is_active: true, notes: 'Kenosha' },
  { zip_code: '53044', city: 'Kenosha', state: 'WI', county: 'Kenosha', is_active: true, notes: 'Kenosha' },
  { zip_code: '53140', city: 'Kenosha', state: 'WI', county: 'Kenosha', is_active: true, notes: 'Kenosha' },
  { zip_code: '53141', city: 'Kenosha', state: 'WI', county: 'Kenosha', is_active: true, notes: 'Kenosha' },
  { zip_code: '53142', city: 'Kenosha', state: 'WI', county: 'Kenosha', is_active: true, notes: 'Kenosha' },
  { zip_code: '53143', city: 'Kenosha', state: 'WI', county: 'Kenosha', is_active: true, notes: 'Kenosha' },
  { zip_code: '53144', city: 'Kenosha', state: 'WI', county: 'Kenosha', is_active: true, notes: 'Kenosha' },
  { zip_code: '53158', city: 'Pleasant Prairie', state: 'WI', county: 'Kenosha', is_active: true, notes: 'Kenosha County' },
  { zip_code: '53179', city: 'Salem', state: 'WI', county: 'Kenosha', is_active: true, notes: 'Kenosha County' },
  { zip_code: '53185', city: 'Somers', state: 'WI', county: 'Kenosha', is_active: true, notes: 'Kenosha County' },
  { zip_code: '53194', city: 'Trevor', state: 'WI', county: 'Kenosha', is_active: true, notes: 'Kenosha County' },
  { zip_code: '53195', city: 'Twin Lakes', state: 'WI', county: 'Kenosha', is_active: true, notes: 'Kenosha County' },

  // Rock County, WI (Janesville/Beloit area)
  { zip_code: '53511', city: 'Afton', state: 'WI', county: 'Rock', is_active: true, notes: 'Rock County' },
  { zip_code: '53520', city: 'Beloit', state: 'WI', county: 'Rock', is_active: true, notes: 'Beloit - Primary service area' },
  { zip_code: '53521', city: 'Beloit', state: 'WI', county: 'Rock', is_active: true, notes: 'Beloit' },
  { zip_code: '53522', city: 'Beloit', state: 'WI', county: 'Rock', is_active: true, notes: 'Beloit' },
  { zip_code: '53523', city: 'Brodhead', state: 'WI', county: 'Green', is_active: true, notes: 'Near Rock County' },
  { zip_code: '53530', city: 'Clinton', state: 'WI', county: 'Rock', is_active: true, notes: 'Rock County' },
  { zip_code: '53534', city: 'Edgerton', state: 'WI', county: 'Rock', is_active: true, notes: 'Rock County' },
  { zip_code: '53538', city: 'Evansville', state: 'WI', county: 'Rock', is_active: true, notes: 'Rock County' },
  { zip_code: '53545', city: 'Janesville', state: 'WI', county: 'Rock', is_active: true, notes: 'Janesville - Primary service area' },
  { zip_code: '53546', city: 'Janesville', state: 'WI', county: 'Rock', is_active: true, notes: 'Janesville' },
  { zip_code: '53547', city: 'Janesville', state: 'WI', county: 'Rock', is_active: true, notes: 'Janesville' },
  { zip_code: '53548', city: 'Janesville', state: 'WI', county: 'Rock', is_active: true, notes: 'Janesville' },
  { zip_code: '53549', city: 'Jefferson', state: 'WI', county: 'Jefferson', is_active: true, notes: 'Near Rock County' },
  { zip_code: '53550', city: 'Footville', state: 'WI', county: 'Rock', is_active: true, notes: 'Rock County' },
  { zip_code: '53555', city: 'Milton', state: 'WI', county: 'Rock', is_active: true, notes: 'Rock County' },
  { zip_code: '53563', city: 'Orfordville', state: 'WI', county: 'Rock', is_active: true, notes: 'Rock County' },

  // McHenry County, IL
  { zip_code: '60001', city: 'Alden', state: 'IL', county: 'McHenry', is_active: true, notes: 'McHenry County' },
  { zip_code: '60012', city: 'Crystal Lake', state: 'IL', county: 'McHenry', is_active: true, notes: 'McHenry County - Primary' },
  { zip_code: '60013', city: 'Cary', state: 'IL', county: 'McHenry', is_active: true, notes: 'McHenry County' },
  { zip_code: '60014', city: 'Crystal Lake', state: 'IL', county: 'McHenry', is_active: true, notes: 'Crystal Lake' },
  { zip_code: '60033', city: 'Harvard', state: 'IL', county: 'McHenry', is_active: true, notes: 'McHenry County' },
  { zip_code: '60034', city: 'Hebron', state: 'IL', county: 'McHenry', is_active: true, notes: 'McHenry County' },
  { zip_code: '60050', city: 'McHenry', state: 'IL', county: 'McHenry', is_active: true, notes: 'McHenry - Primary service area' },
  { zip_code: '60051', city: 'Johnsburg', state: 'IL', county: 'McHenry', is_active: true, notes: 'McHenry County - Connor Company location' },
  { zip_code: '60071', city: 'Richmond', state: 'IL', county: 'McHenry', is_active: true, notes: 'McHenry County' },
  { zip_code: '60081', city: 'Spring Grove', state: 'IL', county: 'McHenry', is_active: true, notes: 'McHenry County' },
  { zip_code: '60097', city: 'Wonder Lake', state: 'IL', county: 'McHenry', is_active: true, notes: 'McHenry County' },
  { zip_code: '60098', city: 'Woodstock', state: 'IL', county: 'McHenry', is_active: true, notes: 'McHenry County seat' },
  { zip_code: '60102', city: 'Algonquin', state: 'IL', county: 'McHenry', is_active: true, notes: 'McHenry County border' },
  { zip_code: '60142', city: 'Huntley', state: 'IL', county: 'McHenry', is_active: true, notes: 'McHenry County' },
  { zip_code: '60152', city: 'Marengo', state: 'IL', county: 'McHenry', is_active: true, notes: 'McHenry County' },
  { zip_code: '60156', city: 'Lake in the Hills', state: 'IL', county: 'McHenry', is_active: true, notes: 'McHenry County' },

  // Lake County, IL
  { zip_code: '60002', city: 'Antioch', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County' },
  { zip_code: '60010', city: 'Barrington', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County border' },
  { zip_code: '60015', city: 'Deerfield', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County' },
  { zip_code: '60020', city: 'Fox Lake', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County' },
  { zip_code: '60030', city: 'Grayslake', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County' },
  { zip_code: '60031', city: 'Gurnee', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County' },
  { zip_code: '60035', city: 'Highland Park', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County' },
  { zip_code: '60040', city: 'Highwood', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County' },
  { zip_code: '60044', city: 'Lake Bluff', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County' },
  { zip_code: '60045', city: 'Lake Forest', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County' },
  { zip_code: '60046', city: 'Lake Villa', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County' },
  { zip_code: '60047', city: 'Lake Zurich', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County' },
  { zip_code: '60048', city: 'Libertyville', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County' },
  { zip_code: '60060', city: 'Mundelein', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County' },
  { zip_code: '60061', city: 'Vernon Hills', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County' },
  { zip_code: '60064', city: 'North Chicago', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County' },
  { zip_code: '60073', city: 'Round Lake', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County' },
  { zip_code: '60083', city: 'Wadsworth', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County' },
  { zip_code: '60084', city: 'Wauconda', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County' },
  { zip_code: '60085', city: 'Waukegan', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County seat' },
  { zip_code: '60087', city: 'Waukegan', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County' },
  { zip_code: '60088', city: 'Great Lakes', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County' },
  { zip_code: '60089', city: 'Buffalo Grove', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County' },
  { zip_code: '60096', city: 'Winthrop Harbor', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County' },
  { zip_code: '60099', city: 'Zion', state: 'IL', county: 'Lake', is_active: true, notes: 'Lake County' },
];

const connorCompany = {
  name: 'Connor Company',
  contact_name: null,
  email: null,
  phone: '+1 (815) 385-4404',
  address_line1: '3918 N Richmond Rd',
  address_line2: 'Ste B',
  city: 'Johnsburg',
  state: 'IL',
  zip_code: '60051',
  country: 'United States',
  website: 'https://www.connorco.com',
  business_hours: 'M-F 7:00 AM - 4:30 PM, Saturday and Sunday closed',
  supplier_type: 'HVAC',
  is_active: true,
  payment_terms: 'Net 30',
  notes: 'Primary HVAC parts and equipment supplier in McHenry County'
};

async function insertData() {
  console.log('🚀 Starting data insertion...\n');

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });

  try {
    // Insert service areas
    console.log(`📍 Inserting ${serviceAreas.length} service area zip codes...`);
    const { data: serviceData, error: serviceError } = await supabase
      .from('service_zips')
      .upsert(serviceAreas, { onConflict: 'zip_code' });

    if (serviceError) {
      console.error('❌ Error inserting service areas:', serviceError);
      throw serviceError;
    }
    console.log(`✅ Successfully inserted ${serviceAreas.length} zip codes\n`);

    // Insert Connor Company
    console.log('🏢 Inserting Connor Company supplier...');
    const { data: supplierData, error: supplierError } = await supabase
      .from('suppliers')
      .upsert([connorCompany], { onConflict: 'name' });

    if (supplierError) {
      console.error('❌ Error inserting supplier:', supplierError);
      throw supplierError;
    }
    console.log('✅ Successfully inserted Connor Company\n');

    // Verify insertions
    const { count: zipCount } = await supabase
      .from('service_zips')
      .select('*', { count: 'exact', head: true });

    const { data: supplier } = await supabase
      .from('suppliers')
      .select('*')
      .eq('name', 'Connor Company')
      .single();

    console.log('📊 Verification:');
    console.log(`   Total Service Area Zip Codes: ${zipCount}`);
    console.log(`   Connor Company Supplier: ${supplier ? '✅ Found' : '❌ Not found'}`);
    if (supplier) {
      console.log(`      Address: ${supplier.address_line1}, ${supplier.city}, ${supplier.state} ${supplier.zip_code}`);
      console.log(`      Phone: ${supplier.phone}`);
      console.log(`      Website: ${supplier.website}`);
    }

    console.log('\n🎉 Data insertion complete!\n');
  } catch (error) {
    console.error('❌ Failed:', error);
    process.exit(1);
  }
}

insertData();
