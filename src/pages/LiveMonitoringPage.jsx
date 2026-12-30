import React, { useState } from 'react';
import { 
  Cpu, 
  Wifi, 
  WifiOff, 
  Sliders, 
  RefreshCw, 
  SlidersHorizontal,
  Info,
  Terminal,
  Send
} from 'lucide-react';
import BinCard from '../components/bins/BinCard';
import NotificationPanel from '../components/bins/NotificationPanel';

export default function LiveMonitoringPage({
  bins,
  onSliderChange,
  isSerialConnected,
  isSerialSupported,
  onConnectSerial,
  onDisconnectSerial,
  recentSerialLogs = [],
  onOpenSerialModal,
  onResetAllBins
}) {
  const [showSliders, setShowSliders] = useState(!isSerialConnected);
  const criticalBins = bins.filter(b => b.fillPercentage >= 80);

  return (
    <div className="space-y-6">
      
      {/* Top Banner: Serial Hardware State & Quick Actions */}
      <div className="p-4 lg:p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-lg ${
            isSerialConnected ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
          }`}>
            <Cpu className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <span>IoT Edge Sensing Hub</span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                isSerialConnected ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
              }`}>
                {isSerialConnected ? 'Arduino Uno Online' : 'Simulation Mode Active'}
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              {isSerialConnected
                ? 'Receiving live 5-sensor HC-SR04 telemetry stream via Web Serial (9600 baud)'
                : 'Interactive simulation mode enabled. Adjust bin sliders or connect Arduino Uno.'}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowSliders(!showSliders)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${
              showSliders
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                : 'bg-slate-800 text-slate-400 hover:text-white border-slate-700'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{showSliders ? 'Hide Sliders' : 'Show Sliders'}</span>
          </button>

          <button
            onClick={onOpenSerialModal}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md transition"
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>{isSerialConnected ? 'Serial Terminal' : 'Connect Hardware'}</span>
          </button>
        </div>
      </div>

      {/* Critical Alert Bar */}
      <NotificationPanel criticalBins={criticalBins} />

      {/* 5 Household Bin Cards Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-400 px-1">
          <span className="font-semibold uppercase tracking-wider">Household Waste Bins (1 to 5)</span>
          <span>Threshold: 80%</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {bins.map((bin) => (
            <BinCard
              key={bin.id}
              bin={bin}
              onSliderChange={onSliderChange}
              showSlider={showSliders}
              isSimulation={!isSerialConnected}
            />
          ))}
        </div>
      </div>

      {/* Hardware Connection & Data Protocol Documentation Box */}
      <div className="p-4 lg:p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs text-slate-300">
        <div className="flex items-center gap-2 font-bold text-white text-sm">
          <Info className="w-4 h-4 text-blue-400" />
          <span>Ultrasonic Hardware Wiring & Stream Specifications</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
            <div className="font-semibold text-emerald-400">Arduino Uno Pinout (5x HC-SR04):</div>
            <ul className="space-y-1 text-slate-400 font-mono text-[11px]">
              <li>• Bin 1 (House 1): Trig Pin 2, Echo Pin 3</li>
              <li>• Bin 2 (House 2): Trig Pin 4, Echo Pin 5</li>
              <li>• Bin 3 (House 3): Trig Pin 6, Echo Pin 7</li>
              <li>• Bin 4 (House 4): Trig Pin 8, Echo Pin 9</li>
              <li>• Bin 5 (House 5): Trig Pin 10, Echo Pin 11</li>
            </ul>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
            <div className="font-semibold text-blue-400">Serial Stream Specification:</div>
            <p className="text-slate-400 leading-relaxed text-[11px]">
              The microcontroller samples the 5 sensors and sends newline-delimited ASCII at 9600 baud:
            </p>
            <div className="p-2 rounded bg-slate-900 font-mono text-emerald-400 border border-slate-800 text-[11px]">
              DATA:12.5,35.0,82.4,65.0,90.0\r\n
            </div>
            <p className="text-slate-500 text-[10px]">
              The Web Serial engine buffers incoming chunks, rejects malformed values, and updates all cards reactively.
            </p>
          </div>
        </div>
      </div>

    </div>
  );
}
