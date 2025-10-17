#!/usr/bin/env tsx

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const BRANDS = ["Carrier", "Trane", "Lennox", "Rheem", "Goodman", "American Standard", "York", "Daikin", "Mitsubishi", "Bryant", "Amana", "Ruud", "Coleman", "Tempstar"];
const EQUIPMENT_TYPES = ["furnace", "air_conditioner", "heat_pump", "mini_split", "humidifier", "thermostat"];

function generateSerialNumber(year: number): string {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const randomLetters = Array.from({ length: 2 }, () =>
    letters.charAt(Math.floor(Math.random() * letters.length))
  ).join("");
  const randomNumbers = Math.floor(100000 + Math.random() * 900000);
  return `${year}${randomLetters}${randomNumbers}`;
}

function generateModelNumber(brand: string, year: number): string {
  const prefix = brand.substring(0, 2).toUpperCase();
  const efficiency = Math.floor(Math.random() * 10) + 14;
  const capacity = [18, 24, 30, 36, 42, 48, 60][Math.floor(Math.random() * 7)];
  return `${prefix}${efficiency}${capacity}${year % 100}`;
}

async function main() {
  console.log('🔧 Seeding Customer Equipment (2015-2025)...\n');

  const { data: customers } = await supabase.from("customers").select("id").limit(50);
  
  if (!customers || customers.length === 0) {
    console.log("⚠️  No customers found");
    return;
  }

  const equipmentToInsert = [];

  for (let year = 2015; year <= 2025; year++) {
    const itemsThisYear = Math.floor(Math.random() * 5) + 8;

    for (let i = 0; i < itemsThisYear; i++) {
      const type = EQUIPMENT_TYPES[Math.floor(Math.random() * EQUIPMENT_TYPES.length)];
      const brand = BRANDS[Math.floor(Math.random() * BRANDS.length)];
      const month = Math.floor(Math.random() * 12) + 1;
      const day = Math.floor(Math.random() * 28) + 1;
      const installDate = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const warrantyYears = Math.floor(Math.random() * 6) + 5;
      const warrantyEnd = `${year + warrantyYears}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

      equipmentToInsert.push({
        equipment_type: type,
        brand: brand,
        model_number: generateModelNumber(brand, year),
        serial_number: generateSerialNumber(year),
        installation_date: installDate,
        warranty_start: installDate,
        warranty_end: warrantyEnd,
        customer_id: customers[Math.floor(Math.random() * customers.length)].id,
        notes: `Installed ${year}`,
      });
    }
  }

  console.log(`📦 Inserting ${equipmentToInsert.length} equipment items...\n`);

  const batchSize = 100;
  for (let i = 0; i < equipmentToInsert.length; i += batchSize) {
    const batch = equipmentToInsert.slice(i, i + batchSize);
    const { error } = await supabase.from("customer_equipment").insert(batch);
    
    if (error) {
      console.error(`❌ Batch ${i / batchSize + 1} failed:`, error.message);
    } else {
      console.log(`✅ Batch ${i / batchSize + 1} inserted (${batch.length} items)`);
    }
  }

  const { data: yearCounts } = await supabase.from("customer_equipment").select("installation_date");
  
  if (yearCounts) {
    const countsByYear: Record<number, number> = {};
    yearCounts.forEach((item: any) => {
      if (item.installation_date) {
        const year = new Date(item.installation_date).getFullYear();
        if (year >= 2015 && year <= 2025) {
          countsByYear[year] = (countsByYear[year] || 0) + 1;
        }
      }
    });

    console.log("\n📊 Equipment by year:");
    for (let year = 2015; year <= 2025; year++) {
      console.log(`   ${year}: ${countsByYear[year] || 0} items`);
    }
  }

  console.log("\n🎉 Done!\n");
}

main().then(() => process.exit(0)).catch(err => {
  console.error(err);
  process.exit(1);
});
