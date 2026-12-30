import React from 'react';
import { 
  Trash2, 
  Cpu, 
  Radio, 
  MapPin, 
  Clock, 
  Wifi, 
  WifiOff, 
  Sparkles,
  Menu,
  X
} from 'lucide-react';

export default function Navbar({
  systemStatus,
  onConnectSerial,
  onDisconnectSerial,
  isSerialConnected,
  isSerialSupported,
  mobileMenuOpen,
  setMobileMenuOpen
}) {
  const [time, setTime] = React.useState(new Date().toLocaleTimeString());

  React.useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-4 lg:px-6 py-3 transition-colors">
      <div className="flex items-center justify-between gap-4">
        
        {/* Left: Mobile Toggle & Brand */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
            aria-label="Toggle Navigation"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center shadow-lg shadow-emerald-500/20 text-white font-bold">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg lg:text-xl font-bold tracking-tight text-white">
                  Smart Bin Route Optimizer
                </h1>
                <span className="hidden sm:inline-block px-2 py-0.5 text-xs font-semibold rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  v2.0 Capstone
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                IoT-Based Intelligent Waste Collection and GPS Tracking System
              </p>
            </div>
          </div>
        </div>

        {/* Right: Status Pills & Action Button */}
        <div className="flex items-center gap-2 sm:gap-3">
          
          {/* Clock */}
          <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/60 border border-slate-700/50 text-xs font-mono text-slate-300">
            <Clock className="w-3.5 h-3.5 text-emerald-400" />
            <span>{time}</span>
          </div>

          {/* Hardware Connection Status */}
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition ${
            isSerialConnected
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
              : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
          }`}>
            <span className={`w-2 h-2 rounded-full ${
              isSerialConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
            }`} />
            <span className="hidden md:inline">Hardware:</span>
            <span>{isSerialConnected ? 'Connected (Uno)' : 'Simulation Mode'}</span>
          </div>

          {/* GPS Status Indicator */}
          <div className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
            systemStatus.hasGpsFix
              ? 'bg-blue-500/10 text-blue-400 border-blue-500/30'
              : 'bg-slate-800 text-slate-400 border-slate-700'
          }`}>
            <Radio className={`w-3.5 h-3.5 ${systemStatus.hasGpsFix ? 'text-blue-400 animate-pulse' : 'text-slate-500'}`} />
            <span>{systemStatus.hasGpsFix ? 'GPS Locked' : 'GPS Signal Unavailable'}</span>
          </div>

          {/* Connect Arduino Button */}
          {isSerialConnected ? (
            <button
              onClick={onDisconnectSerial}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 text-xs font-semibold transition"
            >
              <WifiOff className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Disconnect Uno</span>
              <span className="sm:hidden">Disconnect</span>
            </button>
          ) : (
            <button
              onClick={onConnectSerial}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md shadow-emerald-600/30 transition transform active:scale-95"
              title="Connect Arduino Uno via USB Web Serial"
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>Connect Arduino</span>
            </button>
          )}

        </div>

      </div>
    </header>
  );
}
