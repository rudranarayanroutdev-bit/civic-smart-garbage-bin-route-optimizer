const url = "https://router.project-osrm.org/route/v1/driving/77.5946,12.9716;77.5925,12.9745;77.6005,12.9735;77.5946,12.9716?overview=full&geometries=geojson";

fetch(url)
  .then(res => res.json())
  .then(data => {
    console.log("OSRM Code:", data.code);
    if (data.routes && data.routes[0]) {
      console.log("Distance (m):", data.routes[0].distance);
      console.log("Coords count:", data.routes[0].geometry.coordinates.length);
      console.log("First 3:", data.routes[0].geometry.coordinates.slice(0, 3));
    }
  })
  .catch(err => {
    console.error("OSRM Fetch Error:", err.message);
  });
