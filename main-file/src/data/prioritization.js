const rank = { critical: 0, high: 1, warning: 1, medium: 2, moderate: 2, normal: 3, information: 3, low: 3 };
const closed = new Set(['resolved', 'closed', 'cancelled', 'canceled', 'rejected', 'denied', 'archived', 'expired']);
export const recordTime = value => {
  if (value?.toMillis) return value.toMillis();
  const seconds = value?.seconds ?? value?._seconds;
  if (typeof seconds === 'number') return seconds * 1000;
  const parsed = new Date(value ?? '').getTime();
  return Number.isFinite(parsed) ? parsed : 0;
};
export function prioritizeRecords(records) {
  return [...records].sort((a, b) => {
    const done = item => closed.has(String(item.status ?? '').toLowerCase()) || closed.has(String(item.review ?? '').toLowerCase());
    const severity = item => rank[String(item.priority ?? item.severity ?? item.level ?? item.severityLevel ?? '').toLowerCase()] ?? 4;
    const time = item => recordTime(item.submittedAt ?? item.publishedAt ?? item.createdAt);
    return Number(done(a)) - Number(done(b)) || severity(a) - severity(b) || time(b) - time(a);
  });
}
