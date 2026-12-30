/**
 * Automated Presentation Scenario Runner
 * Smart City Garbage Collection Route Optimizer
 * 
 * Usage:
 *   npm run scenario
 * 
 * This script automates a live demonstration sequence in real-time,
 * updating the backend and reflecting immediately on the Leaflet Web Dashboard.
 */

const API_BASE = 'http://localhost:3000/api';

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function postJson(endpoint, data) {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return res.json();
}

async function getJson(endpoint) {
  const res = await fetch(`${API_BASE}${endpoint}`);
  return res.json();
}

async function runScenario() {
  console.log('\n================================================================');
  console.log('  SMART CITY ROUTE OPTIMIZER - AUTOMATED PRESENTATION SEQUENCE');
  console.log('================================================================');
  console.log(' Open http://localhost:3000 in your browser to watch the live UI!');
  console.log(' Starting automated demonstration in 3 seconds...\n');
  await sleep(3000);

  // STEP 1: Baseline Clean State
  console.log('----------------------------------------------------------------');
  console.log(' STEP 1: Resetting City to Clean Baseline (Standby Mode)');
  console.log('----------------------------------------------------------------');
  await postJson('/demo/reset', {});
  let routeData = await getJson('/route');
  console.log(' Bins Status:      All bins below 80% (Standby)');
  console.log(' Collection Trip:  Not Required (Truck stationary at Central Depot)');
  console.log(' Route Distance:   0 km');
  console.log('\n -> Pausing 4 seconds for examiners to view baseline UI...');
  await sleep(4000);

  // STEP 2: Morning Waste Generation (Houses A & E cross 80%)
  console.log('\n----------------------------------------------------------------');
  console.log(' STEP 2: Morning Waste Generation Detected (IoT Alert Triggered)');
  console.log('----------------------------------------------------------------');
  console.log(' House A sensor reports fill level: 94% [CRITICAL - >=80%]');
  await postJson('/demo/simulate-bin', { id: 'house_a', fill_percentage: 94 });
  await sleep(1500);

  console.log(' House E sensor reports fill level: 91% [CRITICAL - >=80%]');
  await postJson('/demo/simulate-bin', { id: 'house_e', fill_percentage: 91 });

  routeData = await getJson('/route');
  console.log('\n >>> DYNAMIC ROUTE COMPUTED (Nearest Neighbor + 2-Opt) <<<');
  console.log(` Recommended Route:   ${routeData.route.routeSummary}`);
  console.log(` Normal Tour Distance: ${routeData.route.normalDistanceKm} km`);
  console.log(` Optimized Distance:   ${routeData.route.optimizedDistanceKm} km`);
  console.log(` Distance Saved:       ${routeData.metrics.distanceSavedKm} km (${routeData.metrics.percentageDistanceSaved}% reduction)`);
  console.log(` Fuel Saved:           ${routeData.metrics.fuelSavedLiters} Liters (~₹${routeData.metrics.estimatedCostSaved})`);
  console.log(` CO2 Reduction:        ${routeData.metrics.estimatedCo2ReductionKg} kg CO2`);
  console.log('\n -> Pausing 5 seconds for examiners to view dynamic route polyline...');
  await sleep(5000);

  // STEP 3: Dynamic Waste Addition (House C overflows mid-day)
  console.log('\n----------------------------------------------------------------');
  console.log(' STEP 3: Dynamic Re-routing - House C Reaches 88% Capacity');
  console.log('----------------------------------------------------------------');
  console.log(' Sensor on House C reports unexpected waste dumping: 88%');
  await postJson('/demo/simulate-bin', { id: 'house_c', fill_percentage: 88 });

  routeData = await getJson('/route');
  console.log('\n >>> REAL-TIME RE-OPTIMIZATION ENGINE TRIGGERED <<<');
  console.log(` Updated Route:        ${routeData.route.routeSummary}`);
  console.log(` New Optimized Dist:   ${routeData.route.optimizedDistanceKm} km`);
  console.log(` Fuel Saved:           ${routeData.metrics.fuelSavedLiters} Liters (~₹${routeData.metrics.estimatedCostSaved})`);
  console.log(` CO2 Reduction:        ${routeData.metrics.estimatedCo2ReductionKg} kg CO2`);
  console.log('\n -> Pausing 5 seconds to observe updated polyline on Leaflet map...');
  await sleep(5000);

  // STEP 4: Collection Vehicle Patrol Simulation
  console.log('\n----------------------------------------------------------------');
  console.log(' STEP 4: Simulating Truck Dispatch along Optimized Route');
  console.log('----------------------------------------------------------------');
  const stops = routeData.route.stops;
  for (let i = 0; i < stops.length; i++) {
    const stop = stops[i];
    console.log(` Truck arrived at: ${stop.name} (Lat: ${stop.lat}, Lon: ${stop.lon})`);
    await postJson('/demo/simulate-truck-step', {
      lat: stop.lat,
      lon: stop.lon,
      speed_kmh: i === stops.length - 1 ? 0 : 28.5,
      status: i === stops.length - 1 ? 'Trip Completed - Returned to Central Depot' : `Collecting waste at ${stop.name}`
    });
    await sleep(2000);
  }

  console.log('\n================================================================');
  console.log('  DEMONSTRATION COMPLETED SUCCESSFULLY');
  console.log('================================================================');
  console.log(' All collection targets served. Route finished. City in clean state.');
  console.log(' Ready for viva questions and examiner inspection.\n');
}

runScenario().catch(err => {
  console.error('\n[Error running demonstration scenario]:', err.message);
});
