#!/usr/bin/env tsx

/**
 * Equipment Database Seeder
 * Populates the equipment database with real HVAC products
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const equipmentData = [
  // FURNACES
  {
    category: 'furnace',
    brand: 'Carrier',
    model_number: 'Infinity 98',
    description: 'Variable-speed gas furnace with modulating heat output',
    specifications: {
      afue: '98.5%',
      btuh: '40,000-120,000',
      type: 'Gas',
      stages: 'Modulating',
      blower: 'Variable Speed',
      warranty: '10 years parts, Lifetime heat exchanger'
    },
    cost: 3200,
    retail_price: 5500,
    notes: 'Premium efficiency with completely insulated cabinet for quiet operation'
  },
  {
    category: 'furnace',
    brand: 'Lennox',
    model_number: 'SLP99V',
    description: 'Dave Lennox Signature Collection - Highest efficiency furnace',
    specifications: {
      afue: '99%',
      btuh: '38,600-116,800',
      type: 'Gas',
      stages: 'Variable',
      blower: 'Variable Speed ECM',
      warranty: '10 years parts'
    },
    cost: 3500,
    retail_price: 6200,
    notes: 'Highest AFUE rating available in residential furnaces'
  },
  {
    category: 'furnace',
    brand: 'Trane',
    model_number: 'XC95m',
    description: 'Modulating gas furnace with smart control',
    specifications: {
      afue: '97%',
      btuh: '38,000-114,000',
      type: 'Gas',
      stages: 'Modulating',
      blower: 'Variable Speed',
      warranty: '10 years parts'
    },
    cost: 2900,
    retail_price: 5200,
    notes: 'Excellent predicted reliability rating from Consumer Reports'
  },
  {
    category: 'furnace',
    brand: 'Bryant',
    model_number: 'Evolution 987M',
    description: 'Premium modulating gas furnace',
    specifications: {
      afue: '98.3%',
      btuh: '40,000-120,000',
      type: 'Gas',
      stages: 'Modulating',
      blower: 'Variable Speed',
      warranty: '10 years parts'
    },
    cost: 2950,
    retail_price: 5300,
    notes: 'Exceptional energy efficiency with smart home integration'
  },
  {
    category: 'furnace',
    brand: 'Rheem',
    model_number: 'R98V',
    description: 'High-efficiency variable-speed gas furnace',
    specifications: {
      afue: '98%',
      btuh: '42,000-126,000',
      type: 'Gas',
      stages: 'Variable',
      blower: 'Variable Speed ECM',
      warranty: '10 years parts'
    },
    cost: 2700,
    retail_price: 4900,
    notes: 'Superior comfort with EcoNet smart technology'
  },
  {
    category: 'furnace',
    brand: 'Goodman',
    model_number: 'GMVC96',
    description: 'Two-stage gas furnace - value option',
    specifications: {
      afue: '96%',
      btuh: '40,000-120,000',
      type: 'Gas',
      stages: '2-Stage',
      blower: 'Variable Speed',
      warranty: '10 years parts'
    },
    cost: 1800,
    retail_price: 3400,
    notes: 'Reliable performance at an affordable price point'
  },
  {
    category: 'furnace',
    brand: 'Amana',
    model_number: 'AMVC97',
    description: 'High-efficiency modulating gas furnace',
    specifications: {
      afue: '97%',
      btuh: '40,000-120,000',
      type: 'Gas',
      stages: 'Modulating',
      blower: 'Variable Speed',
      warranty: 'Lifetime heat exchanger'
    },
    cost: 2400,
    retail_price: 4500,
    notes: 'Lifetime limited warranty on heat exchanger'
  },

  // AIR CONDITIONERS
  {
    category: 'ac',
    brand: 'Lennox',
    model_number: 'XC25',
    description: 'Most efficient split system central AC',
    specifications: {
      seer: '26',
      seer2: '25.8',
      tonnage: '2-5 tons',
      stages: 'Variable',
      compressor: 'Variable Speed',
      warranty: '10 years parts'
    },
    cost: 4200,
    retail_price: 7500,
    notes: 'Highest SEER rating available, whisper-quiet operation'
  },
  {
    category: 'ac',
    brand: 'Carrier',
    model_number: 'Infinity 24VNA4',
    description: 'Premium variable-speed air conditioner',
    specifications: {
      seer: '24',
      seer2: '23.5',
      tonnage: '2-5 tons',
      stages: 'Variable',
      compressor: 'Greenspeed Intelligence',
      warranty: '10 years parts'
    },
    cost: 3900,
    retail_price: 7200,
    notes: 'Smart home ready with Infinity control compatibility'
  },
  {
    category: 'ac',
    brand: 'Trane',
    model_number: 'XV20i',
    description: 'Variable-speed air conditioner with TruComfort',
    specifications: {
      seer: '22',
      seer2: '21',
      tonnage: '2-5 tons',
      stages: 'Variable',
      compressor: 'Variable Speed',
      warranty: '10 years parts'
    },
    cost: 3700,
    retail_price: 6800,
    notes: 'Consistent temperature control with variable-speed operation'
  },
  {
    category: 'ac',
    brand: 'American Standard',
    model_number: 'Platinum 20',
    description: 'Variable-speed AccuComfort system',
    specifications: {
      seer: '22',
      seer2: '21',
      tonnage: '2-5 tons',
      stages: 'Variable',
      compressor: 'Variable Speed',
      warranty: '10 years parts'
    },
    cost: 3600,
    retail_price: 6600,
    notes: 'AccuComfort technology for precise temperature control'
  },
  {
    category: 'ac',
    brand: 'Rheem',
    model_number: 'RA20',
    description: 'High-efficiency air conditioner',
    specifications: {
      seer: '20',
      seer2: '19',
      tonnage: '2-5 tons',
      stages: '2-Stage',
      compressor: '2-Stage Scroll',
      warranty: '10 years parts'
    },
    cost: 2800,
    retail_price: 5200,
    notes: 'EcoNet enabled for smart home integration'
  },
  {
    category: 'ac',
    brand: 'Goodman',
    model_number: 'GSXC18',
    description: 'Two-stage communicating air conditioner',
    specifications: {
      seer: '18',
      seer2: '17',
      tonnage: '1.5-5 tons',
      stages: '2-Stage',
      compressor: 'ComfortBridge Technology',
      warranty: '10 years parts'
    },
    cost: 2200,
    retail_price: 4200,
    notes: 'Best value for money with solid performance'
  },

  // MINI SPLITS
  {
    category: 'mini_split',
    brand: 'Mitsubishi',
    model_number: 'MSZ-FH09NA',
    description: 'Hyper-Heating wall-mounted mini split',
    specifications: {
      seer: '33',
      hspf: '14',
      btuh: '9,000',
      type: 'Heat Pump',
      minTemp: '-13°F',
      sound: '19 dB',
      warranty: '12 years parts'
    },
    cost: 2400,
    retail_price: 4200,
    notes: 'Industry-leading cold climate performance'
  },
  {
    category: 'mini_split',
    brand: 'Mitsubishi',
    model_number: 'MSZ-FH12NA',
    description: 'Hyper-Heating 12K BTU mini split',
    specifications: {
      seer: '30',
      hspf: '13.5',
      btuh: '12,000',
      type: 'Heat Pump',
      minTemp: '-13°F',
      sound: '21 dB',
      warranty: '12 years parts'
    },
    cost: 2600,
    retail_price: 4500,
    notes: 'Advanced i-see sensor and allergen filtration'
  },
  {
    category: 'mini_split',
    brand: 'Daikin',
    model_number: '19 Series',
    description: 'Premium wall-mounted ductless system',
    specifications: {
      seer: '25',
      hspf: '12.5',
      btuh: '9,000-24,000',
      type: 'Heat Pump',
      minTemp: '-4°F',
      sound: '19 dB',
      warranty: '12 years parts'
    },
    cost: 2200,
    retail_price: 4000,
    notes: 'Smart inverter technology with 3D airflow'
  },
  {
    category: 'mini_split',
    brand: 'Daikin',
    model_number: '17 Series',
    description: 'Multi-zone ductless heat pump',
    specifications: {
      seer: '20',
      hspf: '10',
      btuh: '18,000-36,000',
      type: 'Heat Pump',
      minTemp: '-4°F',
      sound: '23 dB',
      warranty: '12 years parts'
    },
    cost: 3200,
    retail_price: 5800,
    notes: 'Ideal for whole-home comfort with multi-zone capability'
  },
  {
    category: 'mini_split',
    brand: 'LG',
    model_number: 'Art Cool',
    description: 'Stylish wall-mounted mini split',
    specifications: {
      seer: '22',
      hspf: '10',
      btuh: '9,000-24,000',
      type: 'Heat Pump',
      minTemp: '5°F',
      sound: '22 dB',
      warranty: '10 years parts'
    },
    cost: 1900,
    retail_price: 3600,
    notes: 'Modern design with Wi-Fi connectivity'
  },

  // THERMOSTATS
  {
    category: 'thermostat',
    brand: 'Honeywell',
    model_number: 'T10 Pro',
    description: 'Smart Wi-Fi thermostat with remote sensors',
    specifications: {
      connectivity: 'Wi-Fi',
      display: 'Color Touchscreen',
      compatibility: 'Most systems',
      sensors: 'Yes',
      warranty: '5 years'
    },
    cost: 180,
    retail_price: 320,
    notes: 'Works with Alexa, Google, Apple HomeKit'
  },
  {
    category: 'thermostat',
    brand: 'Ecobee',
    model_number: 'SmartThermostat',
    description: 'Premium smart thermostat with Alexa built-in',
    specifications: {
      connectivity: 'Wi-Fi',
      display: 'Color Touchscreen',
      compatibility: 'Most systems',
      sensors: 'Yes',
      warranty: '3 years'
    },
    cost: 200,
    retail_price: 350,
    notes: 'Built-in Alexa, room sensors included'
  },
  {
    category: 'thermostat',
    brand: 'Google',
    model_number: 'Nest Learning',
    description: 'Self-learning smart thermostat',
    specifications: {
      connectivity: 'Wi-Fi',
      display: 'Color LCD',
      compatibility: 'Most systems',
      sensors: 'Yes',
      warranty: '2 years'
    },
    cost: 210,
    retail_price: 380,
    notes: 'Auto-scheduling and energy history'
  },

  // HUMIDIFIERS
  {
    category: 'humidifier',
    brand: 'Aprilaire',
    model_number: '800',
    description: 'Steam humidifier for whole home',
    specifications: {
      coverage: '6,200 sq ft',
      output: '34.6 GPD',
      type: 'Steam',
      warranty: '5 years'
    },
    cost: 580,
    retail_price: 980,
    notes: 'Most powerful residential humidifier'
  },
  {
    category: 'humidifier',
    brand: 'Honeywell',
    model_number: 'HE360A',
    description: 'Powered whole-house bypass humidifier',
    specifications: {
      coverage: '4,200 sq ft',
      output: '18 GPD',
      type: 'Evaporative',
      warranty: '5 years'
    },
    cost: 320,
    retail_price: 580,
    notes: 'Energy efficient with easy maintenance'
  },

  // COMMON PARTS
  {
    category: 'parts',
    brand: 'Carrier',
    model_number: 'EXPXXFIL0020',
    part_number: 'EXPXXFIL0020',
    description: 'Infinity Air Filter 20x25x5 MERV 15',
    specifications: {
      size: '20x25x5',
      merv: '15',
      type: 'Media Filter'
    },
    cost: 45,
    retail_price: 85,
    notes: 'Hospital-grade filtration'
  },
  {
    category: 'parts',
    brand: 'Lennox',
    model_number: 'X6675',
    part_number: 'X6675',
    description: 'Healthy Climate MERV 16 Filter 20x25x5',
    specifications: {
      size: '20x25x5',
      merv: '16',
      type: 'Media Filter'
    },
    cost: 50,
    retail_price: 95,
    notes: 'Removes 95% of particles down to 0.3 microns'
  }
];

async function seedEquipment() {
  console.log('🔧 Seeding equipment database...\n');

  let inserted = 0;
  let skipped = 0;

  for (const equipment of equipmentData) {
    const { error } = await supabase
      .from('equipment')
      .upsert(equipment, { onConflict: 'brand,model_number' });

    if (error) {
      console.warn(`⚠️  Skipped ${equipment.brand} ${equipment.model_number}:`, error.message);
      skipped++;
    } else {
      console.log(`✅ Added ${equipment.brand} ${equipment.model_number}`);
      inserted++;
    }
  }

  console.log(`\n📊 Summary:`);
  console.log(`   ✅ Inserted: ${inserted}`);
  console.log(`   ⚠️  Skipped: ${skipped}`);
  console.log(`   📦 Total: ${equipmentData.length}\n`);
}

async function main() {
  console.log('╔════════════════════════════════════════════╗');
  console.log('║   Equipment Database Seeder                ║');
  console.log('╚════════════════════════════════════════════╝\n');

  try {
    await seedEquipment();
    console.log('✨ Equipment seeding complete!\n');
    process.exit(0);
  } catch (error: any) {
    console.error('\n❌ Seeding failed:', error.message);
    process.exit(1);
  }
}

main();
