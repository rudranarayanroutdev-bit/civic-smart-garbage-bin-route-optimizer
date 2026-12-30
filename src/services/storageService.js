/**
 * Local Storage Persistence Service
 * Manages user settings, trip history logs, and historical analytics data.
 */

import { DEFAULT_SETTINGS } from '../config/constants';
import { DEFAULT_LOCATIONS } from '../config/locations';

const KEYS = {
  SETTINGS: 'smart_bin_settings_v2',
  LOCATIONS: 'smart_bin_locations_v2',
  TRIP_HISTORY: 'smart_bin_trips_v2',
  FILL_HISTORY: 'smart_bin_fill_history_v2'
};

class StorageService {
  getSettings() {
    try {
      const data = localStorage.getItem(KEYS.SETTINGS);
      if (!data) return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));

      const saved = JSON.parse(data);

      // Migration guard: If legacy 20.0cm/22.0cm was stored or binCalibrations missing,
      // update to small cardboard dustbin defaults (10cm empty, 3cm full).
      if (!saved.binCalibrations || saved.emptyDistanceCm === 20.0 || saved.emptyDistanceCm === 22.0) {
        saved.emptyDistanceCm = DEFAULT_SETTINGS.emptyDistanceCm;
        saved.fullDistanceCm = DEFAULT_SETTINGS.fullDistanceCm;
        saved.binCalibrations = JSON.parse(JSON.stringify(DEFAULT_SETTINGS.binCalibrations));
        try {
          localStorage.setItem(KEYS.SETTINGS, JSON.stringify({ ...DEFAULT_SETTINGS, ...saved }));
        } catch { /* ignore write errors */ }
      }

      return { ...DEFAULT_SETTINGS, ...saved };
    } catch {
      return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    }
  }

  saveSettings(settings) {
    try {
      localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
      return true;
    } catch {
      return false;
    }
  }

  resetSettings() {
    try {
      localStorage.removeItem(KEYS.SETTINGS);
      localStorage.removeItem(KEYS.LOCATIONS);
      return { ...DEFAULT_SETTINGS };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  getLocations() {
    try {
      const data = localStorage.getItem(KEYS.LOCATIONS);
      return data ? JSON.parse(data) : JSON.parse(JSON.stringify(DEFAULT_LOCATIONS));
    } catch {
      return JSON.parse(JSON.stringify(DEFAULT_LOCATIONS));
    }
  }

  saveLocations(locations) {
    try {
      localStorage.setItem(KEYS.LOCATIONS, JSON.stringify(locations));
      return true;
    } catch {
      return false;
    }
  }

  getTripHistory() {
    try {
      const data = localStorage.getItem(KEYS.TRIP_HISTORY);
      if (data) return JSON.parse(data);
    } catch {}

    // Initial realistic demonstration trip logs for review
    const initialLogs = [
      {
        id: 'trip_101',
        timestamp: new Date(Date.now() - 3600000 * 5).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        stopsCount: 2,
        stopsSummary: 'Depot → House 3 → House 5 → Depot',
        distanceKm: 1.85,
        distanceSavedKm: 0.65,
        fuelSavedL: 0.08,
        costSavedInr: 8,
        co2SavedKg: 0.21,
        mode: 'Simulated'
      },
      {
        id: 'trip_102',
        timestamp: new Date(Date.now() - 3600000 * 2).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        stopsCount: 3,
        stopsSummary: 'Depot → House 1 → House 2 → House 4 → Depot',
        distanceKm: 2.10,
        distanceSavedKm: 0.40,
        fuelSavedL: 0.05,
        costSavedInr: 5,
        co2SavedKg: 0.13,
        mode: 'Simulated'
      }
    ];
    this.saveTripHistory(initialLogs);
    return initialLogs;
  }

  saveTripHistory(trips) {
    try {
      localStorage.setItem(KEYS.TRIP_HISTORY, JSON.stringify(trips.slice(0, 50))); // Keep last 50
    } catch {}
  }

  recordTripCompletion(tripData) {
    const history = this.getTripHistory();
    const newEntry = {
      id: `trip_${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      ...tripData
    };
    const updated = [newEntry, ...history];
    this.saveTripHistory(updated);
    return updated;
  }
}

export const storageService = new StorageService();
