export function getDistanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = deg => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function getGridCellId(lat, lon, radiusMeters) {
  const degStep = (radiusMeters * 1.5) / 111320;
  const gx = Math.floor(lat / degStep);
  const gy = Math.floor(lon / degStep);
  return `G_${radiusMeters}_${gx}_${gy}`;
}

export function getNeighborGridIds(lat, lon, radiusMeters) {
  const degStep = (radiusMeters * 1.5) / 111320;
  const gx = Math.floor(lat / degStep);
  const gy = Math.floor(lon / degStep);
  const ids = [];
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      ids.push(`G_${radiusMeters}_${gx + dx}_${gy + dy}`);
    }
  }
  return ids;
}