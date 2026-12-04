import { incidentRoadPath } from './approvedRoadIssues';
import { monitoringRecords } from './monitoring';
import { isPointInBalagtas } from './balagtasBoundary';

const start = { latitude: 14.8187, longitude: 120.9054 };
const shared = { latitude: 14.8232, longitude: 120.9054 };
const end = { latitude: 14.8252, longitude: 120.906 };
const report = (id, a, b) => ({ id, ...a, type: 'flood', status: 'Verified', verification: 'Verified', affectedStart: a, affectedEnd: b, path: [a, b] });

test('explicit flood extents remain complete and meet at the original shared endpoint instead of being clipped to 200 metres', () => {
  expect([start, shared, end].every(isPointInBalagtas)).toBe(true);
  const reports = [report('first', start, shared), report('second', shared, end)];
  const before = JSON.parse(JSON.stringify(reports));
  const records = monitoringRecords({ reports });
  expect(records.map(record => record.path)).toEqual([
    [[start.latitude, start.longitude], [shared.latitude, shared.longitude]],
    [[shared.latitude, shared.longitude], [end.latitude, end.longitude]],
  ]);
  expect(records[0].path.at(-1)).toEqual(records[1].path[0]);
  expect(records.map(record => record.position)).toEqual([[start.latitude, start.longitude], [shared.latitude, shared.longitude]]);
  expect(reports).toEqual(before);
});

test('preserving explicit extents does not connect independent reports or remove the existing clipping for point-only highlights', () => {
  const distant = { latitude: 14.827, longitude: 120.907 };
  const records = monitoringRecords({ reports: [report('one', start, shared), report('two', end, distant)] });
  expect(records[0].path.at(-1)).not.toEqual(records[1].path[0]);
  const path = incidentRoadPath({ ...shared, path: [start, end] });
  const metres = path.slice(1).reduce((sum, point, index) => sum + Math.hypot((point.latitude-path[index].latitude)*111320, (point.longitude-path[index].longitude)*111320*Math.cos(shared.latitude*Math.PI/180)), 0);
  expect(metres).toBeLessThanOrEqual(201);
});
