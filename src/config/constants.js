/**
 * Project Constants & Hardware Specifications
 */

export const SENSOR_RULES = {
  NORMAL: {
    min: 0,
    max: 49.99,
    label: 'Normal',
    color: '#22c55e', // Green
    badgeClass: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
  },
  FILLING_UP: {
    min: 50,
    max: 79.99,
    label: 'Filling Up',
    color: '#f59e0b', // Amber
    badgeClass: 'bg-amber-500/10 text-amber-400 border-amber-500/20'
  },
  CRITICAL: {
    min: 80,
    max: 100,
    label: 'Collection Required',
    color: '#ef4444', // Red
    badgeClass: 'bg-rose-500/10 text-rose-400 border-rose-500/20'
  }
};

export const ARDUINO_SPEC = {
  baudRate: 9600,
  expectedPattern: /^DATA:(-?[0-9.]+),(-?[0-9.]+),(-?[0-9.]+),(-?[0-9.]+),(-?[0-9.]+)$/,
  pins: [
    { bin: 1, name: 'House 1', trigger: 2, echo: 3 },
    { bin: 2, name: 'House 2', trigger: 4, echo: 5 },
    { bin: 3, name: 'House 3', trigger: 6, echo: 7 },
    { bin: 4, name: 'House 4', trigger: 8, echo: 9 },
    { bin: 5, name: 'House 5', trigger: 10, echo: 11 }
  ]
};

export const DEFAULT_SETTINGS = {
  collectionThreshold: 80,   // % threshold above which collection is triggered
  emptyDistanceCm: 6.0,      // Default empty distance for 6 cm miniature dustbin (cm)
  fullDistanceCm: 2.0,       // Default full distance for 6 cm miniature dustbin (cm)
  binCalibrations: [
    { id: 'house_1', binNumber: 1, name: 'House 1', emptyDistanceCm: 6.0, fullDistanceCm: 2.0 },
    { id: 'house_2', binNumber: 2, name: 'House 2', emptyDistanceCm: 6.0, fullDistanceCm: 2.0 },
    { id: 'house_3', binNumber: 3, name: 'House 3', emptyDistanceCm: 6.0, fullDistanceCm: 2.0 },
    { id: 'house_4', binNumber: 4, name: 'House 4', emptyDistanceCm: 6.0, fullDistanceCm: 2.0 },
    { id: 'house_5', binNumber: 5, name: 'House 5', emptyDistanceCm: 6.0, fullDistanceCm: 2.0 }
  ],
  truckSpeedKmh: 25.0,       // Average municipal collection speed (km/h)
  collectionDurationMins: 3, // Time spent emptying each bin at household (minutes)
  fuelEfficiencyKmPerL: 8.5, // km per liter for municipal truck
  fuelPricePerL: 98.0,       // INR / Liter
  co2FactorKgPerL: 2.64,     // kg CO2 per liter diesel
  simulationSpeedMultiplier: 1.0,
  routingEngine: 'osrm'      // 'osrm' (real roads) or 'haversine' (direct)
};

export const PRESET_SCENARIOS = {
  ALL_NORMAL: {
    name: 'All Bins Normal',
    description: 'All 5 houses report low fill levels (under 45%). Standby mode.',
    readings: [15, 25, 35, 18, 22]
  },
  ONE_FULL: {
    name: 'Single Bin Full',
    description: 'House 3 reaches 85% capacity. Demonstrates point-to-point dispatch.',
    readings: [20, 30, 85, 25, 15]
  },
  MULTIPLE_FULL: {
    name: 'Multiple Bins Full',
    description: 'Houses 1, 3, and 5 exceed 80%. Demonstrates TSP route optimization.',
    readings: [92, 40, 85, 35, 88]
  },
  ALL_FULL: {
    name: 'Peak Waste Load (All Bins Full)',
    description: 'All 5 houses exceed threshold. Demonstrates full collection loop.',
    readings: [88, 92, 85, 95, 90]
  }
};
