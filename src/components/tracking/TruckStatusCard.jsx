import React from 'react';
import { Truck, Navigation, Play, Pause, RotateCcw, Radio, Gauge, MapPin } from 'lucide-react';

export default function TruckStatusCard({
  trackingMode, // 'simulation' | 'hardware_gps'
  simulationState,
  onStartSim,
  onPauseSim,
  onResumeSim,
  onResetSim,
  onSpeedChange,
  gpsState
}) {
  const isSim = trackingMode === 'simulation';
  const isRunning = simulationState.status === 'running';
  const isPaused = simulationState.status === 'paused';
  const isCompleted = simulationState.status === 'completed';

  return (
    <div className="p-4 lg:p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-400 flex items-center justify-center font-bold">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <span>Collection Truck #1</span>
              <span className={`px-2 py-0.5 rounded text-[11px] font-semibold uppercase ${
                isSim ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
              }`}>
                {isSim ? 'Simulated Movement' : 'NEO-6M GPS Tracker'}
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              {isSim
                ? (simulationState.collectingStop
                    ? `Collecting waste at ${simulationState.collectingStop.name}...`
                    : isCompleted
                      ? 'Collection Completed — Truck at Depot'
                      : isRunning
                        ? 'En Route along street network'
                        : 'Stationary at Central Depot')
                : gpsState.statusMessage}
            </p>
          </div>
        </div>

        {/* GPS Satellite indicator */}
        <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-slate-400">
          <Radio className={`w-3.5 h-3.5 ${!isSim && gpsState.hasValidFix ? 'text-emerald-400 animate-pulse' : 'text-slate-500'}`} />
          <span>Sats: {!isSim ? gpsState.satellites : 8}</span>
        </div>
      </div>

      {/* Telemetry Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80">
          <div className="text-slate-400 text-[11px]">Current Location</div>
          <div className="text-white font-mono font-semibold mt-1 truncate">
            {isSim && simulationState.currentPosition
              ? `${simulationState.currentPosition.lat.toFixed(4)}, ${simulationState.currentPosition.lon.toFixed(4)}`
              : gpsState.latitude
                ? `${gpsState.latitude.toFixed(4)}, ${gpsState.longitude.toFixed(4)}`
                : '12.9716, 77.5946'}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80">
          <div className="text-slate-400 text-[11px]">Current Stop</div>
          <div className="text-emerald-400 font-semibold mt-1 truncate">
            {simulationState.currentStop ? simulationState.currentStop.name : 'Depot'}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80">
          <div className="text-slate-400 text-[11px]">Next Target</div>
          <div className="text-blue-400 font-semibold mt-1 truncate">
            {simulationState.nextStop ? simulationState.nextStop.name : 'Trip Complete'}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80">
          <div className="text-slate-400 text-[11px]">Travel Speed</div>
          <div className="text-white font-mono font-semibold mt-1">
            {isSim ? (isRunning ? `${(25 * simulationState.speedMultiplier).toFixed(0)} km/h` : '0 km/h') : `${gpsState.speedKmh} km/h`}
          </div>
        </div>
      </div>

      {/* Progress Bar (Simulation) */}
      {isSim && (
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Route Traversal Progress</span>
            <span className="font-mono text-emerald-400 font-bold">{simulationState.progressPercent}%</span>
          </div>
          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-300"
              style={{ width: `${simulationState.progressPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Simulation Controls */}
      {isSim && (
        <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {!isRunning && !isPaused && (
              <button
                onClick={onStartSim}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md transition"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Start Trip</span>
              </button>
            )}

            {isRunning && (
              <button
                onClick={onPauseSim}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs shadow-md transition"
              >
                <Pause className="w-3.5 h-3.5 fill-current" />
                <span>Pause</span>
              </button>
            )}

            {isPaused && (
              <button
                onClick={onResumeSim}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md transition"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Resume</span>
              </button>
            )}

            <button
              onClick={onResetSim}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs border border-slate-700 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>

          {/* Speed Multiplier */}
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Speed:</span>
            {[1, 2, 5].map((spd) => (
              <button
                key={spd}
                onClick={() => onSpeedChange(spd)}
                className={`px-2 py-0.5 rounded font-mono text-xs transition ${
                  simulationState.speedMultiplier === spd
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
  );
}
