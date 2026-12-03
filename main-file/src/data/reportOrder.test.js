import {newestReportFirst} from './reportOrder';
import {floodOverview} from './dashboardOverview';
import {groupOverlappingFloodReports} from './floodOverlap';
test('report chronology handles timestamp formats and ties without status or severity priority',()=>{
 const records=[{id:'old',createdAt:{seconds:1},priority:'Critical',updatedAt:'2099-01-01'},
 {id:'resolved',createdAt:{_seconds:300},status:'Resolved'},
 {id:'b',createdAt:new Date(200000)},{id:'a',createdAt:{toMillis:()=>200000}},
 {id:'legacy',submittedAt:'1970-01-01T08:01:40+08:00'}];
 expect([...records].sort(newestReportFirst).map(r=>r.id)).toEqual(['resolved','a','b','legacy','old']);
 expect(records[0].id).toBe('old');
 expect(floodOverview({reports:records.map(r=>({...r,type:'flood'}))}).recent.map(r=>r.id)).toEqual(['resolved','a','b']);
});
test('map popup reports are newest first and resolved records never join active groups',()=>{
 const base={kind:'flood',position:[14.8187,120.9054],review:'Verified'};
 const records=[{...base,id:'older',createdAt:100},{...base,id:'newer',createdAt:200},{...base,id:'resolved',createdAt:300,review:'Resolved'}];
 expect(groupOverlappingFloodReports(records)[0].overlapReports.map(r=>r.id)).toEqual(['newer','older']);
 expect(records).toHaveLength(3);
});
