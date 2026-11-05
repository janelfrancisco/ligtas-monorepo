// Interior reference points for Balagtas barangays. Coordinates were cross-checked
// against UN OCHA barangay-boundary-derived reference points published by Scene Atlas.
// They identify barangays; they are not incident pins or legal surveys.
const points = [
  ['Borol 1st',14.82423,120.90569,'B1'],
  ['Borol 2nd',14.83692,120.90666,'B2'],
  ['Dalig',14.84081,120.91792,'D'],
  ['Longos',14.81946,120.91112,'L'],
  ['Panginay',14.81572,120.89526,'P'],
  ['Pulong Gubat',14.86322,120.90729,'PG'],
  ['San Juan',14.79342,120.90564,'SJ'],
  ['Santol',14.85336,120.91490,'S'],
  ['Wawa',14.81720,120.90467,'W'],
];
export const alertTargetRecords = targets => points.map(([name,lat,lng,markerLabel]) => {
  const title = 'Barangay ' + name;
  const selected = targets.includes(title);
  return {id:title, title, kind:'area', position:[lat,lng], markerLabel, selected,
    status:selected ? 'Selected target area' : 'Not selected',
    description:'Barangay reference point inside the indicative administrative boundary; not an incident location.'};
});
