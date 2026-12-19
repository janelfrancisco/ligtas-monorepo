import {centerInformation,monitoringSummary} from './centerDirectory';
const row = source => ['Center','Address',0,0,'AVAILABLE','available',[],{},'id','EC-001',source];
test('open full centers count as operating; closed and inactive capacity never adds spaces',()=>{
 const rows=[row({status:'OPEN',capacity:100,occupied:80}),row({status:'OPEN',capacity:50,occupied:50}),row({status:'CLOSED',capacity:200,occupied:10}),row({status:'INACTIVE',capacity:90,occupied:0})];
 expect(monitoringSummary(rows)).toEqual({total:4,open:2,occupants:140,spaces:20});
 expect(centerInformation(rows[0]).availability).toBe('Nearly Full');
 expect(centerInformation(rows[1]).availability).toBe('Full');
 expect(centerInformation(rows[3]).operational).toBe('Inactive');
});
test('missing capacity and occupancy remain unknown rather than fabricated zeros',()=>{
 const missing=row({status:'OPEN',occupied:3});
 expect(centerInformation(missing)).toMatchObject({capacity:null,occupied:3,spaces:null,percent:null,availability:'Unknown'});
 expect(monitoringSummary([missing]).spaces).toBeNull();
 expect(monitoringSummary([row({status:'OPEN',capacity:100})]).occupants).toBeNull();
});
