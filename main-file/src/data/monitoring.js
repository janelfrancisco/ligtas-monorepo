import { approvedRoadIssue } from './approvedRoadIssues';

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
  const occupied = Number(item.occupied ?? item.currentOccupancy ?? item.occupancyCount ?? 0);
  if (capacity <= 0) return 'CAPACITY UNKNOWN';
  return occupied >= capacity ? 'FULL' : occupied / capacity >= .8 ? 'NEARLY FULL' : 'AVAILABLE';
}

export function monitoringRecords(data = {}) {
  const reports = Array.isArray(data.reports) ? data.reports : [];
  const canonicalIds = new Set([...(data.knownReportRoadIds || []), ...reports.flatMap(item => [item.id, item.roadConditionId].filter(Boolean))]);
  const activeCanonicalIds = new Set(reports.flatMap(item => [item.id, item.roadConditionId].filter(Boolean)));
  const canonicalFloodIds = new Set(reports.filter(item => /flood/i.test(item.type || item.reportType || '')).map(item => item.id));
  const floods = [...(Array.isArray(data.floodReports) && !data.reportsAuthoritative ? data.floodReports : []).filter(item => !canonicalFloodIds.has(item.id)), ...reports.filter(item => /flood/i.test(item.type || item.reportType || ''))];
  const roads = [...(Array.isArray(data.roadConditions) ? data.roadConditions : []).filter(item => {
    if (canonicalIds.has(item.id)) return false;
    const linkedReport = item.reportId || item.roadConditionId || (/^(official|resident)_report$/.test(item.source || '') ? item.id : null);
    return !(data.reportsAuthoritative && linkedReport && !activeCanonicalIds.has(linkedReport));
  }), ...reports.filter(item => /road/i.test(item.type || item.reportType || ''))];
  return [['flood', floods], ['road', roads], ['center', data.evacuationCenters]].flatMap(([kind, items]) =>
    (Array.isArray(items) ? items : []).map(item => {
      const status = kind === 'center' ? centerStatus(item) : String(item.roadStatus || item.status || item.condition || 'Unknown');
      const terminalReview = ['pending', 'rejected', 'resolved'].includes(String(item.status).toLowerCase()) ? item.status : null;
      const review = kind === 'center' ? '' : String(terminalReview || item.verification || item.reportStatus || (['Pending', 'Verified', 'Rejected', 'Resolved'].includes(item.status) ? item.status : 'Unverified'));
      const rawPath = item.path || item.points || item.route || item.polyline;
      const parsedPath = Array.isArray(rawPath) ? rawPath.map(coordinate) : [];
      // Never bridge across invalid coordinates with a made-up straight segment.
      const storedPath = parsedPath.every(Boolean) ? parsedPath : [];
      const savedPosition = coordinate(item);
      const issue = kind === 'center' ? null : approvedRoadIssue(item.id, { ...item, ...(savedPosition ? { latitude: savedPosition[0], longitude: savedPosition[1] } : {}), type: kind, path: storedPath.map(([latitude, longitude]) => ({ latitude, longitude })) }, '');
      const path = issue?.path?.map(point => [point.latitude, point.longitude]) || [];
      const position = savedPosition || (path.length > 1 ? roadMidpoint(path) : null);
      const locationSource = savedPosition ? (issue && !path.length ? 'Recorded incident pin · no nearby road geometry' : 'Recorded incident pin') : position ? 'Saved road path · coordinates not recorded' : 'Coordinates not recorded';
      const description = kind === 'center' ? [item.address || item.location || item.locationText,
        `Occupancy: ${item.occupied ?? item.currentOccupancy ?? item.occupancyCount ?? 0}/${item.capacity ?? item.maxCapacity ?? 'Unknown'}`,
        item.description || item.notes,
        Array.isArray(item.facilities) && item.facilities.length ? `Facilities: ${item.facilities.join(', ')}` : null,
        item.contactPerson ? `Contact: ${item.contactPerson}` : null, item.contactNumber].filter(Boolean).join(' · ')
        : issue ? [issue.description, item.cause || item.reason].filter(Boolean).join(' · ') : String(item.description || item.details || item.address || '');
      return { id: `${kind}:${item.id}`, kind, title: String(item.name || item.centerName || item.roadName || item.location || item.address || (kind === 'center' ? 'Evacuation center' : 'Report')),
        status: issue?.status || status, review, description, position, savedPosition, locationSource, path, activeIssue: Boolean(issue),
        updatedAt: item.updatedAt || item.reviewedAt || item.createdAt || null };
    })
  );
}

export function asDate(value) {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value?.toDate === 'function') {
    const date = value.toDate();
    return date instanceof Date && !Number.isNaN(date.getTime()) ? date : null;
  }
  const seconds = value?._seconds ?? value?.seconds;
  if (typeof seconds === 'number' && Number.isFinite(seconds)) {
    const nanos = value?._nanoseconds ?? value?.nanoseconds ?? 0;
    return new Date(seconds * 1000 + Math.floor(Number(nanos) / 1e6));
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatPhilippineTimestamp(value, fallback = 'Not recorded') {
  const date = asDate(value);
  if (!date) return fallback;
  try {
    return new Intl.DateTimeFormat('en-PH', {
      month: 'numeric', day: 'numeric', year: 'numeric',
      hour: 'numeric', minute: '2-digit', hour12: true,
      timeZone: 'Asia/Manila',
    }).format(date);
  } catch {
    return fallback;
  }
}

const timestampField = /timestamp|(?:At|Date|_date|_time|time)$/i;
const isTimestampObject = value => value && typeof value === 'object'
  && (value instanceof Date || typeof value.toDate === 'function'
    || typeof value.seconds === 'number' || typeof value._seconds === 'number');

export function formatTimestampFields(value, key = '') {
  if (value === null || value === undefined) return value;
  if (timestampField.test(key) && typeof value !== 'object') {
    return formatPhilippineTimestamp(value, 'Not recorded');
  }
  if (isTimestampObject(value)) {
    const formatted = formatPhilippineTimestamp(value, null);
    if (formatted !== null) return formatted;
  }
  if (Array.isArray(value)) return value.map(item => formatTimestampFields(item, key));
  if (typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([childKey, child]) => [
      childKey, formatTimestampFields(child, childKey),
    ]));
  }
  return value;
}

export function timestamp(value) {
  return formatPhilippineTimestamp(value);
}

export function timestampWithMilliseconds(value) {
  return formatPhilippineTimestamp(value);
}
