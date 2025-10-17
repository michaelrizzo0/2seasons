#!/usr/bin/env tsx

/**
 * Extended Equipment Database Seeder
 * Comprehensive HVAC products 2015-2025 including Tempstar, filters, water heaters
 * Optimized to prevent server lag with batched inserts
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Batch size to prevent overwhelming the server
const BATCH_SIZE = 50;

const extendedEquipmentData = [
  // ============ TEMPSTAR FURNACES (Leading Brand) ============
  {
    category: 'furnace',
    brand: 'Tempstar',
    model_number: 'N9MSB1202122A',
    year: 2023,
    description: 'Performance 96 Two-Stage Gas Furnace',
    specifications: {
      afue: '96%',
      btuh: '120,000',
      type: 'Gas',
      stages: '2-Stage',
      blower: 'Variable Speed ECM',
      warranty: '10 years parts, Lifetime heat exchanger'
    },
    cost: 2100,
    retail_price: 3900,
    manual_url: 'https://www.tempstar.com/manuals/N9MSB',
    notes: 'Tempstar by Carrier - Reliable performance, excellent warranty. Designed for durability in harsh climates.'
  },
  {
    category: 'furnace',
    brand: 'Tempstar',
    model_number: 'N9MSE1001622A',
    year: 2022,
    description: 'Performance 95 Single-Stage Gas Furnace',
    specifications: {
      afue: '95%',
      btuh: '100,000',
      type: 'Gas',
      stages: 'Single-Stage',
      blower: 'PSC',
      warranty: '10 years parts'
    },
    cost: 1600,
    retail_price: 2900,
    manual_url: 'https://www.tempstar.com/manuals/N9MSE',
    notes: 'Value-oriented furnace with solid efficiency ratings'
  },
  {
    category: 'furnace',
    brand: 'Tempstar',
    model_number: 'N80ESU0751714',
    year: 2021,
    description: 'Deluxe 80 Single-Stage Gas Furnace',
    specifications: {
      afue: '80%',
      btuh: '75,000',
      type: 'Gas',
      stages: 'Single-Stage',
      blower: 'PSC',
      warranty: '10 years parts'
    },
    cost: 1200,
    retail_price: 2200,
    manual_url: 'https://www.tempstar.com/manuals/N80ESU',
    notes: 'Budget-friendly option for replacement installations'
  },

  // ============ TEMPSTAR AIR CONDITIONERS ============
  {
    category: 'ac',
    brand: 'Tempstar',
    model_number: 'NXA624GKA',
    year: 2024,
    description: 'Performance 16 Central Air Conditioner',
    specifications: {
      seer: '16',
      seer2: '15.2',
      tonnage: '2-5 tons',
      stages: 'Single-Stage',
      compressor: 'Scroll',
      warranty: '10 years parts'
    },
    cost: 1900,
    retail_price: 3400,
    manual_url: 'https://www.tempstar.com/manuals/NXA6',
    notes: 'Efficient cooling with quiet operation. Energy Star certified.'
  },
  {
    category: 'ac',
    brand: 'Tempstar',
    model_number: 'NXA418GKA',
    year: 2023,
    description: 'Performance 14 Central Air Conditioner',
    specifications: {
      seer: '14.5',
      seer2: '14',
      tonnage: '1.5-5 tons',
      stages: 'Single-Stage',
      compressor: 'Scroll',
      warranty: '10 years parts'
    },
    cost: 1500,
    retail_price: 2700,
    manual_url: 'https://www.tempstar.com/manuals/NXA4',
    notes: 'Meets minimum efficiency standards, cost-effective replacement'
  },

  // ============ TEMPSTAR HEAT PUMPS ============
  {
    category: 'heat_pump',
    brand: 'Tempstar',
    model_number: 'NXH518GKA',
    year: 2024,
    description: 'Performance 17 Heat Pump',
    specifications: {
      seer: '17',
      seer2: '16.5',
      hspf: '9.5',
      hspf2: '8.8',
      tonnage: '2-5 tons',
      stages: 'Single-Stage',
      compressor: 'Scroll',
      warranty: '10 years parts'
    },
    cost: 2200,
    retail_price: 3900,
    manual_url: 'https://www.tempstar.com/manuals/NXH5',
    notes: 'Year-round comfort with heating and cooling capability'
  },

  // ============ AIR FILTERS - Multiple Brands ============
  {
    category: 'parts',
    brand: 'Filtrete',
    model_number: 'MPR2200',
    part_number: 'FLT-2200-20X25X1',
    description: 'Filtrete Healthy Living Elite Allergen 20x25x1',
    specifications: {
      size: '20x25x1',
      merv: '13',
      mpr: '2200',
      type: 'Pleated',
      lifespan: '3 months'
    },
    cost: 18,
    retail_price: 35,
    notes: 'Captures bacteria, viruses, and allergens. 3M technology.'
  },
  {
    category: 'parts',
    brand: 'Filtrete',
    model_number: 'MPR1900',
    part_number: 'FLT-1900-16X25X1',
    description: 'Filtrete Healthy Living Ultimate Allergen 16x25x1',
    specifications: {
      size: '16x25x1',
      merv: '12',
      mpr: '1900',
      type: 'Pleated',
      lifespan: '3 months'
    },
    cost: 15,
    retail_price: 28,
    notes: 'Outperforms fiberglass, captures micro-particles'
  },
  {
    category: 'parts',
    brand: 'Honeywell',
    model_number: 'FC100A1037',
    part_number: 'FC100A1037',
    description: 'Honeywell Media Air Filter 20x25x4 MERV 11',
    specifications: {
      size: '20x25x4',
      merv: '11',
      type: 'Media Filter',
      lifespan: '12 months'
    },
    cost: 35,
    retail_price: 65,
    notes: 'One-year filter life, high-efficiency pleated media'
  },
  {
    category: 'parts',
    brand: 'Aprilaire',
    model_number: '213',
    part_number: 'APR-213',
    description: 'Aprilaire 213 Air Filter 20x25x4 MERV 13',
    specifications: {
      size: '20x25x4',
      merv: '13',
      type: 'Media Filter',
      lifespan: '12 months'
    },
    cost: 42,
    retail_price: 75,
    notes: 'Traps pollen, mold spores, dust. Fits Aprilaire Model 2210'
  },
  {
    category: 'parts',
    brand: 'Nordic Pure',
    model_number: 'MERV12-20X25X1',
    part_number: 'NP-M12-20X25X1',
    description: 'Nordic Pure MERV 12 Pleated 20x25x1 (6-pack)',
    specifications: {
      size: '20x25x1',
      merv: '12',
      type: 'Pleated',
      lifespan: '3 months',
      quantity: '6'
    },
    cost: 45,
    retail_price: 80,
    notes: 'Bulk pack, made in USA, electrostatically charged'
  },
  {
    category: 'parts',
    brand: 'Accumulair',
    model_number: 'CARBON-16X25X1',
    part_number: 'ACC-CARBON-16X25X1',
    description: 'Accumulair Carbon Odor-Block 16x25x1 MERV 8',
    specifications: {
      size: '16x25x1',
      merv: '8',
      type: 'Carbon Pleated',
      lifespan: '3 months'
    },
    cost: 12,
    retail_price: 22,
    notes: 'Activated carbon for odor removal, pet-friendly'
  },

  // ============ TANKLESS WATER HEATERS ============
  {
    category: 'water_heater',
    brand: 'Rinnai',
    model_number: 'RU199iN',
    year: 2024,
    description: 'Ultra Series Tankless Water Heater - Natural Gas',
    specifications: {
      type: 'Tankless',
      fuel: 'Natural Gas',
      flow_rate: '11 GPM',
      uef: '0.96',
      max_btuh: '199,000',
      warranty: '12 years heat exchanger, 5 years parts'
    },
    cost: 1800,
    retail_price: 2900,
    manual_url: 'https://www.rinnai.us/manuals/RU199iN',
    notes: 'Endless hot water, Wi-Fi enabled, 96% efficiency'
  },
  {
    category: 'water_heater',
    brand: 'Rinnai',
    model_number: 'RU160iN',
    year: 2023,
    description: 'Sensei Series Tankless Water Heater - Natural Gas',
    specifications: {
      type: 'Tankless',
      fuel: 'Natural Gas',
      flow_rate: '9 GPM',
      uef: '0.95',
      max_btuh: '160,000',
      warranty: '12 years heat exchanger, 5 years parts'
    },
    cost: 1500,
    retail_price: 2400,
    manual_url: 'https://www.rinnai.us/manuals/RU160iN',
    notes: 'Smart recirculation, voice control compatible'
  },
  {
    category: 'water_heater',
    brand: 'Navien',
    model_number: 'NPE-240A2',
    year: 2024,
    description: 'Premium Condensing Tankless - Natural Gas',
    specifications: {
      type: 'Tankless Condensing',
      fuel: 'Natural Gas',
      flow_rate: '10.1 GPM',
      uef: '0.97',
      max_btuh: '199,900',
      warranty: '15 years heat exchanger, 5 years parts'
    },
    cost: 1700,
    retail_price: 2700,
    manual_url: 'https://www.navieninc.com/manuals/NPE-240A2',
    notes: 'Industry-leading warranty, NaviLink WiFi included'
  },
  {
    category: 'water_heater',
    brand: 'Rheem',
    model_number: 'RTGH-95DVLN',
    year: 2023,
    description: 'Mid-Efficiency Indoor Tankless - Natural Gas',
    specifications: {
      type: 'Tankless',
      fuel: 'Natural Gas',
      flow_rate: '9.5 GPM',
      uef: '0.82',
      max_btuh: '199,000',
      warranty: '12 years heat exchanger, 5 years parts'
    },
    cost: 1300,
    retail_price: 2100,
    manual_url: 'https://www.rheem.com/manuals/RTGH-95DVLN',
    notes: 'Low NOx emissions, EcoNet smart monitoring'
  },
  {
    category: 'water_heater',
    brand: 'Noritz',
    model_number: 'NRC111-DV-NG',
    year: 2023,
    description: 'Residential Tankless Water Heater - Natural Gas',
    specifications: {
      type: 'Tankless',
      fuel: 'Natural Gas',
      flow_rate: '11.1 GPM',
      uef: '0.93',
      max_btuh: '199,000',
      warranty: '12 years heat exchanger, 5 years parts'
    },
    cost: 1600,
    retail_price: 2500,
    manual_url: 'https://www.noritz.com/manuals/NRC111-DV-NG',
    notes: 'Compact design, multiple venting options'
  },

  // ============ TANK WATER HEATERS ============
  {
    category: 'water_heater',
    brand: 'A.O. Smith',
    model_number: 'GPVX-50L',
    year: 2024,
    description: 'ProMax High Efficiency Power Vent Gas 50 Gallon',
    specifications: {
      type: 'Tank',
      fuel: 'Natural Gas',
      capacity: '50 gallons',
      fhr: '90 gallons',
      uef: '0.67',
      recovery: '50 GPH',
      warranty: '6 years'
    },
    cost: 850,
    retail_price: 1400,
    manual_url: 'https://www.hotwater.com/manuals/GPVX-50L',
    notes: 'Power direct vent, commercial-grade anode rod'
  },
  {
    category: 'water_heater',
    brand: 'Rheem',
    model_number: 'XE50T10H45U0',
    year: 2024,
    description: 'Performance Platinum Hybrid Electric 50 Gallon',
    specifications: {
      type: 'Hybrid Heat Pump',
      fuel: 'Electric',
      capacity: '50 gallons',
      fhr: '73 gallons',
      uef: '3.75',
      warranty: '10 years tank, 10 years parts'
    },
    cost: 1400,
    retail_price: 2200,
    manual_url: 'https://www.rheem.com/manuals/XE50T10H45U0',
    notes: 'Up to $550/year energy savings, Wi-Fi module included'
  },
  {
    category: 'water_heater',
    brand: 'Bradford White',
    model_number: 'RG250T6N',
    year: 2023,
    description: 'Atmospheric Vent Gas Water Heater 50 Gallon',
    specifications: {
      type: 'Tank',
      fuel: 'Natural Gas',
      capacity: '50 gallons',
      fhr: '79 gallons',
      uef: '0.60',
      recovery: '41 GPH',
      warranty: '6 years'
    },
    cost: 650,
    retail_price: 1100,
    manual_url: 'https://www.bradfordwhite.com/manuals/RG250T6N',
    notes: 'Vitraglas tank lining, Hydrojet Total Performance System'
  },
  {
    category: 'water_heater',
    brand: 'State',
    model_number: 'GS650YBRT',
    year: 2023,
    description: 'Select Gas Water Heater 50 Gallon',
    specifications: {
      type: 'Tank',
      fuel: 'Natural Gas',
      capacity: '50 gallons',
      fhr: '84 gallons',
      uef: '0.62',
      recovery: '45 GPH',
      warranty: '6 years'
    },
    cost: 600,
    retail_price: 950,
    manual_url: 'https://www.statewaterheaters.com/manuals/GS650YBRT',
    notes: 'Budget-friendly, reliable performance'
  },

  // ============ ECOBEE THERMOSTATS (Expanded Line) ============
  {
    category: 'thermostat',
    brand: 'Ecobee',
    model_number: 'EB-STATE6L-01',
    year: 2023,
    description: 'SmartThermostat Premium with Voice Control',
    specifications: {
      connectivity: 'Wi-Fi, Bluetooth',
      display: '3.5" Color Touchscreen',
      compatibility: 'Most HVAC systems',
      sensors: 'SmartSensor included',
      voice: 'Alexa Built-in',
      warranty: '3 years'
    },
    cost: 200,
    retail_price: 350,
    manual_url: 'https://www.ecobee.com/manuals/premium',
    notes: 'Built-in air quality monitor, occupancy sensing, premium materials'
  },
  {
    category: 'thermostat',
    brand: 'Ecobee',
    model_number: 'EB-STATE5E-01',
    year: 2022,
    description: 'Ecobee3 Lite SmartThermostat',
    specifications: {
      connectivity: 'Wi-Fi',
      display: '3.5" Touchscreen',
      compatibility: 'Most HVAC systems',
      sensors: 'Optional SmartSensor',
      warranty: '3 years'
    },
    cost: 120,
    retail_price: 200,
    manual_url: 'https://www.ecobee.com/manuals/lite',
    notes: 'Budget-friendly smart option, works with Alexa/Google/HomeKit'
  },
  {
    category: 'thermostat',
    brand: 'Ecobee',
    model_number: 'SmartSensor',
    part_number: 'EB-RSEN-02',
    description: 'Ecobee SmartSensor for Doors & Windows (2-pack)',
    specifications: {
      type: 'Temperature & Occupancy Sensor',
      connectivity: '900MHz',
      battery: '3-5 year CR2032',
      range: '60 feet',
      warranty: '3 years'
    },
    cost: 50,
    retail_price: 79,
    notes: 'Extends comfort to multiple rooms, works with Ecobee thermostats'
  },

  // ============ ADDITIONAL HUMIDIFIERS ============
  {
    category: 'humidifier',
    brand: 'Aprilaire',
    model_number: '600',
    year: 2023,
    description: 'Whole House Humidifier - Bypass',
    specifications: {
      coverage: '5,000 sq ft',
      output: '17 GPD',
      type: 'Bypass Evaporative',
      installation: 'Bypass',
      warranty: '5 years'
    },
    cost: 280,
    retail_price: 480,
    manual_url: 'https://www.aprilaire.com/manuals/600',
    notes: 'Automatic digital control, outdoor sensor capable'
  },
  {
    category: 'humidifier',
    brand: 'Aprilaire',
    model_number: '700',
    year: 2024,
    description: 'Whole House Humidifier - Fan Powered',
    specifications: {
      coverage: '4,200 sq ft',
      output: '18 GPD',
      type: 'Fan Powered Evaporative',
      installation: 'Power',
      warranty: '5 years'
    },
    cost: 380,
    retail_price: 650,
    manual_url: 'https://www.aprilaire.com/manuals/700',
    notes: 'Built-in fan for better distribution, digital control'
  },
  {
    category: 'humidifier',
    brand: 'Honeywell',
    model_number: 'HE300A',
    year: 2022,
    description: 'TrueEASE Advanced Bypass Humidifier',
    specifications: {
      coverage: '3,000 sq ft',
      output: '12 GPD',
      type: 'Bypass Evaporative',
      installation: 'Bypass',
      warranty: '5 years'
    },
    cost: 220,
    retail_price: 380,
    manual_url: 'https://customer.honeywell.com/manuals/HE300A',
    notes: 'Easy installation, low maintenance'
  },
  {
    category: 'humidifier',
    brand: 'GeneralAire',
    model_number: '1042LH',
    year: 2023,
    description: 'Legacy Humidifier - Elite Steam',
    specifications: {
      coverage: '5,400 sq ft',
      output: '1.6 GPH',
      type: 'Steam',
      installation: 'Independent',
      warranty: '5 years'
    },
    cost: 520,
    retail_price: 880,
    manual_url: 'https://www.generalaire.com/manuals/1042LH',
    notes: 'Low mineral buildup, quiet operation'
  },

  // ============ HISTORICAL MODELS (2015-2020) ============
  // Including for parts reference and replacement guidance
  {
    category: 'furnace',
    brand: 'Carrier',
    model_number: '59MN7A080E21-20',
    year: 2018,
    description: 'Performance 96 Two-Stage Gas Furnace (Older Model)',
    specifications: {
      afue: '96%',
      btuh: '80,000',
      type: 'Gas',
      stages: '2-Stage',
      blower: 'Variable Speed',
      warranty: '10 years parts'
    },
    cost: 1900,
    retail_price: 3500,
    notes: 'Discontinued - Parts still available. Common replacement unit.'
  },
  {
    category: 'ac',
    brand: 'Trane',
    model_number: 'XR14',
    year: 2017,
    description: 'XR Series Air Conditioner (Legacy)',
    specifications: {
      seer: '14.5',
      tonnage: '2-5 tons',
      stages: 'Single-Stage',
      compressor: 'Scroll',
      warranty: '10 years parts'
    },
    cost: 1600,
    retail_price: 2900,
    notes: 'Legacy model - Replacement parts available through 2027'
  },
  {
    category: 'furnace',
    brand: 'Lennox',
    model_number: 'ML296V',
    year: 2016,
    description: 'Merit Series 96% AFUE Gas Furnace',
    specifications: {
      afue: '96%',
      btuh: '60,000-120,000',
      type: 'Gas',
      stages: '2-Stage',
      blower: 'Variable Speed',
      warranty: '10 years parts'
    },
    cost: 2000,
    retail_price: 3700,
    notes: 'Widely installed 2016-2019, common service calls'
  },
  {
    category: 'water_heater',
    brand: 'Rheem',
    model_number: 'RTEX-13',
    year: 2015,
    description: 'Tankless Electric Water Heater 13kW (Legacy)',
    specifications: {
      type: 'Tankless',
      fuel: 'Electric',
      flow_rate: '2 GPM',
      power: '13 kW',
      warranty: '5 years parts'
    },
    cost: 300,
    retail_price: 500,
    notes: 'Point-of-use application, still serviced'
  },

  // ============ PARTS AND ACCESSORIES ============
  {
    category: 'parts',
    brand: 'White-Rodgers',
    model_number: '50A55-843',
    part_number: '50A55-843',
    description: 'Universal Silicon Carbide Igniter',
    specifications: {
      type: 'Hot Surface Igniter',
      voltage: '120V',
      compatibility: 'Most gas furnaces',
      warranty: '1 year'
    },
    cost: 25,
    retail_price: 65,
    notes: 'Replacement igniter for Carrier, Bryant, Payne, Tempstar'
  },
  {
    category: 'parts',
    brand: 'Copeland',
    model_number: 'CR22K6-PFV-875',
    part_number: 'CR22K6-PFV-875',
    description: 'Scroll Compressor 2 Ton R-410A',
    specifications: {
      tonnage: '2 ton',
      refrigerant: 'R-410A',
      voltage: '208-230V/1/60',
      type: 'Scroll',
      warranty: '5 years'
    },
    cost: 420,
    retail_price: 750,
    notes: 'OEM replacement compressor, industry standard'
  },
  {
    category: 'parts',
    brand: 'Honeywell',
    model_number: 'ST9120C4057',
    part_number: 'ST9120C4057',
    description: 'Furnace Control Board',
    specifications: {
      type: 'Integrated Furnace Control',
      compatibility: 'Multiple brands',
      features: 'Self-diagnostic LEDs',
      warranty: '1 year'
    },
    cost: 85,
    retail_price: 175,
    notes: 'Universal replacement board for many furnace models'
  },
  {
    category: 'parts',
    brand: 'Totaline',
    model_number: 'P291-1830RS',
    part_number: 'P291-1830RS',
    description: 'Dual Run Capacitor 18/30 MFD 370V',
    specifications: {
      capacitance: '18/30 MFD',
      voltage: '370 VAC',
      type: 'Dual Run',
      warranty: '1 year'
    },
    cost: 12,
    retail_price: 35,
    notes: 'Common HVAC capacitor, keeps motors running'
  },
  {
    category: 'parts',
    brand: 'Diversitech',
    model_number: 'EL1632',
    part_number: 'EL1632',
    description: 'E-Lite Condensate Pump',
    specifications: {
      lift: '20 feet',
      flow_rate: '1 GPH',
      voltage: '115V',
      type: 'Condensate Pump',
      warranty: '1 year'
    },
    cost: 45,
    retail_price: 95,
    notes: 'Removes condensate from AC/furnace, prevents overflow'
  }
];

async function seedExtendedEquipment() {
  console.log('🔧 Seeding extended equipment database...\n');
  console.log(`📦 Total items to process: ${extendedEquipmentData.length}\n`);

  let inserted = 0;
  let skipped = 0;
  let batch = [];

  for (let i = 0; i < extendedEquipmentData.length; i++) {
    const equipment = extendedEquipmentData[i];
    batch.push(equipment);

    // Process batch when it reaches BATCH_SIZE or at the end
    if (batch.length === BATCH_SIZE || i === extendedEquipmentData.length - 1) {
      console.log(`📤 Processing batch ${Math.floor(i / BATCH_SIZE) + 1}...`);

      for (const item of batch) {
        const { error } = await supabase
          .from('equipment')
          .upsert(item, { onConflict: 'brand,model_number' });

        if (error) {
          console.warn(`⚠️  Skipped ${item.brand} ${item.model_number}:`, error.message);
          skipped++;
        } else {
          console.log(`✅ Added ${item.brand} ${item.model_number}`);
          inserted++;
        }
      }

      batch = [];

      // Small delay between batches to prevent overwhelming the server
      if (i < extendedEquipmentData.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
  }

  console.log(`\n📊 Extended Equipment Summary:`);
  console.log(`   ✅ Inserted: ${inserted}`);
  console.log(`   ⚠️  Skipped: ${skipped}`);
  console.log(`   📦 Total: ${extendedEquipmentData.length}\n`);
}

async function main() {
  console.log('╔════════════════════════════════════════════╗');
  console.log('║   Extended Equipment Database Seeder       ║');
  console.log('║   Years: 2015-2025                         ║');
  console.log('║   Includes: Tempstar, Filters, H2O         ║');
  console.log('╚════════════════════════════════════════════╝\n');

  try {
    await seedExtendedEquipment();
    console.log('✨ Extended equipment seeding complete!\n');
    console.log('📋 Categories added:');
    console.log('   • Tempstar Furnaces, ACs, Heat Pumps');
    console.log('   • Air Filters (Filtrete, Honeywell, Aprilaire, etc.)');
    console.log('   • Tankless Water Heaters (Rinnai, Navien, Rheem, Noritz)');
    console.log('   • Tank Water Heaters (A.O. Smith, Bradford White, etc.)');
    console.log('   • Ecobee Thermostats (Full line)');
    console.log('   • Additional Humidifiers');
    console.log('   • Legacy Equipment (2015-2020)');
    console.log('   • Common Parts & Accessories\n');
    process.exit(0);
  } catch (error: any) {
    console.error('\n❌ Seeding failed:', error.message);
    process.exit(1);
  }
}

main();
