import React, { useState } from 'react';
import { 
  PlayCircle, 
  Sparkles, 
  RotateCcw, 
  Play, 
  Pause, 
  CheckCircle2, 
  ArrowRight,
  Sliders,
  AlertTriangle,
  Lightbulb
} from 'lucide-react';
import { PRESET_SCENARIOS } from '../config/constants';
import BinCard from '../components/bins/BinCard';

export default function DemoModePage({
  bins,
  onApplyPreset,
  onSliderChange,
  onResetAllBins,
  simulationState,
  onStartSim,
  onPauseSim,
  onResumeSim,
  onResetSim,
  setActiveTab
}) {
  const [activePreset, setActivePreset] = useState('MULTIPLE_FULL');
  const isRunning = simulationState.status === 'running';
  const isPaused = simulationState.status === 'paused';

  const handlePresetClick = (key) => {
    setActivePreset(key);
    onApplyPreset(key);
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner */}
      <div className="p-4 lg:p-5 rounded-2xl bg-gradient-to-r from-amber-950/30 via-slate-900 to-slate-900 border border-amber-500/30 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <span>Faculty Project Review Demo Mode</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-xs font-semibold">
                Hardware-Independent
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Demonstrate IoT threshold detection, TSP optimization, and animated truck dispatch even if physical hardware is offline.
            </p>
          </div>
        </div>

        <button
          onClick={onResetAllBins}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset All Bins to Normal</span>
        </button>
      </div>

      {/* Preset Scenarios Selection Bar */}
      <div className="space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Step 1: Select Review Scenario Preset
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {Object.entries(PRESET_SCENARIOS).map(([key, scenario]) => {
            const isSelected = activePreset === key;
            return (
              <button
                key={key}
                onClick={() => handlePresetClick(key)}
                className={`p-4 rounded-xl border text-left transition-all relative overflow-hidden ${
                  isSelected
                    ? 'bg-emerald-950/30 border-emerald-500/50 shadow-md shadow-emerald-950/30 ring-1 ring-emerald-500/30'
                    : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className={`font-bold text-sm ${isSelected ? 'text-emerald-400' : 'text-white'}`}>
                    {scenario.name}
                  </div>
                  {isSelected && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {scenario.description}
                </p>
                <div className="mt-3 flex gap-1.5 text-[11px] font-mono text-slate-500">
                  {scenario.readings.map((val, i) => (
                    <span
                      key={i}
                      className={`px-1.5 py-0.5 rounded ${
                        val >= 80 ? 'bg-rose-500/20 text-rose-300 font-bold' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      H{i + 1}:{val}%
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Manual Sliders Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="font-bold uppercase tracking-wider">
            Step 2: Fine-Tune Individual Household Fill Levels (Sliders)
          </span>
          <span className="text-[11px] text-emerald-400">
            Real-time route recalculation on drag
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {bins.map((bin) => (
            <BinCard
              key={bin.id}
              bin={bin}
              onSliderChange={onSliderChange}
              showSlider={true}
              isSimulation={true}
            />
          ))}
        </div>
      </div>

      {/* Step 3: Run Simulated Collection Tour */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <PlayCircle className="w-4 h-4 text-emerald-400" />
              <span>Step 3: Dispatch Truck on Optimized Route</span>
            </h3>
            <p className="text-xs text-slate-400">
              Watch the truck navigate stop-by-stop to collect only the critical bins and return to depot.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {!isRunning && !isPaused && (
              <button
                onClick={onStartSim}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/30 transition transform active:scale-95"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Start Collection Run</span>
              </button>
            )}

            {isRunning && (
              <button
                onClick={onPauseSim}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-lg transition"
              >
                <Pause className="w-4 h-4 fill-current" />
                <span>Pause</span>
              </button>
            )}

            {isPaused && (
              <button
                onClick={onResumeSim}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg transition"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Resume</span>
              </button>
            )}

            <button
              onClick={onResetSim}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs border border-slate-700 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Truck</span>
            </button>

            <button
              onClick={() => setActiveTab('tracking')}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition"
            >
              <span>View Map Tracking</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Presentation Script Helper Pill */}
        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-start gap-3 text-xs text-slate-400">
          <Lightbulb className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-semibold text-slate-200">Suggested Review Talk-Track:</div>
            <div className="text-[11px] leading-relaxed">
              "Respected evaluators, notice how under <em>All Bins Normal</em>, the truck remains on standby saving 100% fuel. When we select <em>Multiple Bins Full</em> (Houses 1, 3, and 5 crossing 80%), the system immediately solves the TSP problem, generates the optimal loop, and dispatches the collection vehicle with zero human route planning required."
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
