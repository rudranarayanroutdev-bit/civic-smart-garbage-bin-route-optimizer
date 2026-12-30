import React, { useState } from 'react';
import { Settings, Save, RotateCcw, MapPin, Gauge, Cpu, Check, AlertCircle } from 'lucide-react';

export default function SettingsPage({
  settings,
  locations,
  onSaveSettings,
  onResetSettings,
  onSaveLocations
}) {
  const [formSettings, setFormSettings] = useState({ ...settings });
  const [formLocations, setFormLocations] = useState(JSON.parse(JSON.stringify(locations)));
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSettingsSubmit = (e) => {
    e.preventDefault();
    onSaveSettings(formSettings);
    onSaveLocations(formLocations);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handleReset = () => {
    if (window.confirm('Reset all settings and coordinates to college prototype defaults?')) {
      const def = onResetSettings();
      setFormSettings({ ...def });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2000);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      
      {/* Header */}
      <div className="p-4 lg:p-5 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-slate-800 text-slate-300 flex items-center justify-center font-bold">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">System Configuration & Parameters</h2>
            <p className="text-xs text-slate-400">
              Tune ultrasonic sensor calibration, routing speeds, coordinates, and evaluation thresholds
            </p>
          </div>
        </div>

        {savedSuccess && (
          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold animate-bounce">
            <Check className="w-3.5 h-3.5" />
            <span>Saved to LocalStorage!</span>
          </span>
        )}
      </div>

      <form onSubmit={handleSettingsSubmit} className="space-y-6">
        
        {/* Section 1: Algorithmic & Environmental Parameters */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Gauge className="w-4 h-4 text-emerald-400" />
            <span>Collection Thresholds & Vehicle Models</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-slate-400 mb-1 font-medium">
                Collection Trigger Threshold (%):
              </label>
              <input
                type="number"
                min="30"
                max="95"
                value={formSettings.collectionThreshold}
                onChange={(e) => setFormSettings({ ...formSettings, collectionThreshold: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 font-mono text-white text-xs focus:border-emerald-500 focus:outline-none"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Default: 80% (Project specification)</span>
            </div>

            <div>
              <label className="block text-slate-400 mb-1 font-medium">
                Average Truck Speed (km/h):
              </label>
              <input
                type="number"
                min="5"
                max="60"
                value={formSettings.truckSpeedKmh}
                onChange={(e) => setFormSettings({ ...formSettings, truckSpeedKmh: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 font-mono text-white text-xs focus:border-emerald-500 focus:outline-none"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">For driving duration estimation</span>
            </div>

            <div>
              <label className="block text-slate-400 mb-1 font-medium">
                Collection Time per Bin (mins):
              </label>
              <input
                type="number"
                min="1"
                max="15"
                value={formSettings.collectionDurationMins}
                onChange={(e) => setFormSettings({ ...formSettings, collectionDurationMins: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 font-mono text-white text-xs focus:border-emerald-500 focus:outline-none"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Time spent emptying container</span>
            </div>

            <div>
              <label className="block text-slate-400 mb-1 font-medium">
                Fuel Efficiency (km/L):
              </label>
              <input
                type="number"
                step="0.1"
                value={formSettings.fuelEfficiencyKmPerL}
                onChange={(e) => setFormSettings({ ...formSettings, fuelEfficiencyKmPerL: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 font-mono text-white text-xs focus:border-emerald-500 focus:outline-none"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Standard light diesel truck</span>
            </div>

            <div>
              <label className="block text-slate-400 mb-1 font-medium">
                Fuel Cost (₹ / Liter):
              </label>
              <input
                type="number"
                step="1"
                value={formSettings.fuelPricePerL}
                onChange={(e) => setFormSettings({ ...formSettings, fuelPricePerL: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 font-mono text-white text-xs focus:border-emerald-500 focus:outline-none"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">For economic savings calculation</span>
            </div>

            <div>
              <label className="block text-slate-400 mb-1 font-medium">
                CO2 Factor (kg CO2 / L):
              </label>
              <input
                type="number"
                step="0.01"
                value={formSettings.co2FactorKgPerL}
                onChange={(e) => setFormSettings({ ...formSettings, co2FactorKgPerL: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 font-mono text-white text-xs focus:border-emerald-500 focus:outline-none"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">EPA standard diesel emissions</span>
            </div>
          </div>
        </div>

        {/* Section 2: Sensor Container Calibration */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Cpu className="w-4 h-4 text-blue-400" />
            <span>HC-SR04 Ultrasonic Container Calibration</span>
          </h3>

          {/* Calibration guide */}
          <div className="p-3 rounded-xl bg-blue-950/30 border border-blue-500/20 text-xs text-blue-200 space-y-1 leading-relaxed">
            <div className="font-bold text-blue-300 mb-1">How to calibrate your physical bin:</div>
            <ol className="list-decimal list-inside space-y-1">
              <li>Mount the HC-SR04 sensor at the top of an empty bin, facing down.</li>
              <li>Open Arduino Serial Monitor at 9600 baud and read the DATA: line.</li>
              <li>Note the distance value for an empty bin → enter it as <strong>Empty Distance</strong>.</li>
              <li>Fill the bin completely with waste to the level you consider "full".</li>
              <li>Read the DATA: value again → enter it as <strong>Full Distance</strong>.</li>
              <li>Click Save Configuration. Readings will update on the next measurement cycle.</li>
            </ol>
            <div className="mt-2 text-amber-300 font-medium">
              ⚠ Full Distance must be smaller than Empty Distance (sensor is closer to garbage when full).
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-slate-400 mb-1 font-medium">
                Empty Bin Distance (cm):
              </label>
              <input
                type="number"
                step="0.5"
                min="5"
                max="400"
                value={formSettings.emptyDistanceCm}
                onChange={(e) => setFormSettings({ ...formSettings, emptyDistanceCm: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 font-mono text-white text-xs focus:border-emerald-500 focus:outline-none"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">
                Measured distance (cm) from sensor to bin bottom when bin has 0% garbage
              </span>
            </div>

            <div>
              <label className="block text-slate-400 mb-1 font-medium">
                Full Bin Distance (cm):
              </label>
              <input
                type="number"
                step="0.5"
                min="1"
                max="50"
                value={formSettings.fullDistanceCm}
                onChange={(e) => setFormSettings({ ...formSettings, fullDistanceCm: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 font-mono text-white text-xs focus:border-emerald-500 focus:outline-none"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">
                Measured distance (cm) from sensor to garbage surface when bin reaches 100% capacity
              </span>
            </div>
          </div>

          {/* Live formula preview */}
          {formSettings.emptyDistanceCm > formSettings.fullDistanceCm ? (
            <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-[11px] font-mono text-slate-300">
              Fill% = (({formSettings.emptyDistanceCm} − measured) / ({formSettings.emptyDistanceCm} − {formSettings.fullDistanceCm})) × 100
              <span className="ml-2 text-emerald-400">✓ Valid calibration</span>
            </div>
          ) : (
            <div className="p-2.5 rounded-lg bg-rose-950/30 border border-rose-500/30 text-[11px] text-rose-300">
              ⚠ Empty Distance must be greater than Full Distance. Current values are invalid.
            </div>
          )}
        </div>

        {/* Section 3: Geographic Coordinates */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <MapPin className="w-4 h-4 text-orange-400" />
            <span>Demonstration Geographic Coordinates</span>
          </h3>

          <div className="space-y-3 text-xs">
            {/* Depot */}
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <span className="font-bold text-blue-400">Municipal Central Depot:</span>
              <div className="flex items-center gap-2 font-mono">
                <span>Lat:</span>
                <input
                  type="number"
                  step="0.0001"
                  value={formLocations.depot.lat}
                  onChange={(e) => setFormLocations({
                    ...formLocations,
                    depot: { ...formLocations.depot, lat: parseFloat(e.target.value) }
                  })}
                  className="w-24 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-white"
                />
                <span>Lon:</span>
                <input
                  type="number"
                  step="0.0001"
                  value={formLocations.depot.lon}
                  onChange={(e) => setFormLocations({
                    ...formLocations,
                    depot: { ...formLocations.depot, lon: parseFloat(e.target.value) }
                  })}
                  className="w-24 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-white"
                />
              </div>
            </div>

            {/* Houses 1 to 5 */}
            {formLocations.houses.map((house, idx) => (
              <div key={house.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <span className="font-bold text-slate-300">{house.name} ({house.address}):</span>
                <div className="flex items-center gap-2 font-mono">
                  <span>Lat:</span>
                  <input
                    type="number"
                    step="0.0001"
                    value={house.lat}
                    onChange={(e) => {
                      const updated = [...formLocations.houses];
                      updated[idx].lat = parseFloat(e.target.value);
                      setFormLocations({ ...formLocations, houses: updated });
                    }}
                    className="w-24 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-white"
                  />
                  <span>Lon:</span>
                  <input
                    type="number"
                    step="0.0001"
                    value={house.lon}
                    onChange={(e) => {
                      const updated = [...formLocations.houses];
                      updated[idx].lon = parseFloat(e.target.value);
                      setFormLocations({ ...formLocations, houses: updated });
                    }}
                    className="w-24 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-white"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Buttons */}
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs border border-slate-700 transition"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset to Prototype Defaults</span>
          </button>

          <button
            type="submit"
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/30 transition transform active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>Save Configuration</span>
          </button>
        </div>

      </form>

    </div>
  );
}
