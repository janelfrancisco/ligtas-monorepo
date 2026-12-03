import { newestReportFirst } from './reportOrder';
// Five metres absorbs GPS precision differences without merging neighbouring streets.
// Every pair must be within the threshold: a chain of reports cannot bridge distant places.
export function groupOverlappingFloodReports(records) {
  const groups=[];
  const distance=(a,b)=>Math.hypot((a[0]-b[0])*111320,(a[1]-b[1])*111320*Math.cos((a[0]+b[0])*Math.PI/360));
  for(const record of [...records].sort(newestReportFirst)){
    const active=record.kind==='flood'&&Array.isArray(record.position)&&!['resolved','rejected','denied','invalid','cancelled','deactivated','expired'].includes(String(record.review||record.status||'').trim().toLowerCase());
    if(record.kind==='flood'&&!active)continue;
    const group=active?groups.find(items=>items[0].kind==='flood'&&items.every(item=>distance(item.position,record.position)<=5)):null;
    if(group)group.push(record);else groups.push([record]);
  }
  return groups.map(items=>items.length===1?items[0]:{...items[0],title:`${items.length} overlapping flood reports`,overlapReports:items});
}
