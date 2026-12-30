import React from 'react';

export default function StatCard({ title, value, subtext, icon: Icon, badge, alert = false, success = false }) {
  return (
    <div className={`p-4 lg:p-5 rounded-2xl border transition-all ${
      alert
        ? 'bg-rose-950/20 border-rose-500/30 shadow-lg shadow-rose-950/20'
        : success
          ? 'bg-emerald-950/20 border-emerald-500/30'
          : 'bg-slate-900 border-slate-800'
    }`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          {title}
        </span>
        {Icon && (
          <div className={`p-2 rounded-xl ${
            alert ? 'bg-rose-500/10 text-rose-400' : success ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-300'
          }`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      <div className="mt-3 flex items-baseline gap-2">
        <div className={`text-2xl lg:text-3xl font-extrabold tracking-tight ${
          alert ? 'text-rose-400' : success ? 'text-emerald-400' : 'text-white'
        }`}>
          {value}
        </div>
        {badge && (
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
            {badge}
          </span>
        )}
      </div>

      {subtext && (
        <div className="mt-1 text-xs text-slate-400 font-medium">
          {subtext}
        </div>
      )}
    </div>
  );
}
