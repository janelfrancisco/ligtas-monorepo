import { newestReportFirst, reportSubmissionMillis } from './reportOrder';
import { consolidateFloodCoverage, floodRoadName, inactiveFloodReport } from './floodCoverage';
import { isPointInBalagtas } from './balagtasBoundary';

export function isActiveMapFlood(record) {
  return !record.inactive && !inactiveFloodReport({ status: record.status, verification: record.review });
}

const inMunicipality = position => position && isPointInBalagtas({ latitude: position[0], longitude: position[1] });

export function groupOverlappingFloodReports(records) {
  const plain = records.filter(record => record.kind !== 'flood' || (!inMunicipality(record.position) && isActiveMapFlood(record)));
  const candidates = records.filter(record => record.kind === 'flood' && record.position && isActiveMapFlood(record)
    && inMunicipality(record.position));
  const input = candidates.map(record => ({ ...record, record, createdAt: reportSubmissionMillis(record),
    paths: record.floodPaths ?? (record.path?.length > 1 ? [record.path] : []), waterLevel: record.waterLevel,
    roadName: floodRoadName(record) }));
  // Pending reports stay visible to authorized staff without changing the verified group.
  const groups = [...consolidateFloodCoverage(input.filter(record => record.activeIssue)),
    ...consolidateFloodCoverage(input.filter(record => !record.activeIssue), false)];
  const locations = groups.map(({ members, paths, highestWaterLevel, position }) => {
    const reports = members.map(member => member.record);
    const first = reports[0];
    if (reports.length === 1) return { ...first, coveragePaths: paths };
    const activeIssue = reports.some(report => report.activeIssue);
    return { ...first, title: members[0].roadName || first.title, position: inMunicipality(position) ? position : first.position, path: [], coveragePaths: paths, activeIssue, status: activeIssue ? 'FLOODED' : first.status,
      markerTitle: `${reports.length} overlapping flood reports`, overlapReports: reports, highestWaterLevel };
  });
  return [...plain, ...locations].sort(newestReportFirst);
}
