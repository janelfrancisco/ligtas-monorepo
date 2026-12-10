import { centerStatus, timestamp } from '../data/monitoring';
import { formatBarangay } from '../data/barangays';

const measurement = value => value === null || value === undefined || value === '' || typeof value === 'boolean' || !String(value).trim() || !Number.isFinite(Number(value)) || Number(value) < 0 ? null : Number(value);
export function centerInformation(row) {
  const source = row[10] || {};
  const rawStatus = String(source.status || '').toUpperCase();
  const operational = ['DEACTIVATED','INACTIVE','UNAVAILABLE','MAINTENANCE'].includes(rawStatus) ? 'Inactive' : rawStatus === 'CLOSED' ? 'Closed' : ['OPEN','AVAILABLE','NEARLY FULL','FULL'].includes(rawStatus) ? 'Open' : 'Unknown';
  const capacity = measurement(source.capacity ?? source.maxCapacity ?? (Object.keys(source).length ? null : row[2]));
  const occupancy = source.occupancySummary;
  const occupied = measurement(occupancy ? occupancy.confirmed : source.occupied ?? source.currentOccupancy ?? source.occupancyCount ?? (Object.keys(source).length ? null : row[3]));
  const known = capacity !== null && capacity > 0 && occupied !== null;
  const needsReview = Boolean(occupancy && occupancy.state !== 'matched');
  const availability = known && !needsReview && operational === 'Open' ? ({AVAILABLE:'Available','NEARLY FULL':'Nearly Full',FULL:'Full'}[centerStatus({...source, status:'OPEN', capacity, occupied})] || 'Unknown') : 'Unknown';
  return { operational, capacity, occupied, availability, needsReview,
    spaces: operational === 'Open' ? occupancy ? occupancy.available : known ? Math.max(0,capacity-occupied) : null : operational === 'Unknown' ? null : 0,
    percent: known ? Math.round(Math.min(100,occupied/capacity*100)) : null,
    barangay: formatBarangay(source.barangayId || source.barangay || '') || 'Not recorded',
    updated: timestamp(source.updatedAt), updatedRaw: source.updatedAt };
}
export function monitoringSummary(rows) {
  const items = rows.map(centerInformation), open = items.filter(item=>item.operational === 'Open');
  return {total:items.length,open:open.length,occupants:items.some(item=>item.occupied===null)?null:items.reduce((sum,item)=>sum+item.occupied,0),spaces:open.some(item=>item.spaces===null)?null:open.reduce((sum,item)=>sum+item.spaces,0)};
}
