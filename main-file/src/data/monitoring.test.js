import { coordinate, monitoringRecords, centerStatus } from './monitoring';
import { csvText, sortRows } from './table';

test('coordinates reject missing, empty and out of range values without inventing a position', () => {
  expect(coordinate({latitude: null, longitude: null})).toBeNull();
  expect(coordinate({latitude: '', longitude: '120'})).toBeNull();
  expect(coordinate({latitude: 91, longitude: 120})).toBeNull();
  expect(coordinate({locationPoint: {_latitude: 14.8, _longitude: 120.9}})).toEqual([14.8,120.9]);
  expect(coordinate({latitude: 0, longitude: 0})).toEqual([0,0]);
});
test('map preserves review status and includes unmapped records in its list', () => {
  const rows = monitoringRecords({floodReports:[{id:'1',status:'Pending', location:'Wawa'}],roadConditions:[{id:'1',verification:'Verified',status:'CLOSED'}]});
  expect(rows[0].position).toBeNull();
  expect(rows[0].review).toBe('Pending');
  expect(rows[1].review).toBe('Verified');
  expect(new Set(rows.map(row => row.id)).size).toBe(2);
});
test('closed shelters and unknown capacity are never labelled available', () => {
  expect(centerStatus({status:'CLOSED',capacity:100,occupied:0})).toBe('CLOSED');
  expect(centerStatus({capacity:0})).toBe('CAPACITY UNKNOWN');
  expect(centerStatus({capacity:100,occupied:100})).toBe('FULL');
});
test('CSV preserves commas, quotes and newlines and neutralizes formulas', () => {
  expect(csvText([['a,b','"name"','line\nnext','=1+1']])).toBe('"a,b","""name""","line\nnext","\'=1+1"');
});
test('numeric-aware sorting does not mutate the original records', () => {
  const rows = [{id:'R10'}, {id:'R2'}];
  expect(sortRows(rows,'id').map(row => row.id)).toEqual(['R2','R10']);
  expect(rows[0].id).toBe('R10');
});

test('map paths accept latitude-longitude pairs and reject malformed points', () => {
 const [road] = monitoringRecords({roadConditions:[{id:'r',path:[[14.8,120.9],[14.81,120.91],null,[999,120]]}]});
 expect(road.path).toEqual([[14.8,120.9],[14.81,120.91]]);expect(road.position).toEqual([14.8,120.9]);
 expect(coordinate({latitude:false,longitude:120})).toBeNull();
});
