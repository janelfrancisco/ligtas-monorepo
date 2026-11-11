import { reportDisplayId, reportDisplayLabel } from './reportDisplayId'

test('legacy report numbers normalize and missing UUIDs stay out of public labels', () => {
  expect(reportDisplayId('RPT0007')).toBe('RP-00007')
  expect(reportDisplayId('rp-00008')).toBe('RP-00008')
  expect(reportDisplayId('firebase-document-uuid')).toBeUndefined()
  expect(reportDisplayLabel('firebase-document-uuid')).toBe('Reference pending')
})
