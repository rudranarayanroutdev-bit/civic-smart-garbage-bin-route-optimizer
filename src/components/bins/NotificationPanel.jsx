import React from 'react';
import { AlertCircle, CheckCircle, Bell, ArrowRight } from 'lucide-react';

export default function NotificationPanel({ criticalBins, onNavigateToRoute }) {
  if (!criticalBins || criticalBins.length === 0) {
    return (
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
            <CheckCircle className="w-4 h-4" />
          </div>
          <div>
            <div className="text-white font-semibold">All Monitored Bins Normal</div>
            <div>No household bin currently exceeds the collection threshold.</div>
          </div>
        </div>
        <span className="px-2 py-1 rounded bg-slate-800 text-slate-300 font-mono text-[11px]">
          0 Alerts
        </span>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-5 rounded-2xl bg-gradient-to-r from-rose-950/30 to-slate-900 border border-rose-500/30 shadow-lg shadow-rose-950/20 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center animate-pulse">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <span>Collection Threshold Alerts</span>
              <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-xs font-bold">
                {criticalBins.length} Pending
              </span>
            </h4>
            <p className="text-xs text-slate-400">
              The following bins require immediate municipal pickup dispatch:
            </p>
          </div>
        </div>

        {onNavigateToRoute && (
          <button
            onClick={onNavigateToRoute}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold shadow-md transition"
          >
            <span>View Optimized Route</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5 pt-1">
        {criticalBins.map((bin) => (
          <div
            key={bin.id}
            className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/80 border border-rose-500/20"
          >
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              <span className="font-bold text-xs text-white">{bin.name}</span>
            </div>
            <span className="text-xs font-black text-rose-400 font-mono">
              {bin.fillPercentage}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
