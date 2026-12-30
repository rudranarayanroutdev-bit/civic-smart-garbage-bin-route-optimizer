/**
 * Web Serial API Service for Arduino Uno Communication
 * 
 * Pin configuration on Arduino Uno:
 * - Bin 1: Trigger Pin 2, Echo Pin 3
 * - Bin 2: Trigger Pin 4, Echo Pin 5
 * - Bin 3: Trigger Pin 6, Echo Pin 7
 * - Bin 4: Trigger Pin 8, Echo Pin 9
 * - Bin 5: Trigger Pin 10, Echo Pin 11
 * - NEO-6M GPS TX → Arduino Pin 12 (SoftwareSerial RX)
 * - Green LED: A0  |  Yellow LED: A1  |  Red LED: A2  |  Buzzer: A3
 * 
 * Serial stream at 9600 baud.
 * Machine-readable lines:
 *   DATA:fill1,fill2,fill3,fill4,fill5\r\n   (fill percentages 0–100)
 *   GPS:lat,lon,speed_kmh,satellites,fix\r\n  (fix = 1 if valid, 0 otherwise)
 * Comment/debug lines start with '#' and are silently ignored.
 *
 * IMPORTANT: Close the Arduino Serial Monitor before connecting here.
 * Only one process can own a serial port at a time.
 */

import { parseArduinoDataLine, parseArduinoDistanceLine } from '../utils/validation.js';
import { gpsService } from './gpsService.js';

class SerialService {
  constructor() {
    this.port = null;
    this.reader = null;
    this.readableStreamClosed = null;
    this.isConnected = false;
    this.buffer = '';
    this.onDataCallback = null;
    this.onDistanceCallback = null;
    this.onStatusChangeCallback = null;
    this.onErrorCallback = null;
    this.boundDisconnectHandler = this.handleDeviceDisconnect.bind(this);
  }

  /**
   * Check if the browser supports Web Serial API
   */
  isSupported() {
    return typeof navigator !== 'undefined' && 'serial' in navigator;
  }

  /**
   * Register data callback (receives [v1, v2, v3, v4, v5], rawLine)
   */
  onData(cb) {
    this.onDataCallback = cb;
  }

  /**
   * Register distance callback (receives [d1, d2, d3, d4, d5], rawLine)
   */
  onDistance(cb) {
    this.onDistanceCallback = cb;
  }

  /**
   * Register connection status callback
   */
  onStatusChange(cb) {
    this.onStatusChangeCallback = cb;
  }

  /**
   * Register error callback
   */
  onError(cb) {
    this.onErrorCallback = cb;
  }

  notifyStatus(status, details = {}) {
    if (this.onStatusChangeCallback) {
      this.onStatusChangeCallback({ status, isConnected: this.isConnected, ...details });
    }
  }

  notifyError(errorMsg) {
    console.error('[Web Serial]:', errorMsg);
    if (this.onErrorCallback) {
      this.onErrorCallback(errorMsg);
    }
  }

  /**
   * Request user to pick a serial port and open at 9600 baud
   */
  async connect(baudRate = 9600) {
    if (!this.isSupported()) {
      const msg = 'Web Serial API is not supported in this browser. Please use Google Chrome, Microsoft Edge, or Opera.';
      this.notifyError(msg);
      return { success: false, error: msg };
    }

    if (this.isConnected) {
      return { success: true, message: 'Already connected' };
    }

    try {
      this.notifyStatus('requesting_port');
      // Prompt user to pick USB port
      this.port = await navigator.serial.requestPort();

      // Open port with 9600 baud, 8 data bits, 1 stop bit, no parity
      await this.port.open({ baudRate: Number(baudRate) });
      this.isConnected = true;
      this.buffer = '';

      // Listen for physical device unplug
      navigator.serial.addEventListener('disconnect', this.boundDisconnectHandler);

      this.notifyStatus('connected', { baudRate });

      // Start asynchronous reading loop
      this.startReadingLoop();

      return { success: true };
    } catch (err) {
      this.isConnected = false;
      this.port = null;
      let msg = err.message;
      if (err.name === 'NotFoundError') {
        msg = 'No serial port was selected.';
      } else if (err.name === 'InvalidStateError') {
        msg = 'Serial port is already open by another program (e.g. Arduino Serial Monitor). Close it and retry.';
      }
      this.notifyError(msg);
      this.notifyStatus('disconnected', { error: msg });
      return { success: false, error: msg };
    }
  }

  /**
   * Read chunks from port stream, split by newline, parse DATA lines
   */
  async startReadingLoop() {
    while (this.port && this.port.readable && this.isConnected) {
      try {
        const textDecoder = new TextDecoderStream();
        this.readableStreamClosed = this.port.readable.pipeTo(textDecoder.writable);
        this.reader = textDecoder.readable.getReader();

        while (true) {
          const { value, done } = await this.reader.read();
          if (done) {
            // Stream was cancelled / closed
            break;
          }
          if (value) {
            this.handleIncomingChunk(value);
          }
        }
      } catch (err) {
        // Stream read error or physical disconnect
        if (this.isConnected) {
          this.notifyError(`Serial reading error: ${err.message}`);
          this.disconnect();
        }
        break;
      }
    }
  }

  /**
   * Buffer chunks and split into individual lines
   */
  handleIncomingChunk(chunk) {
    this.buffer += chunk;
    if (this.buffer.length > 4096) {
      this.buffer = this.buffer.slice(-2048);
    }
    const lines = this.buffer.split(/\r?\n/);
    // Keep the last partial segment in the buffer
    this.buffer = lines.pop();

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.length === 0) continue;

      // Lines starting with '#' are debug/comment lines — silently ignored
      if (trimmed.startsWith('#')) continue;

      // DATA: lines → bin fill percentages
      if (trimmed.startsWith('DATA:')) {
        const parsedValues = parseArduinoDataLine(trimmed);
        if (parsedValues && this.onDataCallback) {
          this.onDataCallback(parsedValues, trimmed);
        }
        continue;
      }

      // DIST: lines → raw measured ultrasonic distances in cm
      if (trimmed.startsWith('DIST:')) {
        const parsedDistances = parseArduinoDistanceLine(trimmed);
        if (parsedDistances && this.onDistanceCallback) {
          this.onDistanceCallback(parsedDistances, trimmed);
        }
        continue;
      }

      // GPS: lines → NEO-6M satellite data
      // Format: GPS:lat,lon,speed_kmh,satellites,fix
      if (trimmed.startsWith('GPS:')) {
        gpsService.parseGpsLine(trimmed);
        continue;
      }

      // Also try NMEA sentences forwarded raw from the GPS module
      if (trimmed.startsWith('$GP') || trimmed.startsWith('$GN')) {
        gpsService.parseNmeaSentence(trimmed);
        continue;
      }
    }
  }

  /**
   * Handle physical USB cable unplug
   */
  handleDeviceDisconnect(event) {
    if (this.port && event.target === this.port) {
      this.notifyError('Arduino Uno was physically disconnected.');
      this.disconnect();
    }
  }

  /**
   * Safely release reader lock and close serial port
   */
  async disconnect() {
    this.isConnected = false;
    navigator.serial.removeEventListener('disconnect', this.boundDisconnectHandler);

    try {
      if (this.reader) {
        await this.reader.cancel();
        this.reader.releaseLock();
        this.reader = null;
      }
      if (this.readableStreamClosed) {
        await this.readableStreamClosed.catch(() => {});
        this.readableStreamClosed = null;
      }
      if (this.port) {
        await this.port.close();
        this.port = null;
      }
    } catch (err) {
      console.warn('[Web Serial] Port close warning:', err);
    } finally {
      this.notifyStatus('disconnected');
    }
  }
}

export const serialService = new SerialService();
