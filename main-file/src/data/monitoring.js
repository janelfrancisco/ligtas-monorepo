export function coordinate(record) {
  if (!record || typeof record !== 'object') return null;
  const point = record.locationPoint || record.coordinates || record;
  if (Array.isArray(point)) {
    if (point.length !== 2 || point.some(value => typeof value !== 'number' || !Number.isFinite(value))) return null;
    return Math.abs(point[0]) <= 90 && Math.abs(point[1]) <= 180 ? point : null;
  }
  const lat = record.latitude ?? point.latitude ?? point.lat ?? point._latitude;
  const lng = record.longitude ?? point.longitude ?? point.lng ?? point._longitude;
  if ([lat, lng].some(v => typeof v === 'boolean' || v === null || v === undefined || String(v).trim() === '')) return null;
  const pair = [Number(lat), Number(lng)];
  return pair.every(Number.isFinite) && Math.abs(pair[0]) <= 90 && Math.abs(pair[1]) <= 180 ? pair : null;
}

// Use distance along the saved geometry, not the reporter's device location.
export function roadMidpoint(path) {
  if (!path.length) return null;
  const lengths = path.slice(1).map((point, i) => {
    const previous = path[i];
    const scale = Math.cos((point[0] + previous[0]) * Math.PI / 360);
    return Math.hypot(point[0] - previous[0], (point[1] - previous[1]) * scale);
  });
  let remaining = lengths.reduce((sum, length) => sum + length, 0) / 2;
  for (let i = 0; i < lengths.length; i++) {
    if (remaining <= lengths[i] && lengths[i] > 0) {
      const ratio = remaining / lengths[i];
      return path[i].map((value, axis) => value + (path[i + 1][axis] - value) * ratio);
    }
    remaining -= lengths[i];
  }
  return path[0];
}

export function centerStatus(item) {
  const status = String(item.status || '').toUpperCase();
  if (status === 'CLOSED' || status === 'FULL') return status;
  const capacity = Number(item.capacity ?? item.maxCapacity ?? 0);
  const occupied = Number(item.currentOccupancy ?? item.occupied ?? item.occupancyCount ?? 0);
  if (capacity <= 0) return 'CAPACITY UNKNOWN';
  return occupied >= capacity ? 'FULL' : occupied / capacity >= .8 ? 'NEARLY FULL' : 'AVAILABLE';
}

export function monitoringRecords(data = {}) {
  return [['flood', data.floodReports], ['road', data.roadConditions], ['center', data.evacuationCenters]].flatMap(([kind, items]) =>
    (Array.isArray(items) ? items : []).map(item => {
      const status = kind === 'center' ? centerStatus(item) : String(item.roadStatus || item.status || item.condition || 'Unknown');
      const review = kind === 'center' ? '' : String(item.verification || item.reportStatus || (['Pending', 'Verified', 'Rejected', 'Resolved'].includes(item.status) ? item.status : 'Unverified'));
      const rawPath = item.path || item.points || item.route || item.polyline;
      const parsedPath = Array.isArray(rawPath) ? rawPath.map(coordinate) : [];
      // Never bridge across invalid coordinates with a made-up straight segment.
      const path = parsedPath.every(Boolean) ? parsedPath : [];
      const savedPosition = coordinate(item);
      const position = kind === 'road' && path.length > 1 ? roadMidpoint(path) : savedPosition || path[0] || null;
      const locationSource = kind === 'road' && path.length > 1 ? 'Saved road path · marker at segment midpoint' : position ? 'Recorded coordinates · accuracy not verified' : 'Coordinates not recorded';
      return { id: `${kind}:${item.id}`, kind, title: String(item.name || item.roadName || item.location || item.address || (kind === 'center' ? 'Evacuation center' : 'Report')),
        status, review, description: String(item.description || item.details || item.address || ''), position, savedPosition, locationSource, path };
    })
  );
}

export function timestamp(value) {
  const seconds = value?._seconds ?? value?.seconds;
  const date = seconds !== undefined ? new Date(seconds * 1000) : new Date(value || NaN);
  return Number.isNaN(date.getTime()) ? 'Not recorded' : date.toLocaleString();
}
