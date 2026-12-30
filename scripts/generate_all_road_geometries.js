const fs = require('fs');

const LOCATIONS_CONFIG = {
  // Config 1: house_a .. house_e
  ae: {
    depot: { id: 'depot', lat: 12.97160, lon: 77.59460 },
    house_a: { id: 'house_a', lat: 12.97380, lon: 77.59580 },
    house_b: { id: 'house_b', lat: 12.97510, lon: 77.59840 },
    house_c: { id: 'house_c', lat: 12.97240, lon: 77.60010 },
    house_d: { id: 'house_d', lat: 12.96920, lon: 77.59800 },
    house_e: { id: 'house_e', lat: 12.96850, lon: 77.59420 }
  },
  // Config 2: house_1 .. house_5
  num: {
    depot: { id: 'depot', lat: 12.9716, lon: 77.5946 },
    house_1: { id: 'house_1', lat: 12.9745, lon: 77.5925 },
    house_2: { id: 'house_2', lat: 12.9762, lon: 77.5968 },
    house_3: { id: 'house_3', lat: 12.9735, lon: 77.6005 },
    house_4: { id: 'house_4', lat: 12.9688, lon: 77.5990 },
    house_5: { id: 'house_5', lat: 12.9675, lon: 77.5932 }
  }
};

const toursToFetch = [
  // A-E sets
  { cfg: 'ae', key: 'depot_house_c_depot', stops: ['depot', 'house_c', 'depot'] },
  { cfg: 'ae', key: 'depot_house_e_house_c_depot', stops: ['depot', 'house_e', 'house_c', 'depot'] },
  { cfg: 'ae', key: 'depot_house_c_house_e_depot', stops: ['depot', 'house_c', 'house_e', 'depot'] },
  { cfg: 'ae', key: 'depot_house_a_house_b_house_c_house_d_house_e_depot', stops: ['depot', 'house_a', 'house_b', 'house_c', 'house_d', 'house_e', 'depot'] },
  { cfg: 'ae', key: 'depot_house_a_depot', stops: ['depot', 'house_a', 'depot'] },
  { cfg: 'ae', key: 'depot_house_b_depot', stops: ['depot', 'house_b', 'depot'] },
  { cfg: 'ae', key: 'depot_house_d_depot', stops: ['depot', 'house_d', 'depot'] },
  { cfg: 'ae', key: 'depot_house_e_depot', stops: ['depot', 'house_e', 'depot'] },

  // 1-5 sets
  { cfg: 'num', key: 'depot_house_3_depot', stops: ['depot', 'house_3', 'depot'] },
  { cfg: 'num', key: 'depot_house_1_house_5_house_3_depot', stops: ['depot', 'house_1', 'house_5', 'house_3', 'depot'] },
  { cfg: 'num', key: 'depot_house_1_house_3_house_5_depot', stops: ['depot', 'house_1', 'house_3', 'house_5', 'depot'] },
  { cfg: 'num', key: 'depot_house_3_house_4_house_5_house_2_house_1_depot', stops: ['depot', 'house_3', 'house_4', 'house_5', 'house_2', 'house_1', 'depot'] },
  { cfg: 'num', key: 'depot_house_1_depot', stops: ['depot', 'house_1', 'depot'] },
  { cfg: 'num', key: 'depot_house_2_depot', stops: ['depot', 'house_2', 'depot'] },
  { cfg: 'num', key: 'depot_house_4_depot', stops: ['depot', 'house_4', 'depot'] },
  { cfg: 'num', key: 'depot_house_5_depot', stops: ['depot', 'house_5', 'depot'] }
];

async function main() {
  const masterCache = {};

  for (const t of toursToFetch) {
    const locMap = LOCATIONS_CONFIG[t.cfg];
    const coords = t.stops.map(id => `${locMap[id].lon},${locMap[id].lat}`).join(';');
    const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`;

    try {
      const res = await fetch(url);
      const data = await res.json();
      if (data.code === 'Ok' && data.routes && data.routes[0]) {
        const route = data.routes[0];
        const leafletCoords = route.geometry.coordinates.map(c => [
          Number(c[1].toFixed(6)),
          Number(c[0].toFixed(6))
        ]);
        const distKm = Number((route.distance / 1000).toFixed(2));
        masterCache[t.key] = {
          coordinates: leafletCoords,
          roadDistanceKm: distKm,
          isRealRoad: true
        };
        console.log(`[Success] ${t.key}: ${leafletCoords.length} pts, ${distKm} km`);
      }
    } catch (err) {
      console.warn(`[Warn] ${t.key}:`, err.message);
    }
  }

  // Also fetch 6x6 table for AE
  try {
    const coordsAE = ['depot', 'house_a', 'house_b', 'house_c', 'house_d', 'house_e']
      .map(id => `${LOCATIONS_CONFIG.ae[id].lon},${LOCATIONS_CONFIG.ae[id].lat}`).join(';');
    const res = await fetch(`https://router.project-osrm.org/table/v1/driving/${coordsAE}?annotations=distance`);
    const data = await res.json();
    if (data.code === 'Ok') {
      masterCache['table_ae_6'] = data.distances;
      console.log('[Success] Fetched table_ae_6 distance matrix');
    }
  } catch (e) {
    console.warn('Failed table_ae_6 fetch', e.message);
  }

  // Also fetch 6x6 table for Num
  try {
    const coordsNum = ['depot', 'house_1', 'house_2', 'house_3', 'house_4', 'house_5']
      .map(id => `${LOCATIONS_CONFIG.num[id].lon},${LOCATIONS_CONFIG.num[id].lat}`).join(';');
    const res = await fetch(`https://router.project-osrm.org/table/v1/driving/${coordsNum}?annotations=distance`);
    const data = await res.json();
    if (data.code === 'Ok') {
      masterCache['table_num_6'] = data.distances;
      console.log('[Success] Fetched table_num_6 distance matrix');
    }
  } catch (e) {
    console.warn('Failed table_num_6 fetch', e.message);
  }

  // 1. Write backend JSON
  fs.writeFileSync('backend/data/roadCache.json', JSON.stringify(masterCache, null, 2));

  // 2. Write frontend vanilla JS
  const frontendContent = `// Pre-cached real road geometry for standalone / offline operation\nwindow.PRECACHED_ROAD_DATA = ${JSON.stringify(masterCache, null, 2)};\n`;
  fs.writeFileSync('frontend/roadCache.js', frontendContent);

  // 3. Write React ES module
  const srcContent = `/** Pre-cached Real-Road Geometries from OSRM */\nexport const PRECACHED_ROAD_DATA = ${JSON.stringify(masterCache, null, 2)};\n`;
  fs.writeFileSync('src/services/routeCache.js', srcContent);

  console.log('All caches generated and saved successfully.');
}

main();
