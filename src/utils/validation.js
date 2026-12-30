/**
 * Sensor and Input Validation Utilities
 */

/**
 * Validate and sanitize a single percentage fill value.
 * The Arduino firmware sends -1.0 to indicate an invalid / timed-out sensor.
 * @param {any} val - Incoming value
 * @returns {number|null} Clamped number [0, 100] or null if invalid
 */
export function sanitizeFillPercentage(val) {
  if (val === null || val === undefined || val === '') return null;
  const num = typeof val === 'number' ? val : parseFloat(val);
  if (isNaN(num) || !isFinite(num)) return null;
  // -1.0 is the Arduino firmware's sentinel for a timed-out / invalid sensor reading.
  // Propagate this as null so the dashboard can show an error badge instead of
  // misclassifying the bin as empty (0%) or full (100%).
  if (num < 0) return null;
  return Math.min(100, Math.max(0, Number(num.toFixed(1))));
}

/**
 * Validate an array of 5 fill values from Arduino serial or simulation.
 * Returns the array with null entries where the sensor reported -1.0.
 * @param {Array} arr - Expected array of 5 readings
 * @returns {{isValid: boolean, values: (number|null)[], error?: string}}
 */
export function validateFiveBinReadings(arr) {
  if (!Array.isArray(arr) || arr.length !== 5) {
    return {
      isValid: false,
      values: [],
      error: `Expected exactly 5 readings, received ${Array.isArray(arr) ? arr.length : typeof arr}`
    };
  }

  const sanitized = [];
  let atLeastOneValid = false;

  for (let i = 0; i < 5; i++) {
    const itemStr = typeof arr[i] === 'string' ? arr[i].trim() : String(arr[i]);
    if (itemStr === '') {
      return { isValid: false, values: [], error: `Empty reading at House ${i + 1}` };
    }

    const raw = Number(itemStr);
    if (isNaN(raw) || !isFinite(raw)) {
      return {
        isValid: false,
        values: [],
        error: `Unparseable value at House ${i + 1}: "${arr[i]}"`
      };
    }

    if (raw < 0) {
      // Sensor-reported timeout or error sentinel (< 0, e.g. -1.0) -> map cleanly to null
      sanitized.push(null);
    } else if (raw <= 100.0) {
      sanitized.push(Number(raw.toFixed(1)));
      atLeastOneValid = true;
    } else if (raw <= 105.0) {
      // Small sensor variance, clamp to 100.0%
      sanitized.push(100.0);
      atLeastOneValid = true;
    } else {
      return { isValid: false, values: [], error: `Reading exceeds 100% at House ${i + 1}: ${raw}` };
    }
  }

  return {
    isValid: true,
    values: sanitized
  };
}

/**
 * Parse Arduino comma-separated line: "DATA:15.0,25.0,85.0,45.0,92.0"
 * Returns an array of 5 numbers or nulls (null = sensor invalid / timed out).
 * Returns null if the line format is malformed or invalid.
 */
export function parseArduinoDataLine(line) {
  if (!line || typeof line !== 'string') return null;
  const trimmed = line.trim();
  if (!trimmed.startsWith('DATA:')) return null;

  const content = trimmed.substring(5).trim();
  if (!content) return null;

  const rawValues = content.split(',');
  if (rawValues.length !== 5) {
    return null;
  }

  const result = validateFiveBinReadings(rawValues);
  if (!result.isValid) {
    return null;
  }
  return result.values; // Array of 5 items, each number|null
}

/**
 * Parse Arduino raw distance line: "DIST:8.5,8.0,3.5,-1.0,7.5"
 * Returns an array of 5 distance numbers in cm or nulls (null = invalid).
 */
export function parseArduinoDistanceLine(line) {
  if (!line || typeof line !== 'string') return null;
  const trimmed = line.trim();
  if (!trimmed.startsWith('DIST:')) return null;

  const content = trimmed.substring(5).trim();
  if (!content) return null;

  const rawValues = content.split(',');
  if (rawValues.length !== 5) return null;

  const distances = [];
  for (let i = 0; i < 5; i++) {
    const itemStr = rawValues[i].trim();
    if (itemStr === '') return null;
    const raw = Number(itemStr);
    if (isNaN(raw) || !isFinite(raw)) return null;
    if (raw < 0) {
      distances.push(null);
    } else {
      distances.push(Number(raw.toFixed(1)));
    }
  }
  return distances;
}

/**
 * Parse Arduino sensor diagnostic line: "DIAG:OK,OK,OK,NO_ECHO,TOO_CLOSE"
 * Returns an array of 5 diagnostic strings (e.g. ['OK', 'OK', 'OK', 'NO_ECHO', 'TOO_CLOSE']).
 * Returns null if the line is malformed.
 */
export function parseArduinoDiagLine(line) {
  if (!line || typeof line !== 'string') return null;
  const trimmed = line.trim();
  if (!trimmed.startsWith('DIAG:')) return null;

  const content = trimmed.substring(5).trim();
  if (!content) return null;

  const rawValues = content.split(',');
  if (rawValues.length !== 5) return null;

  return rawValues.map(v => v.trim().toUpperCase());
}
