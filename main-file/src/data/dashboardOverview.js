import { asDate } from './monitoring';
import { isPointInBalagtas } from './balagtasBoundary';
const lower = value => String(value || '').trim().toLowerCase();
export const reviewStatus = item => {
  const status = lower(item.status);
  const value = ['pending', 'verified', 'approved', 'rejected', 'denied', 'resolved'].includes(status) ? status : lower(item.verification || item.reportStatus);
  return ({ approved: 'verified', denied: 'rejected' })[value] || value || 'unknown';
};
export const recordTime = item => asDate(item.submittedAt || item.createdAt)?.getTime() || 0;
export function floodOverview(data = {}) {
  const reports = (Array.isArray(data.reports) ? data.reports : []).filter(item => /flood/i.test(item.type || item.reportType || ''));
  return { counts: Object.fromEntries(['pending', 'verified', 'rejected'].map(status => [status, reports.filter(item => reviewStatus(item) === status).length])),
    other: reports.filter(item => !['pending', 'verified', 'rejected'].includes(reviewStatus(item))).length,
    recent: [...reports].sort((a, b) => recordTime(b) - recordTime(a)).slice(0, 3) };
}
export function roadOverview(data = {}, mapRecords = []) {
  const raw = new Map([...(data.roadConditions || []), ...(data.reports || [])].map(item => [String(item.id), item]));
  const labels = { passable: 'Passable', open: 'Passable', limited: 'Limited Access', 'limited access': 'Limited Access', 'not passable': 'Not Passable', closed: 'Not Passable' };
  const validated = mapRecords.filter(item => item.kind === 'road' && item.activeIssue && lower(item.review) === 'verified');
  const records = validated.flatMap(item => {
    const source = raw.get(item.id.slice('road:'.length)) || {};
    if (reviewStatus(source) !== 'verified') return [];
    const condition = labels[lower(source.roadStatus || source.condition || source.status).replace(/[_-]/g, ' ').replace(/\s+/g, ' ')];
    // Never convert an unspecified condition to passable or limited access.
    return condition ? [{ ...item, condition, updatedAt: source.updatedAt || source.reviewedAt || source.verifiedAt || source.createdAt || null }] : [];
  });
  return { counts: Object.fromEntries(['Passable', 'Limited Access', 'Not Passable'].map(status => [status, records.filter(item => item.condition === status).length])),
    unclassified: validated.length - records.length,
    recent: records.sort((a, b) => (asDate(b.updatedAt)?.getTime() || 0) - (asDate(a.updatedAt)?.getTime() || 0)).slice(0, 3) };
}
export function trendOverview(trend, reports = []) {
  const bins = (trend?.bins || []).filter(bin => typeof bin.level === 'number' && bin.label);
  const highest = [...bins].sort((a, b) => b.level - a.level)[0]?.label || null;
  const start = Date.parse(trend?.startAt), end = Date.parse(trend?.endAt);
  const labels = trend?.chart?.yTicks?.map(tick => tick.label) || [];
  const normalize = value => lower(value).replace(/-/g, ' ').replace(/ deep$/, '');
  const eligible = reports.flatMap(item => {
    const rawStatus = lower(item.status || item.verification);
    if (!['verified', 'approved', 'resolved'].includes(rawStatus) && !(!['pending', 'rejected', 'denied', 'resolved'].includes(rawStatus) && ['verified', 'approved'].includes(lower(item.verification)))) return [];
    const time = asDate(item.observedAt || item.submittedAt || item.createdAt);
    // Match the existing trend's stored-coordinate precedence and numeric requirements.
    const stored = item.coordinates || item.locationPoint || item;
    const latitude = item.latitude ?? stored.latitude ?? stored.lat ?? stored._latitude;
    const longitude = item.longitude ?? stored.longitude ?? stored.lng ?? stored._longitude;
    const point = typeof latitude === 'number' && typeof longitude === 'number' && Number.isFinite(latitude) && Number.isFinite(longitude) ? { latitude, longitude } : null;
    const value = trend?.id === 'road' ? item.floodingLevel : item.waterLevel;
    const label = labels.find(label => normalize(label) === normalize(value));
    if (!trend?.count || !label || !time || !(time.getTime() >= start && time.getTime() <= end) || !point || !isPointInBalagtas(point)) return [];
    return [{ label, time, location: item.barangayName || item.barangay || item.location || item.address || item.roadName || null }];
  }).sort((a, b) => b.time - a.time);
  return { highest, latest: eligible[0] || null };
}
export function centerOverview(centers) {
  return { total: centers.length, open: centers.filter(item => lower(item.status) === 'open').length, closed: centers.filter(item => lower(item.status) === 'closed').length,
    other: centers.filter(item => !['open', 'closed'].includes(lower(item.status))).length };
}
export function recentActivities(data) {
  return (Array.isArray(data) ? [...data] : []).sort((a, b) => (asDate(b.timestamp)?.getTime() || 0) - (asDate(a.timestamp)?.getTime() || 0)).slice(0, 5);
}
