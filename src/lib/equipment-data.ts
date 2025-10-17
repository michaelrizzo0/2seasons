// HVAC Equipment Database - 2015-2025
// Organized by brand and type for efficient querying

export interface EquipmentModel {
  id: string;
  brand: string;
  type: 'Furnace' | 'AC' | 'Heat Pump' | 'Mini Split' | 'Boiler' | 'Water Heater' | 'Thermostat' | 'Air Handler';
  model: string;
  year: number;
  series?: string;
  tonnage?: string; // For AC/Heat Pump
  btu?: string; // For Furnace/Boiler
  seer?: string; // For AC/Heat Pump
  afue?: string; // For Furnace
  manualUrl?: string;
  specSheetUrl?: string;
}

// Major HVAC Brands
export const HVAC_BRANDS = [
  'Carrier',
  'Trane',
  'Lennox',
  'Rheem',
  'Goodman',
  'American Standard',
  'York',
  'Daikin',
  'Mitsubishi',
  'Bryant',
  'Amana',
  'Ruud',
  'Coleman',
  'Heil',
  'Payne',
  'Tempstar',
  'Fujitsu',
  'LG',
  'Samsung',
  'Bosch',
] as const;

// Equipment database - indexed for fast lookup
export const EQUIPMENT_DATABASE: EquipmentModel[] = [
  // ========== CARRIER ==========
  // Furnaces
  {
    id: 'carrier-58mvc-2015',
    brand: 'Carrier',
    type: 'Furnace',
    model: '58MVC',
    series: 'Performance',
    year: 2015,
    btu: '40-120K',
    afue: '80%',
    manualUrl: 'https://www.carrier.com/residential/en/us/products/gas-furnaces/58mvc/',
  },
  {
    id: 'carrier-59mn7-2016',
    brand: 'Carrier',
    type: 'Furnace',
    model: '59MN7',
    series: 'Comfort',
    year: 2016,
    btu: '40-120K',
    afue: '96%',
    manualUrl: 'https://www.carrier.com/residential/en/us/products/gas-furnaces/59mn7/',
  },
  {
    id: 'carrier-59tp6-2017',
    brand: 'Carrier',
    type: 'Furnace',
    model: '59TP6',
    series: 'Performance',
    year: 2017,
    btu: '40-120K',
    afue: '96%',
    manualUrl: 'https://www.carrier.com/residential/en/us/products/gas-furnaces/59tp6/',
  },
  {
    id: 'carrier-59sc5-2018',
    brand: 'Carrier',
    type: 'Furnace',
    model: '59SC5',
    series: 'Comfort',
    year: 2018,
    btu: '60-120K',
    afue: '96%',
    manualUrl: 'https://www.carrier.com/residential/en/us/products/gas-furnaces/59sc5/',
  },
  {
    id: 'carrier-59tn6-2020',
    brand: 'Carrier',
    type: 'Furnace',
    model: '59TN6',
    series: 'Infinity',
    year: 2020,
    btu: '40-120K',
    afue: '98%',
    manualUrl: 'https://www.carrier.com/residential/en/us/products/gas-furnaces/59tn6/',
  },

  // AC Units
  {
    id: 'carrier-24acc6-2015',
    brand: 'Carrier',
    type: 'AC',
    model: '24ACC6',
    series: 'Comfort',
    year: 2015,
    tonnage: '1.5-5 Ton',
    seer: '16',
    manualUrl: 'https://www.carrier.com/residential/en/us/products/air-conditioners/24acc6/',
  },
  {
    id: 'carrier-24vna0-2016',
    brand: 'Carrier',
    type: 'AC',
    model: '24VNA0',
    series: 'Infinity',
    year: 2016,
    tonnage: '2-5 Ton',
    seer: '20',
    manualUrl: 'https://www.carrier.com/residential/en/us/products/air-conditioners/24vna0/',
  },
  {
    id: 'carrier-24apb6-2018',
    brand: 'Carrier',
    type: 'AC',
    model: '24APB6',
    series: 'Performance',
    year: 2018,
    tonnage: '1.5-5 Ton',
    seer: '14',
    manualUrl: 'https://www.carrier.com/residential/en/us/products/air-conditioners/24apb6/',
  },
  {
    id: 'carrier-24vna1-2020',
    brand: 'Carrier',
    type: 'AC',
    model: '24VNA1',
    series: 'Infinity',
    year: 2020,
    tonnage: '2-5 Ton',
    seer: '26',
    manualUrl: 'https://www.carrier.com/residential/en/us/products/air-conditioners/24vna1/',
  },

  // Heat Pumps
  {
    id: 'carrier-25hpa5-2017',
    brand: 'Carrier',
    type: 'Heat Pump',
    model: '25HPA5',
    series: 'Performance',
    year: 2017,
    tonnage: '1.5-5 Ton',
    seer: '15',
    manualUrl: 'https://www.carrier.com/residential/en/us/products/heat-pumps/25hpa5/',
  },
  {
    id: 'carrier-25vnb0-2019',
    brand: 'Carrier',
    type: 'Heat Pump',
    model: '25VNB0',
    series: 'Infinity',
    year: 2019,
    tonnage: '2-5 Ton',
    seer: '20',
    manualUrl: 'https://www.carrier.com/residential/en/us/products/heat-pumps/25vnb0/',
  },

  // ========== TRANE ==========
  // Furnaces
  {
    id: 'trane-s9v2-2015',
    brand: 'Trane',
    type: 'Furnace',
    model: 'S9V2',
    series: 'XV',
    year: 2015,
    btu: '40-120K',
    afue: '96%',
    manualUrl: 'https://www.trane.com/residential/en/products/furnaces/s9v2/',
  },
  {
    id: 'trane-s9x2-2016',
    brand: 'Trane',
    type: 'Furnace',
    model: 'S9X2',
    series: 'XV',
    year: 2016,
    btu: '40-140K',
    afue: '98%',
    manualUrl: 'https://www.trane.com/residential/en/products/furnaces/s9x2/',
  },
  {
    id: 'trane-xc95m-2018',
    brand: 'Trane',
    type: 'Furnace',
    model: 'XC95m',
    series: 'XV',
    year: 2018,
    btu: '40-120K',
    afue: '97%',
    manualUrl: 'https://www.trane.com/residential/en/products/furnaces/xc95m/',
  },
  {
    id: 'trane-s8x2-2020',
    brand: 'Trane',
    type: 'Furnace',
    model: 'S8X2',
    series: 'XL',
    year: 2020,
    btu: '60-140K',
    afue: '80%',
    manualUrl: 'https://www.trane.com/residential/en/products/furnaces/s8x2/',
  },

  // AC Units
  {
    id: 'trane-xr16-2015',
    brand: 'Trane',
    type: 'AC',
    model: 'XR16',
    series: 'XR',
    year: 2015,
    tonnage: '1.5-5 Ton',
    seer: '16',
    manualUrl: 'https://www.trane.com/residential/en/products/air-conditioners/xr16/',
  },
  {
    id: 'trane-xv20i-2017',
    brand: 'Trane',
    type: 'AC',
    model: 'XV20i',
    series: 'XV',
    year: 2017,
    tonnage: '2-5 Ton',
    seer: '22',
    manualUrl: 'https://www.trane.com/residential/en/products/air-conditioners/xv20i/',
  },
  {
    id: 'trane-xl18i-2019',
    brand: 'Trane',
    type: 'AC',
    model: 'XL18i',
    series: 'XL',
    year: 2019,
    tonnage: '1.5-5 Ton',
    seer: '18',
    manualUrl: 'https://www.trane.com/residential/en/products/air-conditioners/xl18i/',
  },

  // Heat Pumps
  {
    id: 'trane-xv19-2018',
    brand: 'Trane',
    type: 'Heat Pump',
    model: 'XV19',
    series: 'XV',
    year: 2018,
    tonnage: '2-5 Ton',
    seer: '19',
    manualUrl: 'https://www.trane.com/residential/en/products/heat-pumps/xv19/',
  },
  {
    id: 'trane-xr15-2020',
    brand: 'Trane',
    type: 'Heat Pump',
    model: 'XR15',
    series: 'XR',
    year: 2020,
    tonnage: '1.5-5 Ton',
    seer: '15',
    manualUrl: 'https://www.trane.com/residential/en/products/heat-pumps/xr15/',
  },

  // ========== LENNOX ==========
  // Furnaces
  {
    id: 'lennox-slp98v-2015',
    brand: 'Lennox',
    type: 'Furnace',
    model: 'SLP98V',
    series: 'Signature',
    year: 2015,
    btu: '40-120K',
    afue: '98%',
    manualUrl: 'https://www.lennox.com/products/heating-cooling/furnaces/slp98v',
  },
  {
    id: 'lennox-el296v-2016',
    brand: 'Lennox',
    type: 'Furnace',
    model: 'EL296V',
    series: 'Elite',
    year: 2016,
    btu: '40-140K',
    afue: '96%',
    manualUrl: 'https://www.lennox.com/products/heating-cooling/furnaces/el296v',
  },
  {
    id: 'lennox-ml296v-2018',
    brand: 'Lennox',
    type: 'Furnace',
    model: 'ML296V',
    series: 'Merit',
    year: 2018,
    btu: '60-120K',
    afue: '96%',
    manualUrl: 'https://www.lennox.com/products/heating-cooling/furnaces/ml296v',
  },
  {
    id: 'lennox-slp99v-2020',
    brand: 'Lennox',
    type: 'Furnace',
    model: 'SLP99V',
    series: 'Signature',
    year: 2020,
    btu: '40-140K',
    afue: '99%',
    manualUrl: 'https://www.lennox.com/products/heating-cooling/furnaces/slp99v',
  },

  // AC Units
  {
    id: 'lennox-xc25-2015',
    brand: 'Lennox',
    type: 'AC',
    model: 'XC25',
    series: 'Signature',
    year: 2015,
    tonnage: '2-5 Ton',
    seer: '26',
    manualUrl: 'https://www.lennox.com/products/heating-cooling/air-conditioners/xc25',
  },
  {
    id: 'lennox-el16xc1-2017',
    brand: 'Lennox',
    type: 'AC',
    model: 'EL16XC1',
    series: 'Elite',
    year: 2017,
    tonnage: '1.5-5 Ton',
    seer: '17',
    manualUrl: 'https://www.lennox.com/products/heating-cooling/air-conditioners/el16xc1',
  },
  {
    id: 'lennox-ml14xc1-2019',
    brand: 'Lennox',
    type: 'AC',
    model: 'ML14XC1',
    series: 'Merit',
    year: 2019,
    tonnage: '1.5-5 Ton',
    seer: '15',
    manualUrl: 'https://www.lennox.com/products/heating-cooling/air-conditioners/ml14xc1',
  },

  // Heat Pumps
  {
    id: 'lennox-xp25-2018',
    brand: 'Lennox',
    type: 'Heat Pump',
    model: 'XP25',
    series: 'Signature',
    year: 2018,
    tonnage: '2-5 Ton',
    seer: '23',
    manualUrl: 'https://www.lennox.com/products/heating-cooling/heat-pumps/xp25',
  },
  {
    id: 'lennox-el16xp1-2020',
    brand: 'Lennox',
    type: 'Heat Pump',
    model: 'EL16XP1',
    series: 'Elite',
    year: 2020,
    tonnage: '1.5-5 Ton',
    seer: '16',
    manualUrl: 'https://www.lennox.com/products/heating-cooling/heat-pumps/el16xp1',
  },

  // ========== RHEEM ==========
  // Furnaces
  {
    id: 'rheem-r96v-2015',
    brand: 'Rheem',
    type: 'Furnace',
    model: 'R96V',
    series: 'Prestige',
    year: 2015,
    btu: '40-120K',
    afue: '96%',
    manualUrl: 'https://www.rheem.com/products/heating/gas-furnaces/r96v/',
  },
  {
    id: 'rheem-r98v-2017',
    brand: 'Rheem',
    type: 'Furnace',
    model: 'R98V',
    series: 'Prestige',
    year: 2017,
    btu: '60-140K',
    afue: '98%',
    manualUrl: 'https://www.rheem.com/products/heating/gas-furnaces/r98v/',
  },
  {
    id: 'rheem-r801v-2019',
    brand: 'Rheem',
    type: 'Furnace',
    model: 'R801V',
    series: 'Classic',
    year: 2019,
    btu: '40-120K',
    afue: '80%',
    manualUrl: 'https://www.rheem.com/products/heating/gas-furnaces/r801v/',
  },

  // AC Units
  {
    id: 'rheem-ra17-2016',
    brand: 'Rheem',
    type: 'AC',
    model: 'RA17',
    series: 'Prestige',
    year: 2016,
    tonnage: '1.5-5 Ton',
    seer: '17',
    manualUrl: 'https://www.rheem.com/products/heating-cooling/air-conditioners/ra17/',
  },
  {
    id: 'rheem-ra20-2018',
    brand: 'Rheem',
    type: 'AC',
    model: 'RA20',
    series: 'EcoNet',
    year: 2018,
    tonnage: '2-5 Ton',
    seer: '20',
    manualUrl: 'https://www.rheem.com/products/heating-cooling/air-conditioners/ra20/',
  },
  {
    id: 'rheem-ra14-2020',
    brand: 'Rheem',
    type: 'AC',
    model: 'RA14',
    series: 'Classic',
    year: 2020,
    tonnage: '1.5-5 Ton',
    seer: '14',
    manualUrl: 'https://www.rheem.com/products/heating-cooling/air-conditioners/ra14/',
  },

  // Heat Pumps
  {
    id: 'rheem-rp17-2017',
    brand: 'Rheem',
    type: 'Heat Pump',
    model: 'RP17',
    series: 'Prestige',
    year: 2017,
    tonnage: '2-5 Ton',
    seer: '18',
    manualUrl: 'https://www.rheem.com/products/heating-cooling/heat-pumps/rp17/',
  },
  {
    id: 'rheem-rp20-2020',
    brand: 'Rheem',
    type: 'Heat Pump',
    model: 'RP20',
    series: 'EcoNet',
    year: 2020,
    tonnage: '2-5 Ton',
    seer: '20',
    manualUrl: 'https://www.rheem.com/products/heating-cooling/heat-pumps/rp20/',
  },

  // ========== GOODMAN ==========
  // Furnaces
  {
    id: 'goodman-gmvc96-2015',
    brand: 'Goodman',
    type: 'Furnace',
    model: 'GMVC96',
    year: 2015,
    btu: '60-120K',
    afue: '96%',
    manualUrl: 'https://www.goodmanmfg.com/products/heating/gas-furnaces/gmvc96',
  },
  {
    id: 'goodman-gmec96-2017',
    brand: 'Goodman',
    type: 'Furnace',
    model: 'GMEC96',
    year: 2017,
    btu: '40-120K',
    afue: '96%',
    manualUrl: 'https://www.goodmanmfg.com/products/heating/gas-furnaces/gmec96',
  },
  {
    id: 'goodman-gms80-2019',
    brand: 'Goodman',
    type: 'Furnace',
    model: 'GMS80',
    year: 2019,
    btu: '40-120K',
    afue: '80%',
    manualUrl: 'https://www.goodmanmfg.com/products/heating/gas-furnaces/gms80',
  },

  // AC Units
  {
    id: 'goodman-gsx16-2016',
    brand: 'Goodman',
    type: 'AC',
    model: 'GSX16',
    year: 2016,
    tonnage: '1.5-5 Ton',
    seer: '16',
    manualUrl: 'https://www.goodmanmfg.com/products/air-conditioners/gsx16',
  },
  {
    id: 'goodman-gsxc18-2018',
    brand: 'Goodman',
    type: 'AC',
    model: 'GSXC18',
    year: 2018,
    tonnage: '2-5 Ton',
    seer: '18',
    manualUrl: 'https://www.goodmanmfg.com/products/air-conditioners/gsxc18',
  },
  {
    id: 'goodman-gsx14-2020',
    brand: 'Goodman',
    type: 'AC',
    model: 'GSX14',
    year: 2020,
    tonnage: '1.5-5 Ton',
    seer: '14',
    manualUrl: 'https://www.goodmanmfg.com/products/air-conditioners/gsx14',
  },

  // Heat Pumps
  {
    id: 'goodman-gszc18-2017',
    brand: 'Goodman',
    type: 'Heat Pump',
    model: 'GSZC18',
    year: 2017,
    tonnage: '2-5 Ton',
    seer: '18',
    manualUrl: 'https://www.goodmanmfg.com/products/heat-pumps/gszc18',
  },
  {
    id: 'goodman-gsz14-2019',
    brand: 'Goodman',
    type: 'Heat Pump',
    model: 'GSZ14',
    year: 2019,
    tonnage: '1.5-5 Ton',
    seer: '15',
    manualUrl: 'https://www.goodmanmfg.com/products/heat-pumps/gsz14',
  },

  // ========== AMERICAN STANDARD ==========
  // Furnaces
  {
    id: 'amstan-s9v2-2015',
    brand: 'American Standard',
    type: 'Furnace',
    model: 'S9V2',
    series: 'Platinum',
    year: 2015,
    btu: '40-140K',
    afue: '96%',
    manualUrl: 'https://www.americanstandardair.com/products/furnaces/s9v2',
  },
  {
    id: 'amstan-s9x1-2017',
    brand: 'American Standard',
    type: 'Furnace',
    model: 'S9X1',
    series: 'Platinum',
    year: 2017,
    btu: '60-140K',
    afue: '98%',
    manualUrl: 'https://www.americanstandardair.com/products/furnaces/s9x1',
  },
  {
    id: 'amstan-s8x2-2020',
    brand: 'American Standard',
    type: 'Furnace',
    model: 'S8X2',
    series: 'Gold',
    year: 2020,
    btu: '40-120K',
    afue: '80%',
    manualUrl: 'https://www.americanstandardair.com/products/furnaces/s8x2',
  },

  // AC Units
  {
    id: 'amstan-4a7a6-2016',
    brand: 'American Standard',
    type: 'AC',
    model: '4A7A6',
    series: 'Platinum',
    year: 2016,
    tonnage: '2-5 Ton',
    seer: '20',
    manualUrl: 'https://www.americanstandardair.com/products/air-conditioners/4a7a6',
  },
  {
    id: 'amstan-4a6h6-2018',
    brand: 'American Standard',
    type: 'AC',
    model: '4A6H6',
    series: 'Gold',
    year: 2018,
    tonnage: '1.5-5 Ton',
    seer: '17',
    manualUrl: 'https://www.americanstandardair.com/products/air-conditioners/4a6h6',
  },

  // Heat Pumps
  {
    id: 'amstan-4a7m7-2019',
    brand: 'American Standard',
    type: 'Heat Pump',
    model: '4A7M7',
    series: 'Platinum',
    year: 2019,
    tonnage: '2-5 Ton',
    seer: '19',
    manualUrl: 'https://www.americanstandardair.com/products/heat-pumps/4a7m7',
  },

  // ========== TEMPSTAR ==========
  // Furnaces
  {
    id: 'tempstar-n95esn-2016',
    brand: 'Tempstar',
    type: 'Furnace',
    model: 'N95ESN',
    year: 2016,
    btu: '60-120K',
    afue: '95%',
    manualUrl: 'https://www.tempstar.com/products/heating/gas-furnaces/n95esn',
  },
  {
    id: 'tempstar-n96vsn-2018',
    brand: 'Tempstar',
    type: 'Furnace',
    model: 'N96VSN',
    year: 2018,
    btu: '40-120K',
    afue: '96%',
    manualUrl: 'https://www.tempstar.com/products/heating/gas-furnaces/n96vsn',
  },
  {
    id: 'tempstar-n80esn-2020',
    brand: 'Tempstar',
    type: 'Furnace',
    model: 'N80ESN',
    year: 2020,
    btu: '40-140K',
    afue: '80%',
    manualUrl: 'https://www.tempstar.com/products/heating/gas-furnaces/n80esn',
  },

  // AC Units
  {
    id: 'tempstar-nvh6-2017',
    brand: 'Tempstar',
    type: 'AC',
    model: 'NVH6',
    year: 2017,
    tonnage: '1.5-5 Ton',
    seer: '16',
    manualUrl: 'https://www.tempstar.com/products/air-conditioners/nvh6',
  },
  {
    id: 'tempstar-nvr4-2019',
    brand: 'Tempstar',
    type: 'AC',
    model: 'NVR4',
    year: 2019,
    tonnage: '1.5-5 Ton',
    seer: '14',
    manualUrl: 'https://www.tempstar.com/products/air-conditioners/nvr4',
  },

  // Heat Pumps
  {
    id: 'tempstar-nph6-2018',
    brand: 'Tempstar',
    type: 'Heat Pump',
    model: 'NPH6',
    year: 2018,
    tonnage: '2-5 Ton',
    seer: '16',
    manualUrl: 'https://www.tempstar.com/products/heat-pumps/nph6',
  },
  {
    id: 'tempstar-nps4-2020',
    brand: 'Tempstar',
    type: 'Heat Pump',
    model: 'NPS4',
    year: 2020,
    tonnage: '1.5-5 Ton',
    seer: '14',
    manualUrl: 'https://www.tempstar.com/products/heat-pumps/nps4',
  },

  // ========== DAIKIN ==========
  // Mini Splits
  {
    id: 'daikin-dx18tc-2016',
    brand: 'Daikin',
    type: 'Mini Split',
    model: 'DX18TC',
    year: 2016,
    tonnage: '1.5-3 Ton',
    seer: '18',
    manualUrl: 'https://www.daikincomfort.com/products/heating-cooling/ductless/dx18tc',
  },
  {
    id: 'daikin-dx20vc-2018',
    brand: 'Daikin',
    type: 'Mini Split',
    model: 'DX20VC',
    year: 2018,
    tonnage: '1-4 Ton',
    seer: '23',
    manualUrl: 'https://www.daikincomfort.com/products/heating-cooling/ductless/dx20vc',
  },
  {
    id: 'daikin-dx16tc-2020',
    brand: 'Daikin',
    type: 'Mini Split',
    model: 'DX16TC',
    year: 2020,
    tonnage: '1-3 Ton',
    seer: '17',
    manualUrl: 'https://www.daikincomfort.com/products/heating-cooling/ductless/dx16tc',
  },

  // AC Units
  {
    id: 'daikin-dx18c-2017',
    brand: 'Daikin',
    type: 'AC',
    model: 'DX18C',
    year: 2017,
    tonnage: '1.5-5 Ton',
    seer: '18',
    manualUrl: 'https://www.daikincomfort.com/products/heating-cooling/air-conditioners/dx18c',
  },

  // ========== MITSUBISHI ==========
  // Mini Splits
  {
    id: 'mitsubishi-msz-gl06na-2017',
    brand: 'Mitsubishi',
    type: 'Mini Split',
    model: 'MSZ-GL06NA',
    series: 'M-Series',
    year: 2017,
    tonnage: '0.5 Ton',
    seer: '23',
    manualUrl: 'https://www.mitsubishicomfort.com/products/indoor-units/wall-mounted/msz-gl',
  },
  {
    id: 'mitsubishi-msz-fh12na-2018',
    brand: 'Mitsubishi',
    type: 'Mini Split',
    model: 'MSZ-FH12NA',
    series: 'Hyper-Heating',
    year: 2018,
    tonnage: '1 Ton',
    seer: '33',
    manualUrl: 'https://www.mitsubishicomfort.com/products/indoor-units/wall-mounted/msz-fh',
  },
  {
    id: 'mitsubishi-msz-gl09na-2020',
    brand: 'Mitsubishi',
    type: 'Mini Split',
    model: 'MSZ-GL09NA',
    series: 'M-Series',
    year: 2020,
    tonnage: '0.75 Ton',
    seer: '24',
    manualUrl: 'https://www.mitsubishicomfort.com/products/indoor-units/wall-mounted/msz-gl',
  },

  // ========== YORK ==========
  // Furnaces
  {
    id: 'york-tm9v-2016',
    brand: 'York',
    type: 'Furnace',
    model: 'TM9V',
    series: 'Affinity',
    year: 2016,
    btu: '40-120K',
    afue: '96%',
    manualUrl: 'https://www.york.com/residential-equipment/heating-and-cooling/furnaces/tm9v',
  },
  {
    id: 'york-tm9e-2018',
    brand: 'York',
    type: 'Furnace',
    model: 'TM9E',
    series: 'Affinity',
    year: 2018,
    btu: '60-140K',
    afue: '95%',
    manualUrl: 'https://www.york.com/residential-equipment/heating-and-cooling/furnaces/tm9e',
  },

  // AC Units
  {
    id: 'york-ycjf-2017',
    brand: 'York',
    type: 'AC',
    model: 'YCJF',
    series: 'Affinity',
    year: 2017,
    tonnage: '1.5-5 Ton',
    seer: '16',
    manualUrl: 'https://www.york.com/residential-equipment/heating-and-cooling/air-conditioners/ycjf',
  },
  {
    id: 'york-ycd-2019',
    brand: 'York',
    type: 'AC',
    model: 'YCD',
    series: 'LX',
    year: 2019,
    tonnage: '1.5-5 Ton',
    seer: '14',
    manualUrl: 'https://www.york.com/residential-equipment/heating-and-cooling/air-conditioners/ycd',
  },

  // Heat Pumps
  {
    id: 'york-yhjf-2018',
    brand: 'York',
    type: 'Heat Pump',
    model: 'YHJF',
    series: 'Affinity',
    year: 2018,
    tonnage: '2-5 Ton',
    seer: '17',
    manualUrl: 'https://www.york.com/residential-equipment/heating-and-cooling/heat-pumps/yhjf',
  },

  // ========== BRYANT ==========
  // Furnaces
  {
    id: 'bryant-926t-2016',
    brand: 'Bryant',
    type: 'Furnace',
    model: '926T',
    series: 'Evolution',
    year: 2016,
    btu: '40-120K',
    afue: '96%',
    manualUrl: 'https://www.bryant.com/en/us/products/furnaces/926t/',
  },
  {
    id: 'bryant-987m-2018',
    brand: 'Bryant',
    type: 'Furnace',
    model: '987M',
    series: 'Evolution',
    year: 2018,
    btu: '60-140K',
    afue: '98%',
    manualUrl: 'https://www.bryant.com/en/us/products/furnaces/987m/',
  },

  // AC Units
  {
    id: 'bryant-189cnv-2017',
    brand: 'Bryant',
    type: 'AC',
    model: '189CNV',
    series: 'Evolution',
    year: 2017,
    tonnage: '2-5 Ton',
    seer: '20',
    manualUrl: 'https://www.bryant.com/en/us/products/air-conditioners/189cnv/',
  },
  {
    id: 'bryant-124a-2019',
    brand: 'Bryant',
    type: 'AC',
    model: '124A',
    series: 'Preferred',
    year: 2019,
    tonnage: '1.5-5 Ton',
    seer: '14',
    manualUrl: 'https://www.bryant.com/en/us/products/air-conditioners/124a/',
  },

  // Heat Pumps
  {
    id: 'bryant-280a-2018',
    brand: 'Bryant',
    type: 'Heat Pump',
    model: '280A',
    series: 'Evolution',
    year: 2018,
    tonnage: '2-5 Ton',
    seer: '20',
    manualUrl: 'https://www.bryant.com/en/us/products/heat-pumps/280a/',
  },
];

// Helper functions for efficient querying
export function getEquipmentByBrand(brand: string): EquipmentModel[] {
  return EQUIPMENT_DATABASE.filter(eq => eq.brand === brand);
}

export function getEquipmentByType(type: EquipmentModel['type']): EquipmentModel[] {
  return EQUIPMENT_DATABASE.filter(eq => eq.type === type);
}

export function getEquipmentByYear(year: number): EquipmentModel[] {
  return EQUIPMENT_DATABASE.filter(eq => eq.year === year);
}

export function getEquipmentByBrandAndType(brand: string, type: EquipmentModel['type']): EquipmentModel[] {
  return EQUIPMENT_DATABASE.filter(eq => eq.brand === brand && eq.type === type);
}

export function searchEquipment(query: string): EquipmentModel[] {
  const lowerQuery = query.toLowerCase();
  return EQUIPMENT_DATABASE.filter(eq =>
    eq.brand.toLowerCase().includes(lowerQuery) ||
    eq.model.toLowerCase().includes(lowerQuery) ||
    eq.type.toLowerCase().includes(lowerQuery) ||
    eq.series?.toLowerCase().includes(lowerQuery)
  );
}

// Get paginated results to avoid loading all data at once
export function getPaginatedEquipment(page: number = 1, pageSize: number = 20): {
  data: EquipmentModel[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
} {
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  const data = EQUIPMENT_DATABASE.slice(start, end);

  return {
    data,
    total: EQUIPMENT_DATABASE.length,
    page,
    pageSize,
    totalPages: Math.ceil(EQUIPMENT_DATABASE.length / pageSize),
  };
}
