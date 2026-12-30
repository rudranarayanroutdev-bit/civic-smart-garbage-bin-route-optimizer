import React from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  CartesianGrid,
  Cell
} from 'recharts';
import { BarChart3, TrendingUp, History, Leaf, DollarSign, Award } from 'lucide-react';
import StatCard from '../components/common/StatCard';

export default function AnalyticsPage({ bins, tripHistory = [], savings }) {
  // Real-time Bin Chart Data
  const binChartData = bins.map(b => ({
    name: `H${b.binNumber}`,
    fullName: b.name,
    fill: b.fillPercentage,
    threshold: 80
  }));

  // Trip history chart data
  const tripChartData = tripHistory.slice(0, 7).reverse().map((t, idx) => ({
    trip: `Run #${idx + 1}`,
    distanceKm: t.distanceKm,
    savedKm: t.distanceSavedKm || 0.5,
    co2Kg: t.co2SavedKg || 0.15
  }));

  const totalFuelSaved = tripHistory.reduce((acc, t) => acc + (t.fuelSavedL || 0), 0) + (savings.fuelSavedLiters || 0);
  const totalCostSaved = tripHistory.reduce((acc, t) => acc + (t.costSavedInr || 0), 0) + (savings.moneySavedInr || 0);
  const totalCo2Saved = tripHistory.reduce((acc, t) => acc + (t.co2SavedKg || 0), 0) + (savings.co2ReductionKg || 0);

  return (
    <div className="space-y-6">
      
      {/* Header Banner */}
      <div className="p-4 lg:p-5 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center font-bold">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Reports & Municipal Waste Analytics</h2>
            <p className="text-xs text-slate-400">
              Historical fleet performance, sustainability savings, and sensor telemetry logs
            </p>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Total Diesel Fuel Saved"
          value={`${totalFuelSaved.toFixed(2)} L`}
          subtext={`Est. ₹${Math.round(totalCostSaved)} operational savings`}
          icon={TrendingUp}
          success={true}
        />

        <StatCard
          title="Net CO2 Averted"
          value={`${totalCo2Saved.toFixed(2)} kg`}
          subtext="EPA standard emission reduction"
          icon={Leaf}
          success={true}
        />

        <StatCard
          title="Completed Trips"
          value={tripHistory.length}
          subtext="Recorded municipal dispatch loops"
          icon={History}
        />
      </div>

      {/* Two Main Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Chart 1: Current Fill Level vs 80% Threshold */}
        <div className="p-4 lg:p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-emerald-400" />
              <span>Current Bin Fill Levels vs Threshold (80%)</span>
            </h3>
            <span className="text-xs text-slate-400 font-mono">Live Telemetry</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={binChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                <YAxis domain={[0, 100]} stroke="#64748b" fontSize={12} unit="%" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                  formatter={(val) => [`${val}%`, 'Fill Level']}
                />
                <Bar dataKey="fill" radius={[6, 6, 0, 0]}>
                  {binChartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.fill >= 80 ? '#ef4444' : entry.fill >= 50 ? '#f59e0b' : '#22c55e'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Trip Distance vs Distance Saved */}
        <div className="p-4 lg:p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-400" />
              <span>Trip Optimization History</span>
            </h3>
            <span className="text-xs text-slate-400 font-mono">Kilometers Saved</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={tripChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="trip" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} unit="km" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                />
                <Line type="monotone" dataKey="distanceKm" name="Trip Distance (km)" stroke="#38bdf8" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="savedKm" name="Distance Saved (km)" stroke="#22c55e" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Historical Collection Trip Log Table */}
      <div className="p-4 lg:p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <History className="w-4 h-4 text-emerald-400" />
            <span>Recorded Collection Trip Log</span>
          </h3>
          <span className="text-xs text-slate-400 font-mono">Recorded Trips: {tripHistory.length}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider font-semibold border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Trip ID</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Stops Visited</th>
                <th className="py-3 px-4">Tour Distance</th>
                <th className="py-3 px-4">Distance Saved</th>
                <th className="py-3 px-4">Fuel Saved</th>
                <th className="py-3 px-4">CO2 Averted</th>
                <th className="py-3 px-4">Mode</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {tripHistory.map((trip) => (
                <tr key={trip.id} className="hover:bg-slate-850/50 transition">
                  <td className="py-3 px-4 font-bold text-white">{trip.id}</td>
                  <td className="py-3 px-4 text-slate-400">{trip.timestamp}</td>
                  <td className="py-3 px-4 font-sans text-slate-200 max-w-xs truncate">{trip.stopsSummary}</td>
                  <td className="py-3 px-4 font-bold text-white">{trip.distanceKm} km</td>
                  <td className="py-3 px-4 text-emerald-400 font-bold">+{trip.distanceSavedKm} km</td>
                  <td className="py-3 px-4 text-emerald-400 font-semibold">{trip.fuelSavedL} L</td>
                  <td className="py-3 px-4 text-emerald-400 font-semibold">{trip.co2SavedKg} kg</td>
                  <td className="py-3 px-4 font-sans">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 text-slate-300">
                      {trip.mode}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
