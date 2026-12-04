import { newestReportFirst, reportSubmissionMillis } from './reportOrder';
import { consolidateFloodCoverage, inactiveFloodReport } from './floodCoverage';

export function isActiveMapFlood(record) {
  return !record.inactive && !inactiveFloodReport({ status: record.status, verification: record.review });
}

export function groupOverlappingFloodReports(records) {
  const plain = records.filter(record => record.kind !== 'flood' || (!record.position && isActiveMapFlood(record)));
  const candidates = records.filter(record => record.kind === 'flood' && record.position && isActiveMapFlood(record));
  const input = candidates.map(record => ({ ...record, record, createdAt: reportSubmissionMillis(record),
    paths: record.floodPaths ?? (record.path?.length > 1 ? [record.path] : []), waterLevel: record.waterLevel ?? record.severity }));
  // Staff can see Pending pins. Their extents never expand or join approved coverage.
  const approvedOrPoint = input.filter(record => record.activeIssue || !record.paths.length);
  const unapprovedExtents = input.filter(record => !record.activeIssue && record.paths.length);
  const groups = [...consolidateFloodCoverage(approvedOrPoint), ...consolidateFloodCoverage(unapprovedExtents, false)];
  const locations = groups.map(({ members, paths, highestWaterLevel }) => {
    const reports = members.map(member => member.record);
    const first = reports[0];
    if (reports.length === 1) return { ...first, coveragePaths: paths };
    const activeIssue = reports.some(report => report.activeIssue);
    return { ...first, path: [], coveragePaths: paths, activeIssue, status: activeIssue ? 'FLOODED' : first.status,
      markerTitle: `${reports.length} overlapping flood reports`, overlapReports: reports, highestWaterLevel };
  });
  return [...plain, ...locations].sort(newestReportFirst);
}
