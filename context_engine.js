/**
 * Geo-Temporal & Environmental Context Engine
 * Generates deterministic cryptographic entropy from spatial, temporal, and local environmental bindings.
 */
class ContextEngine {
  static quantizeCoord(val, precision = 3) {
    const num = parseFloat(val);
    if (isNaN(num)) throw new Error("Invalid coordinate value");
    return num.toFixed(precision);
  }

  static getTimeWindow(isoDateStr, windowHours = 1) {
    const date = new Date(isoDateStr);
    if (isNaN(date.getTime())) throw new Error("Invalid timestamp");
    const msPerWindow = windowHours * 3600 * 1000;
    return Math.floor(date.getTime() / msPerWindow);
  }

  static normalizeAcousticFreq(hz, tolerance = 5) {
    const num = parseFloat(hz);
    if (isNaN(num)) return "0";
    return (Math.round(num / tolerance) * tolerance).toString();
  }

  static buildContextFingerprint(params) {
    const lat = this.quantizeCoord(params.lat, params.precision || 3);
    const lon = this.quantizeCoord(params.lon, params.precision || 3);
    const timeSlot = this.getTimeWindow(params.timestamp, params.windowHours || 1);
    const ssid = (params.wifiSsid || "").trim().toLowerCase();
    const acoustic = this.normalizeAcousticFreq(params.ambientHz || 0);

    return `GEO:${lat},${lon}|TIME:${timeSlot}|NET:${ssid}|ENV:${acoustic}`;
  }
}

window.ContextEngine = ContextEngine;
