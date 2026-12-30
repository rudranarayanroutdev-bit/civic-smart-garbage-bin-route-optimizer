import React, { useState } from 'react';
import { 
  Trash2, 
  AlertTriangle, 
  Activity, 
  Route, 
  Truck, 
  ArrowRight, 
  MapPin, 
  Leaf,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Navigation
} from 'lucide-react';
import StatCard from '../components/common/StatCard';
import BinCard from '../components/bins/BinCard';
import NotificationPanel from '../components/bins/NotificationPanel';
import GeographicMap from '../components/map/GeographicMap';
import SchematicMap from '../components/map/SchematicMap';

export default function OverviewPage({
  bins,
  routePlan,
  locations,
  truckPosition,
  visitedStopIds = [],
  tripTimes,
  savings,
  isSerialConnected,
  trackingMode = 'simulation',
  simulationState,
  onStartSim,
  onPauseSim,
  onResumeSim,
  onResetSim,
  onSpeedChange,
  setActiveTab
}) {
  const [mapMode, setMapMode] = useState('geo'); // 'geo' | 'schematic'

  // Summary Metrics (Strictly > 80% per core project rule)
  const totalBins = bins.length;
  const criticalBins = bins.filter(b => !b.sensorError && b.fillPercentage > 80);
  const avgFill = Math.round(
    bins.reduce((acc, b) => acc + (b.fillPercentage || 0), 0) / (totalBins || 1)
  );
  const routeDist = routePlan && routePlan.requiresCollection
    ? `${routePlan.optimizedDistanceKm} km`
    : '0 km (Standby)';

  const isSim = trackingMode === 'simulation';
  const isRunning = simulationState?.status === 'running';
  const isPaused = simulationState?.status === 'paused';
  const isCompleted = simulationState?.status === 'completed';

  return (
    <div className="space-y-6">
      
      {/* 1. Top Summary KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        <StatCard
          title="Monitored Bins"
          value={totalBins}
          subtext="Houses 1 to 5"
          icon={Trash2}
          badge="Active"
        />

        <StatCard
          title="Require Pickup"
          value={criticalBins.length}
          subtext={criticalBins.length > 0 ? 'Fill > 80% threshold' : 'All bins normal (&le;80%)'}
          icon={AlertTriangle}
          alert={criticalBins.length > 0}
          badge={criticalBins.length > 0 ? 'Action Req' : 'Clear'}
        />

        <StatCard
          title="Avg Fill Level"
          value={`${avgFill}%`}
          subtext="City sector average"
          icon={Activity}
          alert={avgFill >= 70}
          success={avgFill < 50}
        />

        <StatCard
          title="Optimal Route"
          value={routeDist}
          subtext={routePlan?.requiresCollection ? `Est: ${tripTimes.formattedTotal}` : 'Truck at Depot'}
          icon={Route}
          success={routePlan?.requiresCollection}
        />

        <StatCard
          title="Truck Status"
          value={
            simulationState?.collectingStop
              ? `Emptying ${simulationState.collectingStop.name}`
              : isRunning
                ? 'En Route'
                : isCompleted
                  ? 'Done at Depot'
                  : routePlan?.requiresCollection
                    ? 'Ready'
                    : 'Standby'
          }
          subtext={isSerialConnected ? 'Live Uno Telemetry' : 'Simulation Mode'}
          icon={Truck}
        />
      </div>

      {/* 2. Critical Notification Banner */}
      <NotificationPanel
        criticalBins={criticalBins}
        onNavigateToRoute={() => setActiveTab('planner')}
      />

      {/* 3. Main Grid: Map Preview (Left) and Bin Cards (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column (2 Cols): Interactive Map Preview */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-400" />
                <span>Smart City Dispatch Map</span>
              </h2>
              <p className="text-xs text-slate-400">
                Live vehicle tracking & dynamic street-level collection loop
              </p>
            </div>

            {/* Map Mode Toggle Buttons */}
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-800 text-xs">
              <button
                onClick={() => setMapMode('geo')}
                className={`px-3 py-1 rounded-lg font-medium transition ${
                  mapMode === 'geo'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Geographic (GIS)
              </button>
              <button
                onClick={() => setMapMode('schematic')}
                className={`px-3 py-1 rounded-lg font-medium transition ${
                  mapMode === 'schematic'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Schematic (Canvas)
              </button>
            </div>
          </div>

          {/* Map Container */}
          {mapMode === 'geo' ? (
            <GeographicMap
              locations={locations}
              bins={bins}
              routePlan={routePlan}
              truckPosition={truckPosition}
              visitedStopIds={visitedStopIds}
              isSimulatedTruck={trackingMode === 'simulation'}
              height="440px"
            />
          ) : (
            <SchematicMap
              locations={locations}
              bins={bins}
              routePlan={routePlan}
              truckPosition={truckPosition}
              visitedStopIds={visitedStopIds}
              isSimulatedTruck={trackingMode === 'simulation'}
              height="440px"
            />
          )}

          {/* Current Route & Live Animation Controls Banner */}
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
            
            {/* Loop Summary & Status */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-300">Active Loop:</span>
                <span className="font-mono text-emerald-400 font-semibold truncate max-w-xs sm:max-w-md">
                  {routePlan?.routeSummary || 'Standby at Central Depot'}
                </span>
              </div>

              {/* Status Badge */}
              <div className="flex items-center gap-2">
                {simulationState?.collectingStop ? (
                  <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold animate-pulse flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping inline-block" />
                    <span>Collecting at {simulationState.collectingStop.name}...</span>
                  </span>
                ) : isRunning ? (
                  <span className="px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-bold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse inline-block" />
                    <span>En Route ({simulationState.progressPercent}%)</span>
                  </span>
                ) : isCompleted ? (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Collection Completed ✓</span>
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full bg-slate-800 text-slate-400 border border-slate-700 font-medium">
                    {routePlan?.requiresCollection ? 'Ready for Dispatch' : 'Standby at Depot'}
                  </span>
                )}

                {savings.percentageSaved > 0 && (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold hidden sm:flex items-center gap-1">
                    <Leaf className="w-3.5 h-3.5" />
                    <span>{savings.percentageSaved}% Saved</span>
                  </span>
                )}
              </div>
            </div>

            {/* Direct Animation Controls on Overview Page */}
            {isSim && routePlan?.requiresCollection && (
              <div className="pt-2.5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {!isRunning && !isPaused && (
                    <button
                      onClick={onStartSim}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Start Collection Trip</span>
                    </button>
                  )}

                  {isRunning && (
                    <button
                      onClick={onPauseSim}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-md transition"
                    >
                      <Pause className="w-3.5 h-3.5 fill-current" />
                      <span>Pause</span>
                    </button>
                  )}

                  {isPaused && (
                    <button
                      onClick={onResumeSim}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Resume</span>
                    </button>
                  )}

                  <button
                    onClick={onResetSim}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs border border-slate-700 transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('tracking')}
                    className="flex items-center gap-1 px-3 py-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-xs border border-slate-700 transition"
                  >
                    <Navigation className="w-3.5 h-3.5 text-blue-400" />
                    <span>Full Tracking View</span>
                  </button>
                </div>

                {/* Speed Multipliers */}
                <div className="flex items-center gap-2 text-slate-400">
                  <span>Speed:</span>
                  {[1, 2, 5].map((spd) => (
                    <button
                      key={spd}
                      onClick={() => onSpeedChange(spd)}
                      className={`px-2.5 py-1 rounded font-mono text-xs transition ${
                        simulationState?.speedMultiplier === spd
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-bold'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>

        {/* Right Column (1 Col): Live Bin Quick Monitor */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              <span>Live Bin Telemetry</span>
            </h2>
            <button
              onClick={() => setActiveTab('monitoring')}
              className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-medium"
            >
              <span>View All</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-3">
            {bins.map((bin) => (
              <BinCard
                key={bin.id}
                bin={bin}
                isSimulation={!isSerialConnected}
                isVisited={visitedStopIds.includes(bin.id)}
              />
            ))}
          </div>

          {/* Quick Route Status Box */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-850 border border-slate-800 space-y-2 text-xs">
            <div className="font-bold text-white">Route Efficiency Summary</div>
            <div className="space-y-1 text-slate-400">
              <div className="flex justify-between">
                <span>Baseline Distance:</span>
                <span className="font-mono text-slate-200">{routePlan?.baselineDistanceKm || 2.13} km</span>
              </div>
              <div className="flex justify-between">
                <span>Optimized Distance:</span>
                <span className="font-mono text-emerald-400 font-bold">
                  {routePlan?.requiresCollection ? `${routePlan.optimizedDistanceKm} km` : '0 km'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Est. Driving Time:</span>
                <span className="font-mono text-slate-200">{tripTimes.formattedDriving}</span>
              </div>
              <div className="flex justify-between">
                <span>Est. Collection Time:</span>
                <span className="font-mono text-slate-200">{tripTimes.formattedCollection}</span>
              </div>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
