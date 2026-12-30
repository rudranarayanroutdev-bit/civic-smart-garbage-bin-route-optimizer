import React from 'react';
import { 
  LayoutDashboard, 
  Activity, 
  Route, 
  Truck, 
  BarChart3, 
  PlayCircle, 
  Settings,
  HelpCircle
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'monitoring', label: 'Live Monitoring', icon: Activity, badge: '5 Bins' },
  { id: 'planner', label: 'Route Planner', icon: Route },
  { id: 'tracking', label: 'Truck Tracking', icon: Truck },
  { id: 'analytics', label: 'Reports & Analytics', icon: BarChart3 },
  { id: 'demo', label: 'Review Demo Mode', icon: PlayCircle, highlight: true },
  { id: 'settings', label: 'System Settings', icon: Settings }
];

export default function Sidebar({ activeTab, setActiveTab, mobileMenuOpen, setMobileMenuOpen, criticalCount = 0 }) {
  return (
    <>
      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div 
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 lg:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside className={`
        fixed lg:sticky top-[61px] left-0 h-[calc(100vh-61px)] w-64 bg-slate-900 border-r border-slate-800 z-30
        flex flex-col justify-between p-4 transition-transform duration-300 ease-in-out
        ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Nav Links */}
        <div className="space-y-1.5">
          <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Control Center
          </div>

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`
                  w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all
                  ${isActive
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                    : item.highlight
                      ? 'text-amber-300 hover:bg-amber-500/10 hover:text-amber-200'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }
                `}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : item.highlight ? 'text-amber-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>

                {item.id === 'monitoring' && criticalCount > 0 && (
                  <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-rose-500 text-white animate-pulse">
                    {criticalCount}
                  </span>
                )}

                {item.highlight && !isActive && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase rounded bg-amber-500/20 text-amber-300">
                    Review
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Footer Info Box */}
        <div className="p-3.5 rounded-xl bg-slate-850/60 border border-slate-800 text-xs text-slate-400 space-y-2">
          <div className="flex items-center justify-between text-slate-300 font-medium">
            <span>Hardware Model</span>
            <span className="text-emerald-400">Arduino Uno</span>
          </div>
          <div className="text-[11px] leading-relaxed text-slate-500">
            Pins: HC-SR04 x5 (Pins 2–11) • Baud 9600 • NEO-6M GPS Tracker
          </div>
        </div>
      </aside>
    </>
  );
}
