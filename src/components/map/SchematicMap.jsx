import React from 'react';
import { Home, Building2, Truck, Check } from 'lucide-react';
import { SENSOR_RULES } from '../../config/constants';

export default function SchematicMap({
  locations,
  bins,
  routePlan,
  truckPosition,
  visitedStopIds = [],
  isSimulatedTruck = true,
  height = '500px'
}) {
  const depot = locations.depot;
  const houses = locations.houses;

  // Viewbox: 800 x 500
  const width = 800;
  const mapHeight = 500;

  // Default truck schematic position
  const truckSchematic = (truckPosition && truckPosition.schematic)
    ? truckPosition.schematic
    : depot.schematic;

  // Build route polyline points string
  let polylinePoints = '';
  if (routePlan && routePlan.requiresCollection && routePlan.stops) {
    polylinePoints = routePlan.stops
      .map(s => `${s.schematic ? s.schematic.x : depot.schematic.x},${s.schematic ? s.schematic.y : depot.schematic.y}`)
      .join(' ');
  }

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 p-2 select-none" style={{ height }}>
      {/* Schematic SVG Canvas */}
      <svg
        viewBox={`0 0 ${width} ${mapHeight}`}
        className="w-full h-full"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          {/* Blueprint Grid pattern */}
          <pattern id="schematicGrid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1e293b" strokeWidth="0.75" />
          </pattern>
          {/* Glow filter for critical nodes */}
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Background Grid */}
        <rect width={width} height={mapHeight} fill="#090d16" />
        <rect width={width} height={mapHeight} fill="url(#schematicGrid)" />

        {/* City Road Network Connectors */}
        <g stroke="#1e293b" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round">
          {houses.map(h => (
            <line
              key={`road-${h.id}`}
              x1={depot.schematic.x}
              y1={depot.schematic.y}
              x2={h.schematic.x}
              y2={h.schematic.y}
            />
          ))}
          {/* Outer ring road */}
          <path
            d={`M ${houses[0].schematic.x} ${houses[0].schematic.y} L ${houses[1].schematic.x} ${houses[1].schematic.y} L ${houses[2].schematic.x} ${houses[2].schematic.y} L ${houses[3].schematic.x} ${houses[3].schematic.y} L ${houses[4].schematic.x} ${houses[4].schematic.y} Z`}
            fill="none"
          />
        </g>
        {/* Road center dash line */}
        <g stroke="#334155" strokeWidth="2" strokeDasharray="6,6">
          {houses.map(h => (
            <line
              key={`road-dash-${h.id}`}
              x1={depot.schematic.x}
              y1={depot.schematic.y}
              x2={h.schematic.x}
              y2={h.schematic.y}
            />
          ))}
        </g>

        {/* Dynamic Planned Route Overlay */}
        {polylinePoints && (
          <polyline
            points={polylinePoints}
            fill="none"
            stroke="#38bdf8"
            strokeWidth="5"
            strokeDasharray="8,6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="animate-pulse"
          />
        )}

        {/* Depot Node */}
        <g transform={`translate(${depot.schematic.x}, ${depot.schematic.y})`}>
          <circle r="26" fill="#1e3a8a" stroke="#3b82f6" strokeWidth="3" />
          <text y="5" textAnchor="middle" fill="#ffffff" fontSize="18" fontWeight="bold">🏢</text>
          <text y="42" textAnchor="middle" fill="#93c5fd" fontSize="11" fontWeight="bold">
            {depot.name}
          </text>
        </g>

        {/* House Nodes */}
        {houses.map((house) => {
          const binData = bins.find(b => b.id === house.id) || { fillPercentage: 20 };
          const fill = binData.fillPercentage;
          const isVisited = visitedStopIds.includes(house.id);
          const isCritical = !isVisited && fill > 80;
          const isFilling = !isVisited && fill >= 50 && fill <= 80;

          const color = isVisited ? '#006400' : isCritical ? '#ef4444' : isFilling ? '#f59e0b' : '#22c55e';

          return (
            <g
              key={house.id}
              transform={`translate(${house.schematic.x}, ${house.schematic.y})`}
              filter={isCritical ? 'url(#glow)' : undefined}
            >
              {/* Outer pulsing ring for critical pending */}
              {isCritical && (
                <circle r="30" fill="none" stroke="#ef4444" strokeWidth="2" opacity="0.6" className="animate-ping" />
              )}
              {/* Node Circle */}
              <circle
                r="24"
                fill={isVisited ? '#006400' : '#0f172a'}
                stroke={isVisited ? '#ffffff' : color}
                strokeWidth={isVisited ? '2.5' : '3'}
              />
              {/* Center Icon / Label */}
              <text
                y={isVisited ? "6" : "-5"}
                textAnchor="middle"
                fill="#ffffff"
                fontSize={isVisited ? "20" : "12"}
                fontWeight={isVisited ? "900" : "bold"}
              >
                {isVisited ? '✓' : `H${house.binNumber}`}
              </text>
              {!isVisited && (
                <text y="10" textAnchor="middle" fill={color} fontSize="11" fontWeight="extrabold">
                  {`${fill}%`}
                </text>
              )}
              <text y="38" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="600">
                {house.name}
              </text>
            </g>
          );
        })}

        {/* Truck Node */}
        {truckSchematic && (
          <g transform={`translate(${truckSchematic.x}, ${truckSchematic.y})`}>
            <circle r="20" fill="#f97316" stroke="#ffffff" strokeWidth="2.5" filter="url(#glow)" />
            <text y="5" textAnchor="middle" fill="#ffffff" fontSize="15">🚚</text>
            <text y="-25" textAnchor="middle" fill="#fdba74" fontSize="10" fontWeight="bold">
              {isSimulatedTruck ? 'Truck (Sim)' : 'Truck (GPS)'}
            </text>
          </g>
        )}
      </svg>

      {/* Schematic Mode Badge */}
      <div className="absolute top-3 left-3 bg-slate-900/90 backdrop-blur-md border border-slate-800 px-3 py-1.5 rounded-xl text-xs font-mono text-slate-300 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-emerald-400" />
        <span>Schematic Canvas View (Offline Tabletop Prototype Mode)</span>
      </div>

      {/* Floating Map Legend */}
      <div className="absolute bottom-3 right-3 z-10 bg-slate-900/90 backdrop-blur-md border border-slate-800 p-2.5 rounded-xl text-xs text-slate-300 shadow-xl space-y-1.5 hidden sm:block">
        <div className="font-semibold text-[11px] uppercase tracking-wider text-slate-400">Map Legend</div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded bg-blue-600 border border-white" />
          <span>Municipal Depot</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-[#22c55e] border border-white" />
          <span>Normal Bin (Light Green)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-[#ef4444] border border-white" />
          <span>Collection Required (Red, &gt;80%)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded-full bg-[#006400] text-white font-black flex items-center justify-center text-[11px] border border-white shadow-sm leading-none">✓</span>
          <span>Completed Collection (Dark Green ✓)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded-full bg-[#f97316] border border-white flex items-center justify-center text-[9px] shadow-sm">🚚</span>
          <span>Moving Truck (Orange)</span>
        </div>
        <div className="flex items-center gap-2 pt-1 border-t border-slate-700">
          <span className="w-8 h-1 bg-sky-400 rounded-full" />
          <span>Planned Route</span>
        </div>
      </div>
    </div>
  );
}
