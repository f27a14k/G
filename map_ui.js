export class MapController {
  constructor(elementId, onTargetSelect) {
    this.map = L.map(elementId).setView([13.7563, 100.5018], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap'
    }).addTo(this.map);

    this.targetMarker = null;
    this.targetCircle = null;
    this.userMarker = null;
    this.guideLine = null;
    this.selectable = true;

    this.map.on('click', e => {
      if (!this.selectable) return;
      onTargetSelect(e.latlng.lat, e.latlng.lng);
    });
  }

  setTargetZone(lat, lon, radius, isUnlocked = false) {
    const color = isUnlocked ? '#10b981' : '#ef4444';
    if (this.targetMarker) this.map.removeLayer(this.targetMarker);
    if (this.targetCircle) this.map.removeLayer(this.targetCircle);

    this.targetMarker = L.marker([lat, lon]).addTo(this.map);
    this.targetCircle = L.circle([lat, lon], {
      radius, color, fillColor: color, fillOpacity: 0.25
    }).addTo(this.map);
  }

  clearTargetZone() {
    if (this.targetMarker) this.map.removeLayer(this.targetMarker);
    if (this.targetCircle) this.map.removeLayer(this.targetCircle);
    if (this.guideLine) this.map.removeLayer(this.guideLine);
  }

  updateUserPosition(lat, lon, targetLat = null, targetLon = null) {
    if (!this.userMarker) {
      this.userMarker = L.circleMarker([lat, lon], {
        radius: 8, color: '#fff', fillColor: '#38bdf8', fillOpacity: 1
      }).addTo(this.map);
      this.map.setView([lat, lon], 15);
    } else {
      this.userMarker.setLatLng([lat, lon]);
    }

    if (targetLat !== null && targetLon !== null) {
      if (this.guideLine) this.map.removeLayer(this.guideLine);
      this.guideLine = L.polyline([[lat, lon], [targetLat, targetLon]], {
        color: '#f59e0b', dashArray: '6, 8'
      }).addTo(this.map);
    }
  }
}
