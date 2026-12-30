import React, { useState } from 'react';
import { X, Cpu, CheckCircle2, AlertCircle, Info, Send, Terminal } from 'lucide-react';
import { ARDUINO_SPEC } from '../../config/constants';

export default function SerialModal({
  isOpen,
  onClose,
  onConnect,
  onDisconnect,
  isConnected,
  isSupported,
  onInjectTestPacket,
  recentSerialLogs = []
}) {
  const [testLine, setTestLine] = useState('DATA:15.0,25.0,85.5,45.0,92.0');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-4 lg:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Arduino Uno Serial Connection</h3>
              <p className="text-xs text-slate-400">USB Web Serial API (9600 Baud)</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 lg:p-5 overflow-y-auto space-y-4 text-xs text-slate-300">
          
          {/* Browser Support Warning */}
          {!isSupported ? (
            <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-500/40 text-rose-300 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-rose-200">Web Serial API Unsupported in this browser</strong>
                Web Serial is natively supported in <strong>Google Chrome</strong>, <strong>Microsoft Edge</strong>, and <strong>Opera</strong>. You can still test sensor inputs using Simulation Mode or the Test Packet Sender below.
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-emerald-300 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-emerald-200">Browser Ready</strong>
                Click Connect below to select the COM port of your connected Arduino Uno.
              </div>
            </div>
          )}

          {/* Connection Status Box */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
            <div>
              <div className="font-semibold text-white">USB Port Status:</div>
              <div className="text-slate-400 text-[11px] mt-0.5 font-mono">
                {isConnected ? '🟢 Connected (9600 baud, 8N1)' : '⚪ Disconnected'}
              </div>
            </div>
            {isConnected ? (
              <button
                onClick={onDisconnect}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold transition"
              >
                Disconnect
              </button>
            ) : (
              <button
                disabled={!isSupported}
                onClick={onConnect}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-semibold shadow-md transition"
              >
                Connect Arduino Uno
              </button>
            )}
          </div>

          {/* Pin Configuration Table */}
          <div className="space-y-2">
            <div className="font-bold text-white flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-blue-400" />
              <span>Arduino Uno HC-SR04 Pin Mapping:</span>
            </div>
            <div className="grid grid-cols-5 gap-2 text-center font-mono text-[11px]">
              {ARDUINO_SPEC.pins.map(p => (
                <div key={p.bin} className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                  <div className="font-bold text-emerald-400">House {p.bin}</div>
                  <div className="text-slate-400 text-[10px] mt-1">Trig: Pin {p.trigger}</div>
                  <div className="text-slate-400 text-[10px]">Echo: Pin {p.echo}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Data Protocol Info */}
          <div className="p-3 rounded-xl bg-slate-850/70 border border-slate-800 space-y-1 font-mono text-[11px]">
            <div className="text-slate-400">Stream Transmission Format:</div>
            <div className="text-emerald-400 font-bold bg-slate-950 p-2 rounded border border-slate-800">
              DATA:&lt;H1_fill&gt;,&lt;H2_fill&gt;,&lt;H3_fill&gt;,&lt;H4_fill&gt;,&lt;H5_fill&gt;\r\n
            </div>
          </div>

          {/* Simulated Packet Sender for Testing */}
          <div className="space-y-1.5 pt-2 border-t border-slate-800">
            <div className="font-semibold text-white flex items-center justify-between">
              <span>Serial Stream Tester (Inject Line):</span>
              <span className="text-[10px] text-slate-500">Test parser without hardware</span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={testLine}
                onChange={(e) => setTestLine(e.target.value)}
                className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 font-mono text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                placeholder="DATA:12.5,35.0,82.4,65.0,90.0"
              />
              <button
                onClick={() => onInjectTestPacket(testLine)}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs flex items-center gap-1 transition"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Inject</span>
              </button>
            </div>
          </div>

          {/* Recent Serial Log Feed */}
          {recentSerialLogs.length > 0 && (
            <div className="space-y-1 pt-1">
              <div className="flex items-center gap-1.5 text-slate-400 font-semibold">
                <Terminal className="w-3.5 h-3.5" />
                <span>Raw Serial Traffic:</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-950 font-mono text-[11px] text-emerald-400 max-h-24 overflow-y-auto border border-slate-800 space-y-0.5">
                {recentSerialLogs.slice(0, 5).map((log, i) => (
                  <div key={i} className="truncate">{log}</div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
