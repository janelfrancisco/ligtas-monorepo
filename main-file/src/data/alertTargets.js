// Approximate reference points shared with the mobile app's balagtasLocations.ts.
// These are not surveyed boundaries or incident locations.
const points = [
  ['Borol 1st',14.8238,120.8994], ['Borol 2nd',14.8285,120.9167],
  ['Dalig',14.8395,120.9034], ['Longos',14.812,120.8958],
  ['Panginay',14.8085,120.9047], ['Pulong Gubat',14.838,120.8927],
  ['San Juan',14.8012,120.9078], ['Santol',14.8098,120.9168], ['Wawa',14.8181,120.9047],
];
export const alertTargetRecords = targets => points.map(([name,lat,lng]) => {
  const title = 'Barangay ' + name;
  const selected = targets.includes(title);
  return {id:title, title, kind:'area', position:[lat,lng], selected,
    status:selected ? 'Selected target area' : 'Not selected',
    description:'Approximate barangay reference point; not a flood boundary.'};
});
