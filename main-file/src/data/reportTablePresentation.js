// Display-only cleanup. Saved locations, sorting values and report objects are unchanged.
export function reportLocationLabel(value) {
  if (typeof value !== 'string' || !value.trim()) return 'Location not recorded';
  const removePair = (match, latitude, longitude) => Math.abs(Number(latitude)) <= 90 && Math.abs(Number(longitude)) <= 180 ? '' : match;
  const cleaned = value
    .replace(/\(\s*([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)\s*\)/g, removePair)
    .replace(/([+-]?\d+\.\d+)\s*,\s*([+-]?\d+\.\d+)/g, removePair)
    .replace(/^(?:pinned location|pin location|pin loc|selected pin|recorded incident pin)\b[\s,:;\u00b7-]*/i, '')
    .replace(/^[\s,:;\u00b7-]+|[\s,:;\u00b7-]+$/g, '').replace(/\s+/g, ' ').trim();
  return cleaned || 'Location not recorded';
}
export function reportStatusLabel(value) {
  const status = String(value || 'unknown').toLowerCase();
  return ({ approved:'Verified', denied:'Rejected' })[status] || status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, ' ');
}
export const reportStatusTone = value => ({ approved:'verified', verified:'verified', pending:'pending', denied:'rejected', rejected:'rejected', resolved:'resolved' })[String(value || '').toLowerCase()] || 'neutral';
