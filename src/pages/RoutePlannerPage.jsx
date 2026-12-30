import React from 'react';
import { 
  Route, 
  Navigation, 
  RefreshCw, 
  Clock, 
  Fuel, 
  Leaf, 
  DollarSign, 
  CheckCircle2, 
  MapPin, 
  ArrowRight,
  Cpu,
  Layers
} from 'lucide-react';

export default function RoutePlannerPage({
  bins,
  routePlan,
  tripTimes,
  savings,
  onRecalculateRoute,
  setActiveTab
}) {
  const requiresCollection = routePlan && routePlan.requiresCollection;
  const stops = routePlan?.stops || [];

  return (
    <div className="space-y-6">
      
      {/* Header Banner */}
      <div className="p-4 lg:p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center font-bold">
            <Route className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <span>Dynamic TSP Route Planner</span>
              <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 text-xs font-semibold">
                {routePlan?.algorithmUsed || 'Exact Permutation Search'}
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Minimizing municipal vehicle travel distance for collection-required bins (threshold: 80%)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={onRecalculateRoute}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md transition active:scale-95"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Recalculate Route</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Ordered Stops (Left) and Metrics & Explanation (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column (2 Cols): Ordered Stops List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="p-4 lg:p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Navigation className="w-4 h-4 text-emerald-400" />
                <span>Planned Turn-by-Turn Collection Stops</span>
              </h3>
              <span className="text-xs text-slate-400 font-mono">
                {stops.length} Total Waypoints
              </span>
            </div>

            {!requiresCollection ? (
              <div className="p-8 rounded-xl bg-slate-950/60 border border-slate-800/80 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 mx-auto flex items-center justify-center font-bold text-xl">
                  ✓
                </div>
                <div className="text-white font-bold text-base">
                  No Collection Required
                </div>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  All five household bins are currently below the 80% collection threshold. The municipal garbage truck remains parked on standby at the Central Depot.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {stops.map((stop, index) => {
                  const isDepot = stop.type === 'depot' || index === 0 || index === stops.length - 1;
                  const isFirst = index === 0;
                  const isLast = index === stops.length - 1;
                  const binData = bins.find(b => b.id === stop.id);

                  return (
                    <div
                      key={`${stop.id}-${index}`}
                      className={`flex items-center justify-between p-3.5 rounded-xl border transition ${
                        isDepot
                          ? 'bg-blue-950/20 border-blue-500/30'
                          : 'bg-slate-950/80 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${
                          isDepot ? 'bg-blue-600 text-white' : 'bg-rose-500 text-white'
                        }`}>
                          {index + 1}
                        </div>
                        <div>
                          <div className="text-sm font-bold text-white flex items-center gap-2">
                            <span>{stop.name}</span>
                            {isFirst && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-500/20 text-blue-300">
                                Start Hub
                              </span>
                            )}
                            {isLast && index !== 0 && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/20 text-emerald-300">
                                Terminal Return
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-400 truncate max-w-sm">
                            {stop.address}
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        {!isDepot && binData && (
                          <div className="font-mono font-black text-rose-400 text-sm">
                            {binData.fillPercentage}% Full
                          </div>
                        )}
                        <div className="text-[11px] text-slate-500 font-mono">
                          {stop.lat.toFixed(4)}, {stop.lon.toFixed(4)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Road Routing Status Pill */}
            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${routePlan?.isRealRoadRouting ? 'bg-emerald-400' : 'bg-blue-400'}`} />
                <span>
                  {routePlan?.isRealRoadRouting
                    ? 'OSRM Real-Road Street Geometry Active'
                    : 'Geographic Haversine Distance Model Active'}
                </span>
              </span>
              <button
                onClick={() => setActiveTab('tracking')}
                className="text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1"
              >
                <span>Track on Map</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Column (1 Col): Efficiency Metrics & Algorithm Details */}
        <div className="space-y-4">
          
          {/* Trip Duration & Distance Breakdown */}
          <div className="p-4 lg:p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3.5">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-400" />
              <span>Trip Time & Distance Breakdown</span>
            </h3>

            <div className="space-y-2.5 text-xs text-slate-300">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-slate-400">Route Road Distance:</span>
                <span className="font-mono font-bold text-emerald-400 text-sm">
                  {requiresCollection ? `${routePlan.optimizedDistanceKm} km` : '0 km'}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-slate-400">Estimated Driving Time:</span>
                <span className="font-mono font-semibold text-white">
                  {tripTimes.formattedDriving}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-slate-400">Pickup Stop Time (3 min/bin):</span>
                <span className="font-mono font-semibold text-white">
                  {tripTimes.formattedCollection}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-emerald-300">
                <span className="font-bold">Total Estimated Mission:</span>
                <span className="font-mono font-black text-sm">
                  {tripTimes.formattedTotal}
                </span>
              </div>
            </div>
          </div>

          {/* Environmental & Financial Savings Box */}
          <div className="p-4 lg:p-5 rounded-2xl bg-gradient-to-br from-slate-900 to-emerald-950/20 border border-emerald-500/30 space-y-3">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
              <Leaf className="w-4 h-4" />
              <span>Sustainability & Economic Impact</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
                <div className="text-slate-400 text-[11px]">Distance Saved</div>
                <div className="text-emerald-400 font-black text-base mt-0.5">
                  {savings.distanceSavedKm} km
                </div>
                <div className="text-[10px] text-slate-500">
                  ({savings.percentageSaved}% reduction)
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
                <div className="text-slate-400 text-[11px]">Fuel Saved</div>
                <div className="text-emerald-400 font-black text-base mt-0.5">
                  {savings.fuelSavedLiters} L
                </div>
                <div className="text-[10px] text-slate-500">
                  Est. ₹{savings.moneySavedInr} saved
                </div>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-400">CO2 Emissions Averted:</span>
              <span className="font-mono font-bold text-emerald-400">
                {savings.co2ReductionKg} kg CO2
              </span>
            </div>
          </div>

          {/* Algorithm Explanation Box for Faculty Review */}
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2 text-xs text-slate-400">
            <div className="font-bold text-white flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-purple-400" />
              <span>Review Note: Algorithmic Complexity</span>
            </div>
            <p className="leading-relaxed text-[11px]">
              This prototype solves the Travelling Salesperson Problem (TSP) using an <strong>Exact Permutation Search</strong> across the target set ($k \le 5$, $k! \le 120$ combinations), guaranteeing the mathematical minimum tour without heuristic compromises.
            </p>
          </div>

        </div>

      </div>

    </div>
  );
}
