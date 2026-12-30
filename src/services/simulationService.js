/**
 * Simulated Truck Movement Engine
 * 
 * Animates the garbage collection truck along the EXACT street geometry returned by OSRM.
 * Features:
 * - 60 FPS smooth movement via requestAnimationFrame
 * - Turn-by-turn road heading / bearing calculation for truck rotation
 * - Curbside waypoint arrival detection for all houses H1–H5
 * - Brief collection dwell pause at each collection stop with visual notification
 * - Dynamic rerouting support preserving current road position and already-collected stops
 * - 1x, 2x, 5x speed multiplier controls
 * - Independent collection completion events
 */

import { calculateHaversineDistance } from '../utils/distance.js';

/**
 * Calculate geographical bearing (angle in degrees 0–360) between two coordinates
 */
export function calculateBearing(lat1, lon1, lat2, lon2) {
  if (lat1 === lat2 && lon1 === lon2) return 0;
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const lat1Rad = lat1 * (Math.PI / 180);
  const lat2Rad = lat2 * (Math.PI / 180);

  const y = Math.sin(dLon) * Math.cos(lat2Rad);
  const x =
    Math.cos(lat1Rad) * Math.sin(lat2Rad) -
    Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(dLon);

  const deg = (Math.atan2(y, x) * 180) / Math.PI;
  return (deg + 360) % 360;
}

class SimulationService {
  constructor() {
    this.animationFrameId = null;
    this.timerId = null; // Node fallback
    this.status = 'idle'; // 'idle' | 'running' | 'paused' | 'completed'
    this.speedMultiplier = 1.0;

    this.stepIndex = 0;
    this.subStep = 0.0;
    this.interpolatedPath = [];
    this.collectionStops = [];
    this.arrivalWaypoints = [];
    this.visitedStopIds = new Set();

    this.currentPosition = null; // { lat, lon, heading, schematic }
    this.currentStop = null;
    this.nextStop = null;
    this.collectingStop = null;
    this.progressPercent = 0;

    this.dwellUntil = 0; // Timestamp until which truck pauses for collection
    this.lastFrameTime = 0;

    this.listeners = new Set();
    this.stopCollectedCallbacks = new Set();
  }

  subscribe(callback) {
    this.listeners.add(callback);
    callback(this.getState());
    return () => this.listeners.delete(callback);
  }

  onStopCollected(callback) {
    this.stopCollectedCallbacks.add(callback);
    return () => this.stopCollectedCallbacks.delete(callback);
  }

  notify() {
    const state = this.getState();
    for (const cb of this.listeners) {
      cb(state);
    }
  }

  getState() {
    return {
      status: this.status,
      speedMultiplier: this.speedMultiplier,
      currentPosition: this.currentPosition,
      currentStop: this.currentStop,
      nextStop: this.nextStop,
      collectingStop: this.collectingStop,
      progressPercent: this.progressPercent,
      visitedStopIds: Array.from(this.visitedStopIds),
      isCompleted: this.status === 'completed'
    };
  }

  setSpeed(multiplier) {
    this.speedMultiplier = Math.max(0.5, Math.min(10.0, multiplier));
    this.notify();
  }

  /**
   * Resample OSRM road coordinates into uniform ~8-meter segments for smooth animation.
   * Also computes heading angle for each segment.
   */
  resampleRoadPath(roadCoords, stops) {
    if (!roadCoords || roadCoords.length < 2) return [];

    const path = [];
    const targetStepKm = 0.008; // ~8 meters per animation step

    for (let i = 0; i < roadCoords.length - 1; i++) {
      const p1 = roadCoords[i];
      const p2 = roadCoords[i + 1];
      const dist = calculateHaversineDistance(p1[0], p1[1], p2[0], p2[1]);
      const heading = Math.round(calculateBearing(p1[0], p1[1], p2[0], p2[1]));

      const subSteps = Math.max(1, Math.round(dist / targetStepKm));
      for (let s = 0; s < subSteps; s++) {
        const t = s / subSteps;
        path.push({
          lat: Number((p1[0] + (p2[0] - p1[0]) * t).toFixed(6)),
          lon: Number((p1[1] + (p2[1] - p1[1]) * t).toFixed(6)),
          heading,
          schematic: null
        });
      }
    }

    const lastCoord = roadCoords[roadCoords.length - 1];
    const prevCoord = roadCoords[roadCoords.length - 2] || lastCoord;
    const finalHeading = Math.round(calculateBearing(prevCoord[0], prevCoord[1], lastCoord[0], lastCoord[1]));

    path.push({
      lat: Number(lastCoord[0].toFixed(6)),
      lon: Number(lastCoord[1].toFixed(6)),
      heading: finalHeading,
      schematic: null
    });

    return path;
  }

  /**
   * Interpolate intermediate coordinates for 2D schematic canvas mode
   */
  generateSchematicPath(stops, stepsPerSegment = 25) {
    if (!stops || stops.length < 2) return [];

    const path = [];
    for (let i = 0; i < stops.length - 1; i++) {
      const from = stops[i];
      const to = stops[i + 1];

      for (let s = 0; s < stepsPerSegment; s++) {
        const t = s / stepsPerSegment;
        const lat = from.lat + (to.lat - from.lat) * t;
        const lon = from.lon + (to.lon - from.lon) * t;

        const x = from.schematic && to.schematic
          ? from.schematic.x + (to.schematic.x - from.schematic.x) * t
          : null;
        const y = from.schematic && to.schematic
          ? from.schematic.y + (to.schematic.y - from.schematic.y) * t
          : null;

        const heading = Math.round(calculateBearing(from.lat, from.lon, to.lat, to.lon));

        path.push({
          lat: Number(lat.toFixed(6)),
          lon: Number(lon.toFixed(6)),
          heading,
          schematic: x !== null ? { x: Math.round(x), y: Math.round(y) } : null,
          currentStop: from,
          nextStop: to
        });
      }
    }

    const last = stops[stops.length - 1];
    path.push({
      lat: last.lat,
      lon: last.lon,
      heading: 0,
      schematic: last.schematic || null,
      currentStop: last,
      nextStop: null
    });

    return path;
  }

  /**
   * Pre-calculates the exact curbside waypoint index along the road path where each
   * collection stop is reached in sequence.
   */
  computeArrivalWaypoints(path, stops) {
    if (!path || path.length === 0 || !stops || stops.length === 0) return [];

    const waypoints = [];
    let searchStartIdx = 0;

    // Depot is waypoint 0
    waypoints.push({
      stop: stops[0],
      pathIndex: 0,
      isDepot: true,
      stopIndex: 0
    });

    for (let s = 1; s < stops.length; s++) {
      const targetStop = stops[s];

      if (s === stops.length - 1) {
        // Final return to depot
        waypoints.push({
          stop: targetStop,
          pathIndex: path.length - 1,
          isDepot: true,
          stopIndex: s
        });
        continue;
      }

      // Find closest waypoint on path forward from searchStartIdx
      let bestIdx = searchStartIdx;
      let minDistance = Infinity;

      for (let i = searchStartIdx; i < path.length; i++) {
        const pt = path[i];
        const dist = calculateHaversineDistance(pt.lat, pt.lon, targetStop.lat, targetStop.lon);
        if (dist < minDistance) {
          minDistance = dist;
          bestIdx = i;
        }
      }

      waypoints.push({
        stop: targetStop,
        pathIndex: bestIdx,
        distanceMeters: Math.round(minDistance * 1000),
        isDepot: false,
        stopIndex: s
      });

      // Advance search window for the subsequent stop
      searchStartIdx = Math.min(path.length - 1, bestIdx + 1);
    }

    return waypoints;
  }

  /**
   * Start or restart simulation along full road geometry.
   */
  start(stops, routeCoordinates) {
    this.stop();

    if (!stops || stops.length < 2) {
      console.warn('[Simulation]: At least 2 stops required to start trip');
      return;
    }

    this.collectionStops = stops;
    this.visitedStopIds = new Set([stops[0].id]); // Depot visited at start

    if (routeCoordinates && routeCoordinates.length >= 2) {
      this.interpolatedPath = this.resampleRoadPath(routeCoordinates, stops);
    } else {
      this.interpolatedPath = this.generateSchematicPath(stops, 25);
    }

    if (this.interpolatedPath.length === 0) {
      return;
    }

    // Map each house to its curbside arrival waypoint
    this.arrivalWaypoints = this.computeArrivalWaypoints(this.interpolatedPath, stops);

    this.stepIndex = 0;
    this.subStep = 0.0;
    this.dwellUntil = 0;
    this.collectingStop = null;
    this.status = 'running';

    const firstPoint = this.interpolatedPath[0];
    this.currentPosition = {
      lat: firstPoint.lat,
      lon: firstPoint.lon,
      heading: firstPoint.heading || 0,
      schematic: firstPoint.schematic
    };

    this.currentStop = stops[0];
    this.nextStop = stops[1] || stops[0];
    this.progressPercent = 0;

    this.lastFrameTime = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    this.runLoop();
    this.notify();
  }

  runLoop() {
    const isBrowser = typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function';

    const tick = (now) => {
      if (this.status !== 'running') {
        return;
      }

      const currentTime = now || (typeof performance !== 'undefined' ? performance.now() : Date.now());
      const deltaMs = Math.min(100, Math.max(1, currentTime - (this.lastFrameTime || currentTime)));
      this.lastFrameTime = currentTime;

      // 1. Check if truck is currently dwelling (stopping briefly to collect bin)
      if (this.dwellUntil > 0) {
        if (currentTime < this.dwellUntil) {
          // Still dwelling
          this.scheduleNextTick(tick, isBrowser);
          return;
        } else {
          // Dwell finished, resume driving
          this.dwellUntil = 0;
          this.collectingStop = null;
          this.notify();
        }
      }

      // 2. Check if reached destination (Depot return)
      if (this.stepIndex >= this.interpolatedPath.length - 1) {
        this.stepIndex = this.interpolatedPath.length - 1;
        const finalPoint = this.interpolatedPath[this.stepIndex];
        this.currentPosition = {
          lat: finalPoint.lat,
          lon: finalPoint.lon,
          heading: finalPoint.heading || 0,
          schematic: finalPoint.schematic
        };
        this.progressPercent = 100;
        this.status = 'completed';

        const finalStop = this.collectionStops[this.collectionStops.length - 1];
        if (finalStop) {
          this.visitedStopIds.add(finalStop.id);
          this.currentStop = finalStop;
        }
        this.nextStop = null;
        this.collectingStop = null;
        this.notify();
        return;
      }

      // 3. Advance step according to speed multiplier
      // Base speed: ~25 steps per second at 1x
      const stepsToAdvance = (25 * this.speedMultiplier * (deltaMs / 1000));
      this.subStep += stepsToAdvance;

      while (this.subStep >= 1.0 && this.stepIndex < this.interpolatedPath.length - 1) {
        this.subStep -= 1.0;
        this.stepIndex++;

        // Check if this stepIndex matches any curbside arrival waypoint
        for (const wp of this.arrivalWaypoints) {
          if (!wp.isDepot && !this.visitedStopIds.has(wp.stop.id)) {
            if (this.stepIndex >= wp.pathIndex) {
              // Reached house collection point!
              this.visitedStopIds.add(wp.stop.id);
              this.currentStop = wp.stop;
              this.collectingStop = wp.stop;

              // Find the next upcoming stop
              const nextWp = this.arrivalWaypoints.find(w => w.stopIndex === wp.stopIndex + 1);
              this.nextStop = nextWp ? nextWp.stop : null;

              // Trigger brief collection dwell (1.2s at 1x, faster on 2x/5x)
              const dwellDurationMs = Math.round(1200 / Math.min(2.0, this.speedMultiplier));
              this.dwellUntil = currentTime + dwellDurationMs;

              // Notify stop collection callbacks
              for (const cb of this.stopCollectedCallbacks) {
                try {
                  cb(wp.stop.id, wp.stop);
                } catch (e) {
                  console.error('[Simulation]: Error in onStopCollected callback:', e);
                }
              }

              break; // Handle one dwell at a time
            }
          }
        }

        if (this.dwellUntil > 0) {
          break;
        }
      }

      const point = this.interpolatedPath[this.stepIndex];
      if (point) {
        this.currentPosition = {
          lat: point.lat,
          lon: point.lon,
          heading: point.heading || 0,
          schematic: point.schematic
        };
      }

      // Update current / next target display
      const upcomingWp = this.arrivalWaypoints.find(
        wp => !this.visitedStopIds.has(wp.stop.id) || wp.isDepot && wp.pathIndex > this.stepIndex
      );
      if (upcomingWp) {
        this.nextStop = upcomingWp.stop;
      }

      this.progressPercent = Math.min(
        100,
        Math.round((this.stepIndex / Math.max(1, this.interpolatedPath.length - 1)) * 100)
      );

      this.notify();
      this.scheduleNextTick(tick, isBrowser);
    };

    this.scheduleNextTick(tick, isBrowser);
  }

  scheduleNextTick(tickFn, isBrowser) {
    if (this.status !== 'running') return;
    if (isBrowser) {
      this.animationFrameId = window.requestAnimationFrame(tickFn);
    } else {
      this.timerId = setTimeout(() => tickFn(), 16);
    }
  }

  pause() {
    if (this.status === 'running') {
      this.cancelRunningLoops();
      this.status = 'paused';
      this.notify();
    }
  }

  resume() {
    if (this.status === 'paused') {
      this.status = 'running';
      this.lastFrameTime = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      this.runLoop();
      this.notify();
    }
  }

  reset() {
    this.stop();
    this.stepIndex = 0;
    this.subStep = 0.0;
    this.dwellUntil = 0;
    this.collectingStop = null;
    this.progressPercent = 0;
    this.visitedStopIds = new Set();
    this.currentPosition = null;
    this.currentStop = null;
    this.nextStop = null;
    this.status = 'idle';
    this.notify();
  }

  stop() {
    this.cancelRunningLoops();
    this.status = 'idle';
  }

  cancelRunningLoops() {
    if (this.animationFrameId) {
      if (typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(this.animationFrameId);
      }
      this.animationFrameId = null;
    }
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  /**
   * Seamlessly updates route when critical houses change mid-trip.
   * Keeps truck at current road coordinate and preserves visited stops!
   */
  handleRouteRecalculation(newStops, newRouteCoordinates) {
    if (!newStops || newStops.length < 2) {
      return;
    }

    if (this.status !== 'running' && this.status !== 'paused') {
      this.collectionStops = newStops;
      return;
    }

    let newPath = [];
    if (newRouteCoordinates && newRouteCoordinates.length >= 2) {
      newPath = this.resampleRoadPath(newRouteCoordinates, newStops);
    } else {
      newPath = this.generateSchematicPath(newStops, 25);
    }

    if (!newPath || newPath.length === 0) {
      return;
    }

    // Find waypoint on new path closest to truck's current position
    let closestIndex = 0;
    if (this.currentPosition && typeof this.currentPosition.lat === 'number') {
      let minDistance = Infinity;
      for (let i = 0; i < newPath.length; i++) {
        const pt = newPath[i];
        const dist = calculateHaversineDistance(
          this.currentPosition.lat,
          this.currentPosition.lon,
          pt.lat,
          pt.lon
        );
        if (dist < minDistance) {
          minDistance = dist;
          closestIndex = i;
        }
      }
    }

    this.collectionStops = newStops;
    this.interpolatedPath = newPath;
    this.arrivalWaypoints = this.computeArrivalWaypoints(newPath, newStops);
    this.stepIndex = closestIndex;
    this.subStep = 0.0;

    const currentPoint = newPath[closestIndex];
    this.currentPosition = {
      lat: currentPoint.lat,
      lon: currentPoint.lon,
      heading: currentPoint.heading || 0,
      schematic: currentPoint.schematic
    };

    this.progressPercent = Math.min(
      99,
      Math.round((this.stepIndex / Math.max(1, newPath.length - 1)) * 100)
    );

    // CRITICAL: Preserve existing visitedStopIds!
    this.notify();
  }
}

export const simulationService = new SimulationService();
