import { monitoringRecords } from './monitoring';
import { floodOverview, roadOverview, trendOverview, centerOverview, recentActivities } from './dashboardOverview';
const when='2026-11-08T02:00:00Z';
const road=(id,roadStatus,status='Verified')=>({id,type:'road',status,verification:'Verified',roadStatus,updatedAt:when});
test('road counts exclude terminal states, unspecified conditions and linked duplicates',()=>{
 const data={reportsAuthoritative:true,reports:[road('a','Passable'),road('b','Limited Access'),road('c','Not Passable'),road('d','Passable','Pending'),road('e','Passable','Rejected'),road('f','Passable','Resolved'),road('g',undefined)],roadConditions:[{...road('linked','Passable'),reportId:'a'},road('a','Passable')],knownReportRoadIds:['linked']};
 const result=roadOverview(data,monitoringRecords(data));expect(result.counts).toEqual({Passable:1,'Limited Access':1,'Not Passable':1});expect(result.recent).toHaveLength(3);expect(result.unclassified).toBe(1);
});
test('no reports never implies passable roads',()=>{expect(roadOverview({},[]).counts).toEqual({Passable:0,'Limited Access':0,'Not Passable':0});});

test('road counters count reports on the same road and recent updates keep five verified unresolved records', () => {
 const reports = Array.from({length:7}, (_, index) => ({
  id:'road-'+index, type:'road', roadName:'Same recorded road', status:'Verified',
  roadStatus:index < 3 ? 'Passable' : index < 5 ? 'Limited Access' : 'Not Passable',
  createdAt:new Date(Date.parse(when) + index * 60000).toISOString(),
  updatedAt:'2099-01-01T00:00:00Z',
  description:'Complete report '+index,
 }));
 reports.push(
  {...reports[0],id:'resolved',status:'Resolved',verification:'Verified'},
  {...reports[0],id:'rejected',status:'Rejected',verification:'Verified'},
  {...reports[0],id:'denied',status:'Denied',verification:'Verified'},
  {...reports[0],id:'pending',status:'Pending',verification:'Verified'},
 );
 const data = {reports,reportsAuthoritative:true};
 const overview = roadOverview(data,monitoringRecords(data));
 expect(overview.counts).toEqual({Passable:3,'Limited Access':2,'Not Passable':2});
 expect(overview.recent.map(item => item.id)).toEqual(['road:road-6','road:road-5','road:road-4','road:road-3','road:road-2']);
 expect(overview.recent[0].report).toBe(reports[6]);
});
test('flood overview uses canonical records and saved terminal review statuses',()=>{
 const result=floodOverview({reports:[{id:'a',type:'flood',status:'Pending',createdAt:'2026-11-08T00:00:00Z'},{id:'b',type:'flood',status:'Rejected',verification:'Verified',createdAt:when},{id:'c',type:'flood',status:'Verified'},{id:'d',type:'flood',status:'Resolved'},road('e','Passable')]});
 expect(result.counts).toEqual({pending:1,verified:1,rejected:1});expect(result.other).toBe(1);expect(result.recent[0].id).toBe('b');
});
test('trend details stay in the selected scale, period and municipal boundary',()=>{
 const trend={id:'flood',count:2,startAt:'2026-11-07T03:00:00Z',endAt:'2026-11-08T03:00:00Z',bins:[{level:2,label:'Knee deep'},{level:4,label:'Chest deep'}],chart:{yTicks:[{label:'Knee deep'},{label:'Chest deep'}]}};
 const observation={status:'Verified',waterLevel:'Knee deep',observedAt:when,latitude:14.8187,longitude:120.9054,location:'Recorded location'};
 const result=trendOverview(trend,[observation,{...observation,status:'Rejected',observedAt:'2026-11-08T02:30:00Z'},{...observation,latitude:0,longitude:0,observedAt:'2026-11-08T02:50:00Z'}]);
 expect(result.highest).toBe('Chest deep');expect(result.latest.label).toBe('Knee deep');expect(result.latest.location).toBe('Recorded location');expect(trendOverview({...trend,id:'road',chart:{yTicks:[{label:'Gutter Level'}]}},[observation]).latest).toBeNull();expect(trendOverview({...trend,count:0},[observation]).latest).toBeNull();
});
test('missing observations do not generate categories or locations',()=>{expect(trendOverview(null)).toEqual({highest:null,latest:null});});
test('center summary does not infer open status from occupancy',()=>{expect(centerOverview([{status:'Open'},{status:'Closed'},{status:'Full'},{occupied:0,capacity:100}])).toEqual({total:4,open:1,closed:1,other:2});});
test('activities remain supplied records sorted by actual timestamps',()=>{expect(recentActivities(null)).toEqual([]);const logs=[{id:'old',timestamp:{_seconds:1}},{id:'new',timestamp:{seconds:2}}];expect(recentActivities(logs).map(item=>item.id)).toEqual(['new','old']);expect(logs[0].id).toBe('old');});

test('legacy validated road conditions use saved passability status without inventing categories',()=>{
 const data={roadConditions:[{id:'legacy',status:'PASSABLE',verification:'Verified',name:'Legacy saved road',updatedAt:when}],reports:[],reportsAuthoritative:true};const result=roadOverview(data,monitoringRecords(data));expect(result.counts.Passable).toBe(1);expect(result.recent[0].title).toBe('Legacy saved road');
});

test('latest observations honor trend coordinate precedence and reject coerced coordinates',()=>{
 const trend={id:'flood',count:1,startAt:'2026-11-07T03:00:00Z',endAt:'2026-11-08T03:00:00Z',chart:{yTicks:[{label:'Knee deep'}]}};
 const report={status:'Verified',waterLevel:'Knee deep',observedAt:when,coordinates:{latitude:0,longitude:0},locationPoint:{latitude:14.8187,longitude:120.9054}};expect(trendOverview(trend,[report]).latest).toBeNull();expect(trendOverview(trend,[{...report,coordinates:{latitude:'14.8187',longitude:'120.9054'}}]).latest).toBeNull();
});
