import React, { useState, useEffect, useCallback, useRef } from 'react';
import Navbar from './components/layout/Navbar';
import Sidebar from './components/layout/Sidebar';
import SerialModal from './components/common/SerialModal';

import OverviewPage from './pages/OverviewPage';
import LiveMonitoringPage from './pages/LiveMonitoringPage';
import RoutePlannerPage from './pages/RoutePlannerPage';
import TruckTrackingPage from './pages/TruckTrackingPage';
import AnalyticsPage from './pages/AnalyticsPage';
import DemoModePage from './pages/DemoModePage';
import SettingsPage from './pages/SettingsPage';

import { serialService } from './services/serialService';
import { gpsService } from './services/gpsService';
import { simulationService } from './services/simulationService';
import { storageService } from './services/storageService';
import { computeOptimizedRoutePlan } from './services/routeOptimizer';
import { estimateTripTimes, calculateSavingsMetrics } from './utils/distance';
import { PRESET_SCENARIOS } from './config/constants';

export default function App() {
  // Navigation
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSerialModalOpen, setIsSerialModalOpen] = useState(false);

  // Configuration from Storage
  const [settings, setSettings] = useState(() => storageService.getSettings());
  const [locations, setLocations] = useState(() => storageService.getLocations());
  const [tripHistory, setTripHistory] = useState(() => storageService.getTripHistory());

  // 5 Household Bins State
  const [bins, setBins] = useState([
    { id: 'house_1', binNumber: 1, name: 'House 1', address: 'Plot 101, Green Valley Avenue', fillPercentage: 25, distanceCm: 18.0, source: 'simulation', lastUpdated: 'Ready' },
    { id: 'house_2', binNumber: 2, name: 'House 2', address: 'Plot 102, Lake View Road', fillPercentage: 35, distanceCm: 16.5, source: 'simulation', lastUpdated: 'Ready' },
    { id: 'house_3', binNumber: 3, name: 'House 3', address: 'Plot 103, East Boulevard Sector', fillPercentage: 85, distanceCm: 6.2, source: 'simulation', lastUpdated: 'Ready' },
    { id: 'house_4', binNumber: 4, name: 'House 4', address: 'Plot 104, Sunrise Residency', fillPercentage: 40, distanceCm: 15.0, source: 'simulation', lastUpdated: 'Ready' },
    { id: 'house_5', binNumber: 5, name: 'House 5', address: 'Plot 105, South Park Ring', fillPercentage: 90, distanceCm: 5.5, source: 'simulation', lastUpdated: 'Ready' }
  ]);

  // Serial & Hardware State
  const [isSerialConnected, setIsSerialConnected] = useState(false);
  const [isSerialSupported] = useState(() => serialService.isSupported());
  const [recentSerialLogs, setRecentSerialLogs] = useState([]);

  // GPS State & Tracking Mode
  const [trackingMode, setTrackingMode] = useState('simulation'); // 'simulation' | 'hardware_gps'
  const [gpsState, setGpsState] = useState(gpsService.state);

  // Simulation State
  const [simulationState, setSimulationState] = useState(simulationService.getState());

  // Dynamic Route Plan
  const [routePlan, setRoutePlan] = useState(null);

  // Settings & State References to avoid stale closures and teardowns
  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const routePlanRef = useRef(routePlan);
  useEffect(() => {
    routePlanRef.current = routePlan;
  }, [routePlan]);

  const trackingModeRef = useRef(trackingMode);
  useEffect(() => {
    trackingModeRef.current = trackingMode;
  }, [trackingMode]);

  // Subscribe to GPS Service
  useEffect(() => {
    return gpsService.subscribe(setGpsState);
  }, []);

  // Distance & Time Metrics
  const tripTimes = estimateTripTimes(
    routePlan?.optimizedDistanceKm || 0,
    routePlan?.targetCount || 0,
    settings.truckSpeedKmh,
    settings.collectionDurationMins
  );

  const savings = calculateSavingsMetrics(
    routePlan?.baselineDistanceKm || 2.13,
    routePlan?.optimizedDistanceKm || 0,
    settings.fuelEfficiencyKmPerL,
    settings.fuelPricePerL,
    settings.co2FactorKgPerL
  );

  const savingsRef = useRef(savings);
  useEffect(() => {
    savingsRef.current = savings;
  }, [savings]);

  // Subscribe to Simulation Service (registered once, handles trip logging safely)
  const prevSimStatusRef = useRef(simulationService.status);
  useEffect(() => {
    return simulationService.subscribe((state) => {
      setSimulationState(state);

      const wasRunning = prevSimStatusRef.current === 'running' || prevSimStatusRef.current === 'paused';
      prevSimStatusRef.current = state.status;

      // Record trip in history log strictly on transition to completed
      if (wasRunning && state.status === 'completed' && routePlanRef.current?.requiresCollection) {
        const curPlan = routePlanRef.current;
        const curSavings = savingsRef.current || {};
        const newTrip = storageService.recordTripCompletion({
          stopsCount: curPlan.targetCount,
          stopsSummary: curPlan.routeSummary,
          distanceKm: curPlan.optimizedDistanceKm,
          distanceSavedKm: curSavings.distanceSavedKm || 0,
          fuelSavedL: curSavings.fuelSavedLiters || 0,
          costSavedInr: curSavings.moneySavedInr || 0,
          co2SavedKg: curSavings.co2ReductionKg || 0,
          mode: trackingModeRef.current === 'simulation' ? 'Simulated' : 'Hardware GPS'
        });
        setTripHistory(newTrip);
      }
    });
  }, []);

  // Serial Service Callbacks (registered once on mount)
  useEffect(() => {
    serialService.onData((values, rawLine) => {
      const nowStr = new Date().toLocaleTimeString();
      const currentSettings = settingsRef.current || {};
      const emptyDist = currentSettings.emptyDistanceCm || 10.0;
      const fullDist = currentSettings.fullDistanceCm || 3.0;

      setBins(prev => prev.map((b, i) => {
        const rawFill = values[i]; // number or null (null = invalid sensor)

        if (rawFill === null || rawFill === undefined) {
          // Sensor returned -1.0 (timeout/invalid). Flag bin with error badge
          return {
            ...b,
            sensorError: true,
            source: 'hardware',
            lastUpdated: nowStr
          };
        }

        const fill = rawFill;
        const dist = Math.max(
          fullDist,
          Number((emptyDist - ((fill / 100) * (emptyDist - fullDist))).toFixed(1))
        );

        return {
          ...b,
          fillPercentage: fill,
          distanceCm: dist,
          sensorError: false,
          source: 'hardware',
          lastUpdated: nowStr
        };
      }));

      setRecentSerialLogs(prev => [rawLine, ...prev.slice(0, 19)]);
    });

    serialService.onDistance((distances, rawLine) => {
      setBins(prev => prev.map((b, i) => {
        const d = distances[i];
        if (d === null || d === undefined) {
          return { ...b, sensorError: true };
        }
        return { ...b, distanceCm: d };
      }));
      setRecentSerialLogs(prev => [rawLine, ...prev.slice(0, 19)]);
    });

    serialService.onStatusChange(({ isConnected }) => {
      setIsSerialConnected(isConnected);
    });

    return () => {
      serialService.disconnect();
    };
  }, []);

  // Subscribe to Stop Collection Events (empties bin to 0% in simulation mode)
  useEffect(() => {
    return simulationService.onStopCollected((stopId) => {
      const nowStr = new Date().toLocaleTimeString();
      setBins(prev => prev.map(b => {
        if (b.id === stopId) {
          const isSim = trackingModeRef.current === 'simulation' || b.source === 'simulation';
          if (isSim) {
            const emptyDist = settingsRef.current?.emptyDistanceCm || 10.0;
            return {
              ...b,
              fillPercentage: 0,
              distanceCm: emptyDist,
              source: 'simulation',
              lastUpdated: nowStr
            };
          }
        }
        return b;
      }));
    });
  }, []);

  // Extract a sorted fingerprint of bin IDs that currently require pickup (> threshold and no error)
  const getCriticalBinsKey = (binList, threshold) => {
    // If simulation is running or paused, retain active trip stops so emptying bins doesn't cancel route
    const activeRouteStopIds = (simulationService.status === 'running' || simulationService.status === 'paused')
      ? simulationService.collectionStops.filter(s => s.id !== 'depot').map(s => s.id)
      : [];

    const criticalIds = binList
      .filter(b => !b.sensorError && b.fillPercentage !== null && b.fillPercentage !== undefined && b.fillPercentage > threshold)
      .map(b => b.id);

    return Array.from(new Set([...criticalIds, ...activeRouteStopIds])).sort().join(',');
  };

  const prevCriticalKeyRef = useRef(null);
  const prevLocationsRef = useRef(locations);
  const prevThresholdRef = useRef(settings.collectionThreshold);

  // Recalculate Dynamic Route ONLY when collection-required stops change, locations change, or threshold changes
  useEffect(() => {
    const currentCriticalKey = getCriticalBinsKey(bins, settings.collectionThreshold);
    const criticalChanged = prevCriticalKeyRef.current !== currentCriticalKey;
    const locationsChanged = prevLocationsRef.current !== locations;
    const thresholdChanged = prevThresholdRef.current !== settings.collectionThreshold;

    if (criticalChanged || locationsChanged || thresholdChanged || routePlan === null) {
      prevCriticalKeyRef.current = currentCriticalKey;
      prevLocationsRef.current = locations;
      prevThresholdRef.current = settings.collectionThreshold;

      let isCurrent = true;
      computeOptimizedRoutePlan(bins, locations, settings.collectionThreshold).then(plan => {
        if (!isCurrent) return;
        setRoutePlan(plan);

        // Notify simulation engine safely if truck is actively moving
        if (simulationService.status === 'running' || simulationService.status === 'paused') {
          simulationService.handleRouteRecalculation(plan.stops, plan.routeCoordinates || null);
        }
      }).catch(err => {
        console.error('[RouteOptimizer Error]:', err);
      });

      return () => {
        isCurrent = false;
      };
    }
  }, [bins, locations, settings.collectionThreshold, routePlan]);

  // Explicit user-triggered route recalculation (e.g. from RoutePlannerPage)
  const handleExplicitRecalculateRoute = useCallback(async () => {
    const threshold = settings.collectionThreshold;
    const plan = await computeOptimizedRoutePlan(bins, locations, threshold);
    prevCriticalKeyRef.current = getCriticalBinsKey(bins, threshold);
    prevLocationsRef.current = locations;
    prevThresholdRef.current = threshold;
    setRoutePlan(plan);

    if (simulationService.status === 'running' || simulationService.status === 'paused') {
      simulationService.handleRouteRecalculation(plan.stops, plan.routeCoordinates || null);
    }
  }, [bins, locations, settings.collectionThreshold]);

  // Truck Position: Simulated Position vs Hardware GPS
  const currentTruckPosition = trackingMode === 'hardware_gps'
    ? (gpsState.hasValidFix
        ? { lat: gpsState.latitude, lon: gpsState.longitude, schematic: null }
        : { lat: gpsState.latitude || locations.depot.lat, lon: gpsState.longitude || locations.depot.lon, schematic: null })
    : (simulationState.currentPosition || {
        lat: locations.depot.lat,
        lon: locations.depot.lon,
        schematic: locations.depot.schematic
      });

  // Handlers
  const handleConnectSerial = async () => {
    const res = await serialService.connect(9600);
    if (!res.success) {
      setIsSerialModalOpen(true);
    }
  };

  const handleDisconnectSerial = () => {
    serialService.disconnect();
  };

  const handleInjectTestPacket = (line) => {
    serialService.handleIncomingChunk(line + '\r\n');
  };

  const handleSliderChange = (binId, fill) => {
    const nowStr = new Date().toLocaleTimeString();
    setBins(prev => prev.map(b => {
      if (b.id === binId) {
        const emptyDist = settings.emptyDistanceCm || 8.0;
        const fullDist = settings.fullDistanceCm || 3.5;
        const dist = Math.max(fullDist, Number((emptyDist - ((fill / 100) * (emptyDist - fullDist))).toFixed(1)));
        return {
          ...b,
          fillPercentage: fill,
          distanceCm: dist,
          source: 'simulation',
          lastUpdated: nowStr
        };
      }
      return b;
    }));
  };

  const handleApplyPreset = (key) => {
    const preset = PRESET_SCENARIOS[key];
    if (!preset) return;
    const nowStr = new Date().toLocaleTimeString();
    setBins(prev => prev.map((b, i) => {
      const fill = preset.readings[i];
      const emptyDist = settings.emptyDistanceCm || 8.0;
      const fullDist = settings.fullDistanceCm || 3.5;
      const dist = Math.max(fullDist, Number((emptyDist - ((fill / 100) * (emptyDist - fullDist))).toFixed(1)));
      return {
        ...b,
        fillPercentage: fill,
        distanceCm: dist,
        source: 'simulation',
        lastUpdated: nowStr
      };
    }));
  };

  const handleResetAllBins = () => {
    const nowStr = new Date().toLocaleTimeString();
    // Compute a realistic "mostly empty" distance using current calibration
    // so the reset state is consistent with the configured bin dimensions.
    const emptyDist = settings.emptyDistanceCm || 20.0;
    const fullDist  = settings.fullDistanceCm  || 3.5;
    const resetFill = 20; // 20% fill on reset
    const resetDist = Math.max(
      fullDist,
      Number((emptyDist - ((resetFill / 100) * (emptyDist - fullDist))).toFixed(1))
    );
    setBins(prev => prev.map(b => ({
      ...b,
      fillPercentage: resetFill,
      distanceCm: resetDist,
      source: 'simulation',
      lastUpdated: nowStr
    })));
    simulationService.reset();
  };

  const handleStartSim = () => {
    if (routePlan?.stops) {
      // Pass road geometry (OSRM polyline) so the truck follows actual roads
      simulationService.start(routePlan.stops, routePlan.routeCoordinates || null);
    }
  };

  const handlePauseSim = () => simulationService.pause();
  const handleResumeSim = () => simulationService.resume();
  const handleResetSim = () => simulationService.reset();
  const handleSpeedChange = (mult) => simulationService.setSpeed(mult);

  const handleSaveSettings = (newSettings) => {
    setSettings(newSettings);
    storageService.saveSettings(newSettings);
  };

  const handleResetSettings = () => {
    const def = storageService.resetSettings();
    setSettings(def);
    setLocations(storageService.getLocations());
    return def;
  };

  const handleSaveLocations = (newLocs) => {
    setLocations(newLocs);
    storageService.saveLocations(newLocs);
  };

  const criticalCount = bins.filter(b => !b.sensorError && b.fillPercentage > settings.collectionThreshold).length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      
      {/* Top Navbar */}
      <Navbar
        systemStatus={{
          hasGpsFix: gpsState.hasValidFix,
          criticalCount,
          trackingMode
        }}
        onConnectSerial={handleConnectSerial}
        onDisconnectSerial={handleDisconnectSerial}
        isSerialConnected={isSerialConnected}
        isSerialSupported={isSerialSupported}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
      />

      <div className="flex-1 flex">
        {/* Sidebar */}
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          mobileMenuOpen={mobileMenuOpen}
          setMobileMenuOpen={setMobileMenuOpen}
          criticalCount={criticalCount}
        />

        {/* Main Content Area */}
        <main className="flex-1 p-4 lg:p-7 max-w-7xl mx-auto w-full">
          {activeTab === 'overview' && (
            <OverviewPage
              bins={bins}
              routePlan={routePlan}
              locations={locations}
              truckPosition={currentTruckPosition}
              visitedStopIds={simulationState.visitedStopIds}
              simulationState={simulationState}
              onStartSim={handleStartSim}
              onPauseSim={handlePauseSim}
              onResumeSim={handleResumeSim}
              onResetSim={handleResetSim}
              onSpeedChange={handleSpeedChange}
              tripTimes={tripTimes}
              savings={savings}
              isSerialConnected={isSerialConnected}
              trackingMode={trackingMode}
              setActiveTab={setActiveTab}
            />
          )}

          {activeTab === 'monitoring' && (
            <LiveMonitoringPage
              bins={bins}
              onSliderChange={handleSliderChange}
              isSerialConnected={isSerialConnected}
              isSerialSupported={isSerialSupported}
              onConnectSerial={handleConnectSerial}
              onDisconnectSerial={handleDisconnectSerial}
              recentSerialLogs={recentSerialLogs}
              onOpenSerialModal={() => setIsSerialModalOpen(true)}
              onResetAllBins={handleResetAllBins}
            />
          )}

          {activeTab === 'planner' && (
            <RoutePlannerPage
              bins={bins}
              routePlan={routePlan}
              tripTimes={tripTimes}
              savings={savings}
              onRecalculateRoute={handleExplicitRecalculateRoute}
              setActiveTab={setActiveTab}
            />
          )}

          {activeTab === 'tracking' && (
            <TruckTrackingPage
              locations={locations}
              bins={bins}
              routePlan={routePlan}
              truckPosition={currentTruckPosition}
              visitedStopIds={simulationState.visitedStopIds}
              simulationState={simulationState}
              onStartSim={handleStartSim}
              onPauseSim={handlePauseSim}
              onResumeSim={handleResumeSim}
              onResetSim={handleResetSim}
              onSpeedChange={handleSpeedChange}
              gpsState={gpsState}
              trackingMode={trackingMode}
              setTrackingMode={setTrackingMode}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsPage
              bins={bins}
              tripHistory={tripHistory}
              savings={savings}
            />
          )}

          {activeTab === 'demo' && (
            <DemoModePage
              bins={bins}
              onApplyPreset={handleApplyPreset}
              onSliderChange={handleSliderChange}
              onResetAllBins={handleResetAllBins}
              simulationState={simulationState}
              onStartSim={handleStartSim}
              onPauseSim={handlePauseSim}
              onResumeSim={handleResumeSim}
              onResetSim={handleResetSim}
              setActiveTab={setActiveTab}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsPage
              settings={settings}
              locations={locations}
              onSaveSettings={handleSaveSettings}
              onResetSettings={handleResetSettings}
              onSaveLocations={handleSaveLocations}
            />
          )}
        </main>
      </div>

      {/* Web Serial Connection & Stream Test Modal */}
      <SerialModal
        isOpen={isSerialModalOpen}
        onClose={() => setIsSerialModalOpen(false)}
        onConnect={handleConnectSerial}
        onDisconnect={handleDisconnectSerial}
        isConnected={isSerialConnected}
        isSupported={isSerialSupported}
        onInjectTestPacket={handleInjectTestPacket}
        recentSerialLogs={recentSerialLogs}
      />

    </div>
  );
}
