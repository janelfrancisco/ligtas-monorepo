import { reportLocationLabel } from './reportTablePresentation';
test.each([
 ['Near MacArthur Highway, Balagtas, Bulacan (14.815531, 120.910252)','Near MacArthur Highway, Balagtas, Bulacan'],
 ['Pinned location, Balagtas, Bulacan (14.815531, 120.910252)','Balagtas, Bulacan'],
 ['Pin location: 14.815531, 120.910252','Location not recorded'],
 ['14.815531, 120.910252','Location not recorded'],
 ['Barangay Longos (Zone 2)','Barangay Longos (Zone 2)'],
 ['Phase 2, Block 12','Phase 2, Block 12'],
 ['', 'Location not recorded'],
])('formats table location %s without altering its source',(input,expected)=>{const original=input;expect(reportLocationLabel(input)).toBe(expected);expect(input).toBe(original);});
