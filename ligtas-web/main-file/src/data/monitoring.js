import { reportMillis } from './reportOrder';
import { isResolvedReport } from './reportTablePresentation';
import { reportDisplayId } from './reportDisplayId';
import { approvedRoadIssue } from './approvedRoadIssues';
import { floodCoordinate, inactiveFloodReport } from './floodCoverage';
import { floodReportGeometry } from './floodReportPaths';
import { isPointInBalagtas } from './balagtasBoundary';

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
  if (['CLOSED', 'DEACTIVATED', 'INACTIVE', 'UNAVAILABLE', 'MAINTENANCE'].includes(status)) return 'CLOSED';
  if (item.occupancySummary && item.occupancySummary.state !== 'matched') return 'CAPACITY UNKNOWN';
  const capacity = Number(item.capacity ?? item.maxCapacity ?? 0);
  const occupied = Number(item.occupied ?? item.currentOccupancy ?? item.occupancyCount ?? 0);
  if (!Number.isFinite(capacity) || capacity <= 0) return status === 'FULL' ? 'FULL' : 'CAPACITY UNKNOWN';
  if (!Number.isFinite(occupied) || occupied < 0) return 'CAPACITY UNKNOWN';
  return occupied >= capacity ? 'FULL' : occupied / capacity >= .8 ? 'NEARLY FULL' : 'AVAILABLE';
}

export function monitoringRecords(data = {}, { hideResolved = false } = {}) {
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
    (Array.isArray(items) ? items : [])
    .filter(item => !hideResolved || kind === 'center' || !isResolvedReport(item))
    .map(item => {
      const status = kind === 'center' ? centerStatus(item) : String(item.roadStatus || item.status || item.condition || 'Unknown');
      const terminalReview = ['pending', 'rejected', 'resolved'].includes(String(item.status).toLowerCase()) ? item.status : null;
      const review = kind === 'center' ? '' : String(terminalReview || item.verification || item.reportStatus || (['Pending', 'Verified', 'Rejected', 'Resolved'].includes(item.status) ? item.status : 'Unverified'));
      const rawPath = item.path || item.points || item.route || item.polyline;
      const parsedPath = Array.isArray(rawPath) ? rawPath.map(coordinate) : [];
      // Never bridge across invalid coordinates with a made-up straight segment.
      const storedPath = parsedPath.every(Boolean) ? parsedPath : [];
      const savedPosition = kind === 'flood' ? floodCoordinate(item) : coordinate(item);
      const floodGeometry = kind === 'flood' ? floodReportGeometry(item) : null;
      const floodPaths = floodGeometry?.paths;
      const issue = kind === 'center' ? null : approvedRoadIssue(item.id, { ...item, ...(savedPosition ? { latitude: savedPosition[0], longitude: savedPosition[1] } : {}), type: kind, path: storedPath.map(([latitude, longitude]) => ({ latitude, longitude })) }, '');
      const activeIssue = Boolean(issue) && !(kind === 'flood' && inactiveFloodReport(item));
      const path = kind === 'flood' ? activeIssue ? floodPaths[0] || [] : [] : issue?.path?.map(point => [point.latitude, point.longitude]) || [];
      const position = kind === 'flood'
        ? (savedPosition && isPointInBalagtas({ latitude: savedPosition[0], longitude: savedPosition[1] }) ? savedPosition : floodPaths[0]?.[0] ?? savedPosition)
        : savedPosition || (path.length > 1 ? roadMidpoint(path) : null);
      const locationSource = savedPosition ? (issue && !path.length ? 'Recorded incident pin · no nearby road geometry' : 'Recorded incident pin') : position ? 'Saved road path · coordinates not recorded' : 'Coordinates not recorded';
      const description = kind === 'center' ? [item.address || item.location || item.locationText,
        item.occupancySummary?.state && item.occupancySummary.state !== 'matched'
          ? `Confirmed checked-in members: ${item.occupancySummary.confirmed ?? 'Unknown'} · Availability needs review`
          : `Occupancy: ${item.occupied ?? item.currentOccupancy ?? item.occupancyCount ?? 0}/${item.capacity ?? item.maxCapacity ?? 'Unknown'}`,
        item.description || item.notes,
        Array.isArray(item.facilities) && item.facilities.length ? `Facilities: ${item.facilities.join(', ')}` : null,
        item.contactPerson ? `Contact: ${item.contactPerson}` : null, item.contactNumber].filter(Boolean).join(' · ')
        : issue ? [issue.description, item.cause || item.reason].filter(Boolean).join(' · ') : String(item.description || item.details || item.address || '');
      const reportId = kind === 'flood'
        ? reportDisplayId(item.displayId) || reportDisplayId(item.reportDisplayId) || item.id
        : item.displayId || item.reportDisplayId || item.id;
      return { id: `${kind}:${item.id}`, kind, title: String(item.name || item.centerName || item.roadName || item.location || item.address || (kind === 'center' ? 'Evacuation center' : 'Report')),
        reportId, reporter: item.reporterName || item.submittedByName || 'Not recorded',
        barangay: item.barangayName || item.barangayId || 'Not recorded', severity: item.waterLevel || item.severityLevel || item.priority || 'Not recorded',
        photos: [item.photoUrl,item.photoURL,item.imageUrl,...(Array.isArray(item.photos)?item.photos:[])].filter(value=>typeof value==='string'&&/^https:\/\//i.test(value)),
        incidentId: item.incidentId || null, incidentReportCount: item.incidentReportCount || 0,
        priority: item.priority || item.severityLevel, createdAt: reportMillis(item.createdAt) ?? reportMillis(item.submittedAt),
        status: issue?.status || status, review, description: item.incidentId ? `Grouped incident #${item.incidentId.slice(0, 6).toUpperCase()} · ${item.incidentReportCount} supporting reports. ${description}` : description, position, savedPosition, locationSource, path, activeIssue,
        ...(kind === 'flood' ? { floodPaths, inactive: inactiveFloodReport(item), roadId: floodGeometry.roadId,
          waterLevel: item.waterLevel ?? item.floodingLevel, roadName: floodGeometry.roadName, location: item.location ?? item.address ?? item.roadName } : {}),
        updatedAt: item.updatedAt || item.reviewedAt || item.createdAt || null };
    })
  );
}

export function asDate(value) {
  try {
    if (value === null || value === undefined || value === '') return null;
    const validDate = date => date instanceof Date && Number.isFinite(date.getTime()) ? date : null;
    if (value instanceof Date) return validDate(value);
    if (typeof value?.toDate === 'function') return validDate(value.toDate());

    const seconds = value?._seconds ?? value?.seconds;
    if (seconds !== undefined) {
      if (typeof seconds !== 'number' || !Number.isFinite(seconds)) return null;
      const rawNanos = value?._nanoseconds ?? value?.nanoseconds ?? 0;
      const nanos = typeof rawNanos === 'number' ? rawNanos : Number(rawNanos);
      if (!Number.isFinite(nanos)) return null;
      return validDate(new Date(seconds * 1000 + Math.floor(nanos / 1e6)));
    }

    if (typeof value !== 'string' && typeof value !== 'number') return null;
    if (typeof value === 'string' && value.trim() === '') return null;
    return validDate(new Date(value));
  } catch {
    return null;
  }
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
