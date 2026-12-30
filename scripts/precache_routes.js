const fs = require('fs');

const LOCATIONS = {
  depot: { id: 'depot', lat: 12.9716, lon: 77.5946 },
  house_1: { id: 'house_1', lat: 12.9745, lon: 77.5925 },
  house_2: { id: 'house_2', lat: 12.9762, lon: 77.5968 },
  house_3: { id: 'house_3', lat: 12.9735, lon: 77.6005 },
  house_4: { id: 'house_4', lat: 12.9688, lon: 77.5990 },
  house_5: { id: 'house_5', lat: 12.9675, lon: 77.5932 }
};

const pairs = [
  ['depot', 'house_3', 'depot'],
  ['depot', 'house_1', 'house_5', 'house_3', 'depot'],
  ['depot', 'house_1', 'house_3', 'house_5', 'depot'],
  ['depot', 'house_3', 'house_4', 'house_5', 'house_2', 'house_1', 'depot'],
  ['depot', 'house_1', 'depot'],
  ['depot', 'house_2', 'depot'],
  ['depot', 'house_4', 'depot'],
  ['depot', 'house_5', 'depot']
];

async function main() {
  const cache = {};
  for (const p of pairs) {
    const coords = p.map(id => `${LOCATIONS[id].lon},${LOCATIONS[id].lat}`).join(';');
    const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`;
    try {
      const res = await fetch(url);
      const data = await res.json();
      if (data.code === 'Ok' && data.routes && data.routes[0]) {
        const route = data.routes[0];
        const leafletCoords = route.geometry.coordinates.map(c => [Number(c[1].toFixed(6)), Number(c[0].toFixed(6))]);
        const distKm = Number((route.distance / 1000).toFixed(2));
        const key = p.join('_');
        cache[key] = {
          coordinates: leafletCoords,
          roadDistanceKm: distKm,
          isRealRoad: true
        };
        console.log(`Fetched ${key}: ${leafletCoords.length} road coordinates, ${distKm} km`);
      }
    } catch (e) {
      console.error(`Failed ${p.join('_')}`, e.message);
    }
  }

  // Pre-cached road distance matrix for all 6 locations (depot, h1, h2, h3, h4, h5)
  const allCoords = ['depot', 'house_1', 'house_2', 'house_3', 'house_4', 'house_5']
    .map(id => `${LOCATIONS[id].lon},${LOCATIONS[id].lat}`).join(';');
  try {
    const tableRes = await fetch(`https://router.project-osrm.org/table/v1/driving/${allCoords}?annotations=distance`);
    const tableData = await tableRes.json();
    if (tableData.code === 'Ok') {
      cache['table_all_6'] = tableData.distances;
      console.log('Fetched 6x6 road distance matrix');
    }
  } catch (e) {
    console.error('Failed table fetch', e.message);
  }

  const fileContent = `/**
 * Pre-cached Real-Road Geometries & Distance Matrix from OSRM
 * Ensures 100% reliable street routing even in offline college project reviews.
 */
export const PRECACHED_ROAD_DATA = ${JSON.stringify(cache, null, 2)};
`;
  fs.writeFileSync('src/services/routeCache.js', fileContent);
  console.log('Saved src/services/routeCache.js successfully');
}

main();
