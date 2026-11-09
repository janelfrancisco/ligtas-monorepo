import {recordedReporterRole} from './reporterRole';
test('uses only the recorded author account role',()=>{
 expect(recordedReporterRole({createdByRole:'BARANGAY_OFFICIAL'})).toBe('BARANGAY_OFFICIAL');
 expect(recordedReporterRole({createdByRole:'RESIDENT'})).toBe('RESIDENT');
 expect(recordedReporterRole({createdByRole:' resident '})).toBe('RESIDENT');
});
test('missing, unrelated and reviewer roles never imply a reporter type',()=>{
 for(const report of [{},null,{createdByRole:'LGU_ADMIN'},{submittedByOfficial:true},{submittedByOfficial:false},{verifiedByRole:'BARANGAY_OFFICIAL'},{reporterName:'Resident'},{createdByRole:[]}])expect(recordedReporterRole(report)).toBeNull();
});
