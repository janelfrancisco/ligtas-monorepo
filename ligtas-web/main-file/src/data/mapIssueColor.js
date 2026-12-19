export function mapIssueColor(record) {
  if (record.kind === 'area') return record.selected ? '#1d4ed8' : '#64748b';
  if (record.kind === 'center') return record.status === 'CLOSED' || record.status === 'CAPACITY UNKNOWN' ? '#64748b' : record.status === 'FULL' ? '#dc2626' : record.status === 'NEARLY FULL' ? '#f59e0b' : '#147d58';
  if (!record.activeIssue) return '#64748b';
  if (record.status === 'FLOODED') return '#0284c7';
  if (record.status === 'PASSABLE') return '#16a34a';
  if (record.status === 'LIMITED') return '#f59e0b';
  return '#dc2626';
}
