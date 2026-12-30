/**
 * Geographic and Route Distance Calculations
 */

/**
 * Calculate Great-Circle Distance between two coordinates using the Haversine formula
 * @param {number} lat1 
 * @param {number} lon1 
 * @param {number} lat2 
 * @param {number} lon2 
 * @returns {number} Distance in kilometers
 */
export function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
  if (lat1 === lat2 && lon1 === lon2) return 0;
  
  const R = 6371; // Earth's mean radius in km
  const toRad = (deg) => (deg * Math.PI) / 180;
  
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(3));
}

/**
 * Calculate total distance of an ordered route array
 * @param {Array<{lat: number, lon: number}>} stops 
 * @returns {number} Total distance in km
 */
export function calculateTotalRouteDistance(stops) {
  if (!stops || stops.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < stops.length - 1; i++) {
    total += calculateHaversineDistance(
      stops[i].lat,
      stops[i].lon,
      stops[i + 1].lat,
      stops[i + 1].lon
    );
  }
  return Number(total.toFixed(2));
}

/**
 * Calculate Euclidean 2D distance for schematic canvas coordinates
 */
export function calculateSchematicDistance(p1, p2) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Estimate driving, collection, and total trip duration
 * @param {number} distanceKm - Route distance in km
 * @param {number} collectionStopsCount - Number of house bins emptied
 * @param {number} truckSpeedKmh - Average truck travel speed
 * @param {number} collectionDurationMins - Minutes per bin collection
 * @returns {object} Formatted time metrics
 */
export function estimateTripTimes(
  distanceKm,
  collectionStopsCount,
  truckSpeedKmh = 25,
  collectionDurationMins = 3
) {
  const speed = Math.max(5, truckSpeedKmh);
  const drivingMinutes = Math.round((distanceKm / speed) * 60);
  const collectionMinutes = collectionStopsCount * collectionDurationMins;
  const totalMinutes = drivingMinutes + collectionMinutes;

  return {
    drivingMinutes,
    collectionMinutes,
    totalMinutes,
    formattedDriving: `${drivingMinutes} min`,
    formattedCollection: `${collectionMinutes} min`,
    formattedTotal: totalMinutes >= 60
      ? `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m`
      : `${totalMinutes} min`
  };
}

/**
 * Calculate environmental and financial savings comparing static baseline vs optimized route
 */
export function calculateSavingsMetrics(
  normalDistKm,
  optimizedDistKm,
  fuelEfficiencyKmPerL = 8.5,
  fuelPricePerL = 98.0,
  co2FactorKgPerL = 2.64
) {
  const distanceSavedKm = Math.max(0, Number((normalDistKm - optimizedDistKm).toFixed(2)));
  const percentageSaved = normalDistKm > 0
    ? Number(((distanceSavedKm / normalDistKm) * 100).toFixed(1))
    : 0;

  const normalFuelL = normalDistKm / fuelEfficiencyKmPerL;
  const optimizedFuelL = optimizedDistKm / fuelEfficiencyKmPerL;
  const fuelSavedLiters = Math.max(0, Number((normalFuelL - optimizedFuelL).toFixed(2)));

  const moneySavedInr = Math.round(fuelSavedLiters * fuelPricePerL);
  const co2ReductionKg = Number((fuelSavedLiters * co2FactorKgPerL).toFixed(2));

  return {
    distanceSavedKm,
    percentageSaved,
    fuelSavedLiters,
    moneySavedInr,
    co2ReductionKg
  };
}
