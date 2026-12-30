import React, { useState } from 'react';
import { 
  Truck, 
  MapPin, 
  Radio, 
  Play, 
  Pause, 
  RotateCcw, 
  Layers, 
  Navigation,
  CheckCircle,
  Clock,
  Sparkles
} from 'lucide-react';
import GeographicMap from '../components/map/GeographicMap';
import SchematicMap from '../components/map/SchematicMap';
import TruckStatusCard from '../components/tracking/TruckStatusCard';

export default function TruckTrackingPage({
  locations,
  bins,
  routePlan,
  truckPosition,
  visitedStopIds,
  simulationState,
  onStartSim,
  onPauseSim,
  onResumeSim,
  onResetSim,
  onSpeedChange,
  gpsState,
  trackingMode,
  setTrackingMode
}) {
  const [mapMode, setMapMode] = useState('geo'); // 'geo' | 'schematic'

  const stops = routePlan?.stops || [];
  const requiresCollection = routePlan && routePlan.requiresCollection;

  return (
    <div className="space-y-6">
      
      {/* Top Banner & Mode Switches */}
      <div className="p-4 lg:p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-400 flex items-center justify-center font-bold">
            <Truck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <span>Collection Vehicle Telemetry & Tracking</span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                trackingMode === 'hardware_gps'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
              }`}>
                {trackingMode === 'hardware_gps' ? 'Mode A: Real GPS Tracking' : 'Mode B: Simulated Movement'}
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Dual-mode position tracking on Geographic (Leaflet) and Tabletop Schematic maps
            </p>
          </div>
        </div>

        {/* Mode Selector Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          
          {/* Tracking Mode Switch */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800 text-xs">
            <button
              onClick={() => setTrackingMode('simulation')}
              className={`px-3 py-1.5 rounded-lg font-medium transition ${
                trackingMode === 'simulation'
                  ? 'bg-blue-600 text-white shadow-sm font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Simulated Mode
            </button>
            <button
              onClick={() => setTrackingMode('hardware_gps')}
              className={`px-3 py-1.5 rounded-lg font-medium transition ${
                trackingMode === 'hardware_gps'
                  ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Hardware GPS (NEO-6M)
            </button>
          </div>

          {/* Map View Toggle */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800 text-xs">
            <button
              onClick={() => setMapMode('geo')}
              className={`px-3 py-1.5 rounded-lg font-medium transition ${
                mapMode === 'geo'
                  ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              GIS Map
            </button>
            <button
              onClick={() => setMapMode('schematic')}
              className={`px-3 py-1.5 rounded-lg font-medium transition ${
                mapMode === 'schematic'
                  ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Schematic 2D
            </button>
          </div>

        </div>
      </div>

      {/* Main Grid: Live Map (Left) and Truck Status / Waypoint Checklist (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left (2 Cols): Map */}
        <div className="lg:col-span-2 space-y-3">
          <div className="relative">
            {mapMode === 'geo' ? (
              <GeographicMap
                locations={locations}
                bins={bins}
                routePlan={routePlan}
                truckPosition={truckPosition}
                visitedStopIds={visitedStopIds}
                isSimulatedTruck={trackingMode === 'simulation'}
                height="540px"
              />
            ) : (
              <SchematicMap
                locations={locations}
                bins={bins}
                routePlan={routePlan}
                truckPosition={truckPosition}
                visitedStopIds={visitedStopIds}
                isSimulatedTruck={trackingMode === 'simulation'}
                height="540px"
              />
            )}
          </div>
        </div>

        {/* Right (1 Col): Truck Telemetry & Stop Checklist */}
        <div className="space-y-4">
          
          {/* Truck Status & Controls Card */}
          <TruckStatusCard
            trackingMode={trackingMode}
            simulationState={simulationState}
            onStartSim={onStartSim}
            onPauseSim={onPauseSim}
            onResumeSim={onResumeSim}
            onResetSim={onResetSim}
            onSpeedChange={onSpeedChange}
            gpsState={gpsState}
          />

          {/* Route Stops Checklist Card */}
          <div className="p-4 lg:p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white flex items-center gap-1.5">
                <Navigation className="w-3.5 h-3.5 text-emerald-400" />
                <span>Collection Mission Checklist:</span>
              </span>
              <span className="font-mono text-slate-400">
                {visitedStopIds.length} / {stops.length} Visited
              </span>
            </div>

            {!requiresCollection ? (
              <div className="p-4 rounded-xl bg-slate-950 text-center text-xs text-slate-400">
                No active trip required. Standby at Depot.
              </div>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1 text-xs">
                {stops.map((stop, idx) => {
                  const isVisited = visitedStopIds.includes(stop.id);
                  const isCollecting = simulationState?.collectingStop?.id === stop.id;
                  const isCurrent = simulationState?.currentStop?.id === stop.id;

                  return (
                    <div
                      key={`stop-${stop.id}-${idx}`}
                      className={`flex items-center justify-between p-2.5 rounded-xl border transition ${
                        isCollecting
                          ? 'bg-amber-500/20 border-amber-500/50 text-amber-200 font-bold animate-pulse'
                          : isCurrent
                            ? 'bg-orange-500/10 border-orange-500/40 text-orange-300 font-bold'
                            : isVisited
                              ? 'bg-emerald-950/20 border-emerald-500/20 text-slate-400 line-through'
                              : 'bg-slate-950 border-slate-800 text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                          isVisited ? 'bg-emerald-500 text-white' : 'bg-slate-800 text-slate-400'
                        }`}>
                          {isVisited ? '✓' : idx + 1}
                        </span>
                        <span>{stop.name}</span>
                      </div>

                      <span className="text-[10px] font-semibold">
                        {isCollecting ? 'Emptying Waste...' : isCurrent ? 'Current Stop' : isVisited ? 'Collected ✓' : 'Pending'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
