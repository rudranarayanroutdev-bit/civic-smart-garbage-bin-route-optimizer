import React from 'react';
import { Home, AlertTriangle, CheckCircle2, Clock, Trash2, WifiOff } from 'lucide-react';
import { SENSOR_RULES } from '../../config/constants';

export default function BinCard({
  bin,
  onSliderChange,
  isSimulation = false,
  showSlider = false,
  isVisited = false
}) {
  const fill = bin.fillPercentage;
  const hasSensorError = bin.sensorError === true;

  // Classify status based on 0-49% Normal, 50-80% Filling Up, >80% Collection Required
  let rule = SENSOR_RULES.NORMAL;
  if (!hasSensorError) {
    if (fill > 80) {
      rule = SENSOR_RULES.CRITICAL;
    } else if (fill >= 50) {
      rule = SENSOR_RULES.FILLING_UP;
    }
  }

  const isCritical = !hasSensorError && !isVisited && fill > 80;

  return (
    <div className={`p-4 lg:p-5 rounded-2xl border transition-all duration-300 relative overflow-hidden ${
      hasSensorError
        ? 'bg-slate-900 border-amber-500/40 shadow-lg shadow-amber-950/10'
        : isVisited
          ? 'bg-emerald-950/20 border-[#006400]/50 shadow-lg shadow-[#006400]/20'
          : isCritical
            ? 'bg-gradient-to-b from-rose-950/30 to-slate-900 border-rose-500/40 shadow-lg shadow-rose-950/20'
            : 'bg-slate-900 border-slate-800 hover:border-slate-700'
    }`}>
      {/* Top Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${
            hasSensorError ? 'bg-amber-500/20 text-amber-400' :
            isVisited ? 'bg-[#006400] text-white shadow-md font-black text-sm' :
            isCritical ? 'bg-rose-500 text-white shadow-md shadow-rose-500/30' : 'bg-slate-800 text-slate-300'
          }`}>
            {isVisited ? '✓' : `H${bin.binNumber}`}
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <span>{bin.name}</span>
              {isCritical && (
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping inline-block" />
              )}
              {isVisited && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-semibold border border-emerald-500/30">
                  Collected ✓
                </span>
              )}
            </h3>
            <p className="text-[11px] text-slate-400 truncate max-w-[140px] sm:max-w-[180px]">
              {bin.address}
            </p>
          </div>
        </div>

        {/* Status Badge */}
        {hasSensorError ? (
          <span className="px-2.5 py-1 text-xs font-semibold rounded-full border bg-amber-500/10 text-amber-400 border-amber-500/20 flex items-center gap-1">
            <WifiOff className="w-3 h-3" />
            <span>Sensor Error</span>
          </span>
        ) : isVisited ? (
          <span className="px-2.5 py-1 text-xs font-semibold rounded-full border bg-emerald-500/10 text-emerald-400 border-emerald-500/20 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            <span>Collected ✓</span>
          </span>
        ) : (
          <span className={`px-2.5 py-1 text-xs font-semibold rounded-full border ${rule.badgeClass} flex items-center gap-1`}>
            {isCritical ? (
              <AlertTriangle className="w-3 h-3 text-rose-400" />
            ) : (
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            )}
            <span>{isCritical ? 'Collection Pending' : rule.label}</span>
          </span>
        )}
      </div>

      {/* Sensor Error Banner */}
      {hasSensorError && (
        <div className="mt-3 p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[11px] flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>HC-SR04 timed out. Check wiring on H{bin.binNumber} (TRIG/ECHO pins).</span>
        </div>
      )}

      {/* Visual Fill Level Section */}
      {!hasSensorError && (
        <div className="mt-4 flex items-center gap-4">
          
          {/* Realistic Bin Graphic Vessel */}
          <div className="w-12 h-16 rounded-b-lg border-2 border-slate-700 bg-slate-950 p-0.5 relative flex flex-col justify-end overflow-hidden shadow-inner">
            {/* Bin Lid accent */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-slate-700 rounded-t-sm" />
            
            {/* Fluid Fill */}
            <div
              className="w-full rounded-b-sm transition-all duration-500 relative"
              style={{
                height: `${Math.min(100, Math.max(4, fill))}%`,
                backgroundColor: rule.color
              }}
            >
              {/* Liquid surface wave ripple */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-white/30" />
            </div>
          </div>

          {/* Big Fill Percentage & Horizontal Bar */}
          <div className="flex-1 space-y-1.5">
            <div className="flex items-baseline justify-between">
              <span className="text-2xl lg:text-3xl font-black text-white tracking-tight">
                {fill}%
              </span>
              <span className="text-xs text-slate-400 font-mono">
                {bin.distanceCm ? `${bin.distanceCm} cm` : 'HC-SR04'}
              </span>
            </div>

            {/* Horizontal animated progress bar */}
            <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-700/50">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${fill}%`,
                  backgroundColor: rule.color
                }}
              />
            </div>
          </div>

        </div>
      )}

      {/* Manual Slider for Demo / Review Simulation */}
      {showSlider && !hasSensorError && (
        <div className="mt-4 pt-3 border-t border-slate-800/80">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Simulate Level:</span>
            <span className="font-mono text-emerald-400 font-semibold">{fill}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={fill}
            onChange={(e) => onSliderChange(bin.id, parseFloat(e.target.value))}
            className="w-full accent-emerald-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
          />
        </div>
      )}

      {/* Card Footer: Metadata */}
      <div className="mt-3 pt-2.5 border-t border-slate-800/60 flex items-center justify-between text-[11px] text-slate-500">
        <div className="flex items-center gap-1 font-mono">
          <Clock className="w-3 h-3 text-slate-400" />
          <span>{bin.lastUpdated || 'Waiting for stream'}</span>
        </div>
        <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
          bin.source === 'hardware'
            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
            : 'bg-slate-800 text-slate-400'
        }`}>
          {bin.source === 'hardware' ? 'Live Uno' : 'Simulated'}
        </span>
      </div>
    </div>
  );
}
