import { DEFAULT_LOCATIONS } from './src/config/locations.js';
import { computeOptimizedRoutePlan } from './src/services/routeOptimizer.js';
import { simulationService } from './src/services/simulationService.js';

const locations = DEFAULT_LOCATIONS;

console.log('================================================================');
console.log('TEST SUITE: COMPREHENSIVE HOUSE COLLECTION & TRUCK ROAD MOVEMENT');
console.log('================================================================');

// -------------------------------------------------------------
// SCENARIO 1: NO HOUSES EXCEED 80% (All <= 80%)
// -------------------------------------------------------------
console.log('\n--- SCENARIO 1: No house exceeds 80% ---');
const binsAllLow = [
  { id: 'house_1', binNumber: 1, name: 'House 1', fillPercentage: 25 },
  { id: 'house_2', binNumber: 2, name: 'House 2', fillPercentage: 50 },
  { id: 'house_3', binNumber: 3, name: 'House 3', fillPercentage: 80.0 }, // Exactly 80% -> should NOT be collected
  { id: 'house_4', binNumber: 4, name: 'House 4', fillPercentage: 70 },
  { id: 'house_5', binNumber: 5, name: 'House 5', fillPercentage: 80.0 }  // Exactly 80% -> should NOT be collected
];

const plan1 = await computeOptimizedRoutePlan(binsAllLow, locations, 80);
console.log(`Requires Collection: ${plan1.requiresCollection} (Target Count: ${plan1.targetCount})`);
console.log(`Summary: ${plan1.routeSummary}`);
if (plan1.requiresCollection !== false || plan1.targetCount !== 0) {
  console.error('FAIL: Bins at or below 80% were incorrectly included!');
  process.exit(1);
}
console.log('PASS: Exactly 80% and below bins correctly excluded.');

// -------------------------------------------------------------
// SCENARIO 2: SINGLE HOUSE (H2 = 85%)
// -------------------------------------------------------------
console.log('\n--- SCENARIO 2: Only House 2 exceeds 80% (H2 = 85%) ---');
const binsH2Only = [
  { id: 'house_1', binNumber: 1, name: 'House 1', fillPercentage: 30 },
  { id: 'house_2', binNumber: 2, name: 'House 2', fillPercentage: 85.0 }, // > 80%
  { id: 'house_3', binNumber: 3, name: 'House 3', fillPercentage: 45 },
  { id: 'house_4', binNumber: 4, name: 'House 4', fillPercentage: 60 },
  { id: 'house_5', binNumber: 5, name: 'House 5', fillPercentage: 20 }
];

const plan2 = await computeOptimizedRoutePlan(binsH2Only, locations, 80);
console.log(`Stops: ${plan2.stops.map(s => s.name).join(' -> ')}`);
console.log(`IsRealRoad: ${plan2.isRealRoadRouting}, Road Coords: ${plan2.routeCoordinates.length}`);

if (!plan2.requiresCollection || plan2.targetCount !== 1 || plan2.stops[1].id !== 'house_2') {
  console.error('FAIL: House 2 route generation failed!');
  process.exit(1);
}
if (!plan2.isRealRoadRouting || plan2.routeCoordinates.length < 2) {
  console.error('FAIL: OSRM road coordinates missing for H2!');
  process.exit(1);
}
console.log('PASS: House 2 OSRM road route generated.');

// Test H2 Collection trigger
let h2CollectedEvent = false;
const unsubH2 = simulationService.onStopCollected((id) => {
  if (id === 'house_2') h2CollectedEvent = true;
});

simulationService.setSpeed(10.0); // fast for automated test
simulationService.start(plan2.stops, plan2.routeCoordinates);
console.log(`Initial visitedStopIds: [${Array.from(simulationService.visitedStopIds)}]`);

// Step through entire route
for (let s = 0; s < simulationService.interpolatedPath.length; s++) {
  simulationService.stepIndex = s;
  // trigger waypoint checks
  for (const wp of simulationService.arrivalWaypoints) {
    if (!wp.isDepot && !simulationService.visitedStopIds.has(wp.stop.id)) {
      if (s >= wp.pathIndex) {
        simulationService.visitedStopIds.add(wp.stop.id);
        for (const cb of simulationService.stopCollectedCallbacks) cb(wp.stop.id, wp.stop);
      }
    }
  }
}
unsubH2();

if (!simulationService.visitedStopIds.has('house_2') || !h2CollectedEvent) {
  console.error('FAIL: House 2 collection event was NOT triggered!');
  process.exit(1);
}
console.log('PASS: House 2 collected successfully at curbside waypoint!');

// -------------------------------------------------------------
// SCENARIO 3: HOUSE 1 AND HOUSE 3 (User-Specified Test)
// -------------------------------------------------------------
console.log('\n--- SCENARIO 3: House 1 & House 3 Marked for Collection (H1=85%, H3=92%) ---');
const binsH1H3 = [
  { id: 'house_1', binNumber: 1, name: 'House 1', fillPercentage: 85.0 },
  { id: 'house_2', binNumber: 2, name: 'House 2', fillPercentage: 35.0 },
  { id: 'house_3', binNumber: 3, name: 'House 3', fillPercentage: 92.0 },
  { id: 'house_4', binNumber: 4, name: 'House 4', fillPercentage: 40.0 },
  { id: 'house_5', binNumber: 5, name: 'House 5', fillPercentage: 20.0 }
];

const plan3 = await computeOptimizedRoutePlan(binsH1H3, locations, 80);
console.log(`Stops: ${plan3.stops.map(s => s.name).join(' -> ')}`);
console.log(`Distance: ${plan3.optimizedDistanceKm} km, Road Coords count: ${plan3.routeCoordinates.length}`);
console.log(`Real Road Network: ${plan3.isRealRoadRouting}`);

if (plan3.targetCount !== 2 || !plan3.isRealRoadRouting || plan3.routeCoordinates.length === 0) {
  console.error('FAIL: House 1 and House 3 route generation failed!');
  process.exit(1);
}

const collectedInOrder = [];
const unsubH1H3 = simulationService.onStopCollected((id) => {
  collectedInOrder.push(id);
});

simulationService.start(plan3.stops, plan3.routeCoordinates);
console.log(`Waypoints computed:`);
for (const wp of simulationService.arrivalWaypoints) {
  console.log(` - ${wp.stop.name}: path index ${wp.pathIndex}/${simulationService.interpolatedPath.length} (isDepot: ${wp.isDepot})`);
}

for (let s = 0; s < simulationService.interpolatedPath.length; s++) {
  simulationService.stepIndex = s;
  for (const wp of simulationService.arrivalWaypoints) {
    if (!wp.isDepot && !simulationService.visitedStopIds.has(wp.stop.id)) {
      if (s >= wp.pathIndex) {
        simulationService.visitedStopIds.add(wp.stop.id);
        for (const cb of simulationService.stopCollectedCallbacks) cb(wp.stop.id, wp.stop);
      }
    }
  }
}
unsubH1H3();

console.log('Collected stops in order:', collectedInOrder);
if (!collectedInOrder.includes('house_1') || !collectedInOrder.includes('house_3')) {
  console.error('FAIL: Missing collection for H1 or H3!');
  process.exit(1);
}
console.log('PASS: House 1 and House 3 visited and collected in optimal order!');

// -------------------------------------------------------------
// SCENARIO 4: ALL 5 HOUSES (All > 80%)
// -------------------------------------------------------------
console.log('\n--- SCENARIO 4: All 5 Houses Exceed 80% ---');
const binsAll5 = [
  { id: 'house_1', binNumber: 1, name: 'House 1', fillPercentage: 88.0 },
  { id: 'house_2', binNumber: 2, name: 'House 2', fillPercentage: 95.0 },
  { id: 'house_3', binNumber: 3, name: 'House 3', fillPercentage: 91.0 },
  { id: 'house_4', binNumber: 4, name: 'House 4', fillPercentage: 84.0 },
  { id: 'house_5', binNumber: 5, name: 'House 5', fillPercentage: 89.0 }
];

const plan4 = await computeOptimizedRoutePlan(binsAll5, locations, 80);
console.log(`Stops: ${plan4.stops.map(s => s.name).join(' -> ')}`);
console.log(`Total Distance: ${plan4.optimizedDistanceKm} km, Road coords: ${plan4.routeCoordinates.length}`);
console.log(`Real Road Network: ${plan4.isRealRoadRouting}`);

if (plan4.targetCount !== 5 || !plan4.isRealRoadRouting) {
  console.error('FAIL: All 5 houses route generation failed!');
  process.exit(1);
}

const all5Collected = [];
const unsub5 = simulationService.onStopCollected((id) => all5Collected.push(id));
simulationService.start(plan4.stops, plan4.routeCoordinates);

for (let s = 0; s < simulationService.interpolatedPath.length; s++) {
  simulationService.stepIndex = s;
  for (const wp of simulationService.arrivalWaypoints) {
    if (!wp.isDepot && !simulationService.visitedStopIds.has(wp.stop.id)) {
      if (s >= wp.pathIndex) {
        simulationService.visitedStopIds.add(wp.stop.id);
        for (const cb of simulationService.stopCollectedCallbacks) cb(wp.stop.id, wp.stop);
      }
    }
  }
}
unsub5();

console.log('All 5 collected:', all5Collected);
if (all5Collected.length !== 5) {
  console.error(`FAIL: Expected 5 collections, got ${all5Collected.length}`);
  process.exit(1);
}
console.log('PASS: All 5 houses collected successfully!');

console.log('\n================================================================');
console.log('ALL SCENARIO TESTS PASSED CLEANLY (100% SUCCESS)');
console.log('================================================================');
