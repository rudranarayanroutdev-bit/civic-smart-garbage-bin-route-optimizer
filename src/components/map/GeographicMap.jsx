import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function GeographicMap({
  locations,
  bins,
  routePlan,
  truckPosition,
  visitedStopIds = [],
  isSimulatedTruck = true,
  height = '500px'
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef({ depot: null, houses: {}, truck: null });
  const polylineRef = useRef(null);
  const polylineCasingRef = useRef(null);
  const [tileError, setTileError] = useState(false);

  // 1. Initialize Leaflet Map Instance
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const center = [locations.depot.lat, locations.depot.lon];
      const map = L.map(mapContainerRef.current, {
        center,
        zoom: 15,
        attributionControl: false
      });

      // Add OpenStreetMap Tile Layer
      const tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19
      });

      tiles.on('tileerror', () => {
        setTileError(true);
      });

      tiles.addTo(map);
      mapInstanceRef.current = map;

      setTimeout(() => {
        map.invalidateSize();
      }, 300);
    }
  }, [locations]);

  // 2. Static Layers: Depot, House Markers & Road Polyline
  // (Separated from truckPosition so Leaflet doesn't thrash layers on every animation frame)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const depot = locations.depot;
    const houses = locations.houses;

    // A. Depot Marker
    if (!markersRef.current.depot) {
      const depotIcon = L.divIcon({
        className: 'custom-leaflet-pin',
        html: `<div style="background-color: #2563eb; width: 34px; height: 34px; border-radius: 8px; border: 2px solid #ffffff; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.4); color: white; font-size: 16px;">🏢</div>`,
        iconSize: [34, 34],
        iconAnchor: [17, 17]
      });
      markersRef.current.depot = L.marker([depot.lat, depot.lon], { icon: depotIcon })
        .addTo(map)
        .bindPopup(`<strong>${depot.name}</strong><br><span style="font-size: 11px; color: #64748b;">${depot.address}</span>`);
    }

    // B. House Markers
    houses.forEach((house) => {
      const binData = bins.find(b => b.id === house.id) || { fillPercentage: 20 };
      const fill = binData.fillPercentage;
      const hasSensorError = binData.sensorError === true;
      const isVisited = visitedStopIds.includes(house.id);
      const isCritical = !hasSensorError && fill > 80;
      const isFilling = !hasSensorError && fill >= 50 && fill <= 80;

      let color = '#22c55e';
      let statusText = 'Normal';

      if (hasSensorError) {
        color = '#f59e0b';
        statusText = 'Sensor Error';
      } else if (isVisited) {
        color = '#006400';
        statusText = 'Collected ✓';
      } else if (isCritical) {
        color = '#ef4444';
        statusText = 'Collection Pending (>80%)';
      } else if (isFilling) {
        color = '#f59e0b';
        statusText = 'Filling Up (50–80%)';
      }

      const pinHtml = `
        <div style="position: relative; width: 34px; height: 34px;">
          ${isCritical && !isVisited ? '<div style="position: absolute; inset: -4px; border-radius: 9999px; background: rgba(239, 68, 68, 0.45); animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>' : ''}
          <div style="position: relative; width: 34px; height: 34px; border-radius: 9999px; background-color: ${color}; border: 2.5px solid #ffffff; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: ${isVisited ? '17px' : '11px'}; color: #ffffff; box-shadow: ${isVisited ? '0 4px 12px rgba(0, 100, 0, 0.6)' : '0 4px 10px rgba(0,0,0,0.35)'}; line-height: 1; text-align: center;">
            ${isVisited ? '✓' : hasSensorError ? '!' : `H${house.binNumber}`}
          </div>
        </div>
      `;

      const houseIcon = L.divIcon({
        className: 'custom-leaflet-pin',
        html: pinHtml,
        iconSize: [34, 34],
        iconAnchor: [17, 17]
      });

      const popupContent = `
        <div style="font-family: sans-serif; min-width: 140px;">
          <strong style="color: ${color}; font-size: 13px;">${house.name}</strong><br>
          <span style="font-size: 11px; color: #64748b;">${house.address}</span><br>
          <div style="margin-top: 6px; padding: 5px; background: #f8fafc; border-radius: 6px; font-size: 12px; color: #1e293b;">
            <strong>Fill Level:</strong> ${hasSensorError ? 'Sensor Error' : fill + '%'}<br>
            <strong>Status:</strong> <span style="font-weight: bold; color: ${color};">${statusText}</span>
          </div>
        </div>
      `;

      if (!markersRef.current.houses[house.id]) {
        markersRef.current.houses[house.id] = L.marker([house.lat, house.lon], { icon: houseIcon })
          .addTo(map)
          .bindPopup(popupContent);
      } else {
        markersRef.current.houses[house.id].setIcon(houseIcon);
        markersRef.current.houses[house.id].setPopupContent(popupContent);
      }
    });

    // C. Planned Road Route Polyline
    if (polylineRef.current) {
      map.removeLayer(polylineRef.current);
      polylineRef.current = null;
    }
    if (polylineCasingRef.current) {
      map.removeLayer(polylineCasingRef.current);
      polylineCasingRef.current = null;
    }

    if (
      routePlan &&
      routePlan.requiresCollection &&
      routePlan.isRealRoadRouting &&
      routePlan.routeCoordinates &&
      routePlan.routeCoordinates.length > 1
    ) {
      // Outer dark-blue casing for road contrast
      polylineCasingRef.current = L.polyline(routePlan.routeCoordinates, {
        color: '#0369a1',
        weight: 8,
        opacity: 0.65,
        lineCap: 'round',
        lineJoin: 'round'
      }).addTo(map);

      // Inner navigation road line
      polylineRef.current = L.polyline(routePlan.routeCoordinates, {
        color: '#38bdf8',
        weight: 5,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round'
      }).addTo(map);
    }
  }, [locations, bins, routePlan, visitedStopIds]);

  // 3. Dynamic Truck Marker & Directional Rotation
  // (Runs smoothly on every animation tick without touching the polyline or house markers)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const depot = locations.depot;
    const truckCoord = truckPosition || { lat: depot.lat, lon: depot.lon };
    const heading = typeof truckPosition?.heading === 'number' ? truckPosition.heading : 0;

    const truckLabel = isSimulatedTruck
      ? '🔵 SIMULATION MODE — Following OSRM Road Route'
      : '🟢 Live NEO-6M GPS Telemetry';
    const truckBorderColor = isSimulatedTruck ? '#38bdf8' : '#10b981';

    const truckIcon = L.divIcon({
      className: 'custom-leaflet-truck-pin',
      html: `
        <div style="position: relative; width: 42px; height: 42px; display: flex; align-items: center; justify-content: center;">
          <div style="transform: rotate(${heading}deg); transition: transform 0.08s ease-out; background-color: #f97316; width: 38px; height: 38px; border-radius: 9999px; border: 3px solid ${truckBorderColor}; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 14px rgba(249, 115, 22, 0.7); font-size: 19px;">
            🚚
          </div>
        </div>
      `,
      iconSize: [42, 42],
      iconAnchor: [21, 21]
    });

    if (!markersRef.current.truck) {
      markersRef.current.truck = L.marker([truckCoord.lat, truckCoord.lon], { icon: truckIcon, zIndexOffset: 1000 })
        .addTo(map)
        .bindPopup(`<strong>Garbage Collection Truck</strong><br><span style="font-size: 11px;">${truckLabel}</span>`);
    } else {
      markersRef.current.truck.setLatLng([truckCoord.lat, truckCoord.lon]);
      markersRef.current.truck.setIcon(truckIcon);
    }
  }, [truckPosition, isSimulatedTruck, locations.depot]);

  const hasCollection = routePlan && routePlan.requiresCollection;
  const isRealRoad = routePlan && routePlan.isRealRoadRouting;
  const routeError = routePlan?.errorMessage;

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950" style={{ height }}>
      {/* Map View */}
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Top Left: Tracking Mode Badge */}
      <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5 pointer-events-none">
        {isSimulatedTruck ? (
          <div className="bg-blue-950/90 text-blue-200 border border-blue-500/40 px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 shadow-lg backdrop-blur-sm pointer-events-auto">
            <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse inline-block" />
            SIMULATION MODE — Truck following planned road route
          </div>
        ) : (
          <div className="bg-emerald-950/90 text-emerald-200 border border-emerald-500/40 px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 shadow-lg backdrop-blur-sm pointer-events-auto">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse inline-block" />
            LIVE GPS MODE — NEO-6M Hardware Tracking Active
          </div>
        )}

        {/* Real Road Navigation Status Badge */}
        {hasCollection && isRealRoad && (
          <div className="bg-sky-950/90 text-sky-200 border border-sky-500/40 px-3 py-1 rounded-xl text-[11px] font-medium flex items-center gap-1.5 shadow-md backdrop-blur-sm w-fit pointer-events-auto">
            <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span>Street Navigation Active (OSRM Road Network)</span>
          </div>
        )}
      </div>

      {/* Top Right: Routing Warning if OSRM is offline */}
      {hasCollection && !isRealRoad && (
        <div className="absolute top-3 right-3 z-10 bg-amber-950/95 text-amber-200 border border-amber-500/50 p-2.5 rounded-xl text-xs flex items-center gap-2 shadow-lg backdrop-blur-sm max-w-sm">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            {routeError || 'OSRM street routing service is currently unavailable. Straight-line routes across buildings are disabled.'}
          </span>
        </div>
      )}

      {/* Tile Loading Warning Fallback */}
      {tileError && (
        <div className="absolute bottom-3 left-3 z-10 bg-amber-950/90 text-amber-200 border border-amber-500/40 p-2 rounded-xl text-xs flex items-center gap-2 shadow-lg backdrop-blur-sm">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>Map tiles loading slowly. Check network connection.</span>
        </div>
      )}

      {/* Floating Map Legend */}
      <div className="absolute bottom-3 right-3 z-10 bg-slate-900/90 backdrop-blur-md border border-slate-800 p-2.5 rounded-xl text-xs text-slate-300 shadow-xl space-y-1.5 hidden sm:block">
        <div className="font-semibold text-[11px] uppercase tracking-wider text-slate-400">Map Legend</div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded bg-blue-600 border border-white" />
          <span>Municipal Depot</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-[#22c55e] border border-white" />
          <span>Normal Bin (Light Green)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-[#ef4444] border border-white" />
          <span>Collection Required (Red, &gt;80%)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded-full bg-[#006400] text-white font-black flex items-center justify-center text-[11px] border border-white shadow-sm leading-none">✓</span>
          <span>Completed Collection (Dark Green ✓)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded-full bg-[#f97316] border border-white flex items-center justify-center text-[9px] shadow-sm">🚚</span>
          <span>Moving Truck (Orange)</span>
        </div>
        <div className="flex items-center gap-2 pt-1 border-t border-slate-700">
          <span className="w-8 h-1 bg-sky-400 rounded-full" />
          <span>Real Road Route (OSRM)</span>
        </div>
      </div>
    </div>
  );
}
