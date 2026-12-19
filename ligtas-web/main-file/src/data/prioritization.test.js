import { prioritizeRecords } from './prioritization';
test('unresolved critical items precede less severe reports and terminal records; equal severity uses newest first',()=>{
 const records=[{id:'resolved',status:'resolved',priority:'Critical',createdAt:'2026-11-12'}, {id:'information',status:'pending',priority:'Normal',createdAt:'2026-11-12'}, {id:'old',status:'verified',priority:'Critical',createdAt:{seconds:1}}, {id:'new',status:'pending',level:'critical',submittedAt:{_seconds:2}}, {id:'warning',status:'active',severity:'Warning',createdAt:'2026-11-12'}];
 expect(prioritizeRecords(records).map(record=>record.id)).toEqual(['new','old','warning','information','resolved']);
 expect(records[0].id).toBe('resolved');
});
test('drafts and published alerts both participate, with invalid or absent dates sorted last for equal severity',()=>{
 const records=[{id:'missing',status:'draft',severity:'Critical'}, {id:'published',status:'published',priority:'Critical',publishedAt:'2026-11-12'}, {id:'draft',status:'draft',severity:'Critical',createdAt:'2026-11-11'}, {id:'bad',status:'published',priority:'Critical',publishedAt:'invalid'}];
 expect(prioritizeRecords(records).map(record=>record.id)).toEqual(['published','draft','missing','bad']);
});
