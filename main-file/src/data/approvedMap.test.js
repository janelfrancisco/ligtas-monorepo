import { monitoringRecords } from './monitoring';
import { ROAD_NETWORK } from './roadNetworkData';
import { isPointInBalagtas } from './balagtasBoundary';
import { mapIssueColor } from './mapIssueColor';

const road = ROAD_NETWORK.find(item => item.name === 'Bantayan Street' && item.coordinates.every(isPointInBalagtas));
const pin = road.coordinates[Math.floor(road.coordinates.length / 2)];
const report = { id: 'incident', type: 'road', location: road.name, ...pin, matchedRoadId: road.id, roadConditionId: 'mirror', roadStatus: 'Not Passable', floodingLevel: 'Knee Level', status: 'Verified', verification: 'Verified' };

test('canonical mobile approvals replace legacy mirrors with exact pins and local road highlights', () => {
  const rows = monitoringRecords({ reports: [report], roadConditions: [{ id: 'mirror', status: 'Passable', verification: 'Verified' }] });
  expect(rows).toHaveLength(1);
  expect(rows[0].position).toEqual([pin.latitude, pin.longitude]);
  expect(rows[0].path.length).toBeGreaterThan(1);
  expect(rows[0].description).toContain('Knee Level');
  expect(mapIssueColor(rows[0])).toBe('#dc2626');
  const meters = rows[0].path.slice(1).reduce((total, point, i) => total + Math.hypot((point[0] - rows[0].path[i][0]) * 111320, (point[1] - rows[0].path[i][1]) * 111320 * Math.cos(pin.latitude * Math.PI / 180)), 0);
  expect(meters).toBeLessThanOrEqual(201);
});

test.each(['Pending', 'Rejected', 'Resolved'])('%s reports remove active highlights even if a mirror is stale', status => {
  const [row] = monitoringRecords({ reports: [{ ...report, status, verification: status }], roadConditions: [{ ...report, id: 'mirror' }] });
  expect(row.path).toEqual([]);
  expect(row.activeIssue).toBe(false);
  expect(mapIssueColor(row)).toBe('#64748b');
});

test('flood approvals show blue road lines and water level without claiming a closure', () => {
  const [row] = monitoringRecords({ reports: [{ ...report, type: 'flood', waterLevel: 'Ankle Deep' }], floodReports: [{ id: report.id, status: 'Pending' }] });
  expect(row.status).toBe('FLOODED');
  expect(row.path.length).toBeGreaterThan(1);
  expect(row.description).toContain('Ankle Deep');
  expect(mapIssueColor(row)).toBe('#0284c7');
});

test.each([['Passable', '#16a34a'], ['Limited Access', '#f59e0b']])('%s uses the same mobile color', (roadStatus, color) => {
  const [row] = monitoringRecords({ reports: [{ ...report, roadStatus }] });
  expect(mapIssueColor(row)).toBe(color);
});

test('serialized coordinates still use the exact pin and outside-town pins do not invent a road', () => {
  const [serialized] = monitoringRecords({ reports: [{ ...report, latitude: String(pin.latitude), longitude: String(pin.longitude) }] });
  expect(serialized.path.length).toBeGreaterThan(1);
  expect(serialized.position).toEqual([pin.latitude, pin.longitude]);
  const [outside] = monitoringRecords({ reports: [{ ...report, latitude: 14.6, longitude: 120.98 }] });
  expect(outside.path).toEqual([]);
  expect(outside.locationSource).toContain('no nearby road geometry');
});

test('center pins expose saved occupancy, facilities and contact details with accurate colors', () => {
  const [center] = monitoringRecords({ evacuationCenters: [{ id: 'c', centerName: 'Dalig Shelter', occupied: 10, currentOccupancy: 1, capacity: 10, address: 'Dalig', facilities: ['Water'], contactPerson: 'Staff', contactNumber: '123', updatedAt: '2026-10-26T00:00:00Z' }] });
  expect(center.title).toBe('Dalig Shelter');
  expect(center.status).toBe('FULL');
  expect(mapIssueColor(center)).toBe('#dc2626');
  expect(center.description).toContain('Occupancy: 10/10');
  expect(center.description).toContain('Water');
  expect(center.description).toContain('Staff');
  expect(center.updatedAt).toBe('2026-10-26T00:00:00Z');
});

test('terminal review status is preserved even when a legacy verification field is stale', () => {
  const [row] = monitoringRecords({ reports: [{ ...report, status: 'Resolved', verification: 'Verified' }] });
  expect(row.review).toBe('Resolved');
  expect(row.path).toEqual([]);
});

test('Map Monitoring hides only resolved review statuses without changing verification or historical rows', () => {
  const reports = [
    { ...report, id: 'pending', status: 'Pending', verification: 'Verified' },
    { ...report, id: 'under-review', status: 'Under Review', verification: 'Verified' },
    { ...report, id: 'verified', status: 'Verified', verification: 'Verified' },
    { ...report, id: 'stale-verification', status: 'Verified', verification: 'Resolved' },
    { ...report, id: 'resolved', status: 'Resolved', verification: 'Verified' },
    { ...report, id: 'resolved-spacing', status: ' RESOLVED ', verification: 'Pending' },
  ];
  const data = { reports, roadConditions: [{ ...report, id: 'mirror' }], evacuationCenters: [{ id: 'c', status: 'Resolved' }] };
  const visible = monitoringRecords(data, { hideResolved: true });
  expect(visible.map(row => row.id)).toEqual(['road:pending', 'road:under-review', 'road:verified', 'road:stale-verification', 'center:c']);
  expect(visible.find(row => row.id === 'road:verified').activeIssue).toBe(true);
  expect(monitoringRecords(data).filter(row => row.kind === 'road')).toHaveLength(reports.length);
  expect(reports[4].status).toBe('Resolved');
});

test('a resolved canonical report cannot reappear through a verified legacy mirror', () => {
  const data = { reports: [{ ...report, status: 'Resolved', verification: 'Verified' }],
    roadConditions: [{ ...report, id: 'mirror' }] };
  expect(monitoringRecords(data, { hideResolved: true })).toEqual([]);
  expect(monitoringRecords(data)).toHaveLength(1);
});

test('a fresh authoritative sync excludes deleted report mirrors but keeps independent road records', () => {
  const rows = monitoringRecords({ reportsAuthoritative: true, reports: [], floodReports: [{ id: 'old' }], roadConditions: [
    { id: 'old', source: 'resident_report', verification: 'Verified' },
    { id: 'independent', verification: 'Verified', status: 'Passable' },
  ] });
  expect(rows.map(row => row.id)).toEqual(['road:independent']);
});
