/**
 * NEO-6M GPS Receiver & Parser Service
 * 
 * Handles incoming NMEA sentences ($GPRMC, $GPGGA) or parsed JSON telemetry
 * from NEO-6M GPS modules via Web Serial or Bridge.
 */

class GPSService {
  constructor() {
    this.state = {
      isConnected: false,
      hasValidFix: false,
      latitude: null,
      longitude: null,
      speedKmh: 0,
      satellites: 0,
      altitudeMeters: null,
      lastUpdated: null,
      rawSentence: '',
      statusMessage: 'GPS Signal Unavailable'
    };
    this.listeners = new Set();
  }

  subscribe(callback) {
    this.listeners.add(callback);
    callback(this.state);
    return () => this.listeners.delete(callback);
  }

  notify() {
    for (const cb of this.listeners) {
      cb({ ...this.state });
    }
  }

  /**
   * Convert NMEA coordinate format (ddmm.mmmm) to decimal degrees
   */
  convertNmeaToDecimal(raw, direction) {
    if (!raw || isNaN(parseFloat(raw))) return null;
    const value = parseFloat(raw);
    const degrees = Math.floor(value / 100);
    const minutes = value % 100;
    let decimal = degrees + (minutes / 60);
    if (direction === 'S' || direction === 'W') {
      decimal = -decimal;
    }
    return Number(decimal.toFixed(6));
  }

  /**
   * Parse GPS telemetry line from Arduino firmware.
   * Format: GPS:lat,lon,speed_kmh,satellites,fix
   * Example: GPS:12.971600,77.594600,0.0,6,1
   */
  parseGpsLine(line) {
    if (!line || typeof line !== 'string') return false;
    const trimmed = line.trim();
    if (!trimmed.startsWith('GPS:')) return false;

    const parts = trimmed.substring(4).split(',');
    if (parts.length < 5) return false;

    const lat = parseFloat(parts[0]);
    const lon = parseFloat(parts[1]);
    const speed = parseFloat(parts[2]) || 0;
    const sats = parseInt(parts[3], 10) || 0;
    const hasFix = parts[4].trim() === '1';

    if (isNaN(lat) || isNaN(lon)) return false;
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return false;

    this.state.satellites = sats;
    this.state.speedKmh = speed;
    this.state.lastUpdated = new Date().toISOString();

    if (hasFix) {
      this.state.hasValidFix = true;
      this.state.latitude = Number(lat.toFixed(6));
      this.state.longitude = Number(lon.toFixed(6));
      this.state.statusMessage = `Live NEO-6M Fix (${sats} satellites)`;
    } else {
      this.state.hasValidFix = false;
      this.state.statusMessage = sats > 0
        ? `NEO-6M Searching… (${sats} satellites visible)`
        : 'NEO-6M Searching for Satellites…';
    }

    this.notify();
    return hasFix;
  }

  /**
   * Parse standard NMEA strings:
   * $GPRMC,123519,A,4807.038,N,01131.000,E,022.4,084.4,230394,003.1,W*6A
   * $GPGGA,123519,4807.038,N,01131.000,E,1,08,0.9,545.4,M,46.9,M,,*47
   */
  parseNmeaSentence(sentence) {
    if (!sentence || typeof sentence !== 'string') return false;
    const clean = sentence.trim();
    if (!clean.startsWith('$')) return false;

    this.state.rawSentence = clean;

    const parts = clean.split(',');
    const header = parts[0].toUpperCase();

    if (header === '$GPRMC' || header === '$GNRMC') {
      const status = parts[2]; // 'A' = Active/Valid, 'V' = Void/Invalid
      if (status === 'A') {
        const lat = this.convertNmeaToDecimal(parts[3], parts[4]);
        const lon = this.convertNmeaToDecimal(parts[5], parts[6]);
        const speedKnots = parseFloat(parts[7]) || 0;
        const speedKmh = Number((speedKnots * 1.852).toFixed(1));

        if (lat !== null && lon !== null) {
          this.state.hasValidFix = true;
          this.state.latitude = lat;
          this.state.longitude = lon;
          this.state.speedKmh = speedKmh;
          this.state.lastUpdated = new Date().toISOString();
          this.state.statusMessage = 'Valid NEO-6M Satellite Lock';
          this.notify();
          return true;
        }
      } else {
        this.state.hasValidFix = false;
        this.state.statusMessage = 'NEO-6M Searching for Satellites...';
        this.notify();
        return false;
      }
    } else if (header === '$GPGGA' || header === '$GNGGA') {
      const fixQuality = parseInt(parts[6], 10) || 0;
      const sats = parseInt(parts[7], 10) || 0;
      this.state.satellites = sats;

      if (fixQuality > 0) {
        const lat = this.convertNmeaToDecimal(parts[2], parts[3]);
        const lon = this.convertNmeaToDecimal(parts[4], parts[5]);
        const alt = parseFloat(parts[9]) || 0;

        if (lat !== null && lon !== null) {
          this.state.hasValidFix = true;
          this.state.latitude = lat;
          this.state.longitude = lon;
          this.state.altitudeMeters = alt;
          this.state.lastUpdated = new Date().toISOString();
          this.state.statusMessage = `Locked (${sats} Satellites)`;
          this.notify();
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Process structured telemetry JSON from microcontroller or USB forwarder
   */
  processJsonTelemetry(data) {
    if (!data || typeof data !== 'object') return false;
    const { lat, lon, speed_kmh, satellites, hasFix } = data;

    if (typeof lat === 'number' && typeof lon === 'number') {
      if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
        this.state.hasValidFix = hasFix !== undefined ? Boolean(hasFix) : true;
        this.state.latitude = Number(lat.toFixed(6));
        this.state.longitude = Number(lon.toFixed(6));
        this.state.speedKmh = typeof speed_kmh === 'number' ? speed_kmh : 0;
        this.state.satellites = typeof satellites === 'number' ? satellites : 6;
        this.state.lastUpdated = new Date().toISOString();
        this.state.statusMessage = this.state.hasValidFix ? 'Live Hardware GPS Fix' : 'GPS Fix Lost';
        this.notify();
        return true;
      }
    }

    return false;
  }

  /**
   * Reset GPS state to initial standby
   */
  reset() {
    this.state = {
      isConnected: false,
      hasValidFix: false,
      latitude: null,
      longitude: null,
      speedKmh: 0,
      satellites: 0,
      altitudeMeters: null,
      lastUpdated: null,
      rawSentence: '',
      statusMessage: 'GPS Signal Unavailable'
    };
    this.notify();
  }
}

export const gpsService = new GPSService();
