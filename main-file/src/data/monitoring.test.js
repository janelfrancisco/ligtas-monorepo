import { monitoringRecords, asDate, centerStatus, formatPhilippineTimestamp, formatTimestampFields, timestamp, timestampWithMilliseconds } from './monitoring.js'

const instant = new Date('2026-11-09T14:29:49.020Z')

test('timestamps use Philippine date and 12-hour time without seconds or milliseconds', () => {
  expect(formatPhilippineTimestamp(instant)).toBe('11/9/2026, 10:29 PM')
  expect(timestamp(instant)).toBe('11/9/2026, 10:29 PM')
  expect(timestampWithMilliseconds(instant)).toBe('11/9/2026, 10:29 PM')
  expect(timestampWithMilliseconds(instant)).not.toMatch(/\.\d{3}/)
})

test('Firebase Timestamp objects, serialized seconds, ISO strings, and epoch values are supported', () => {
  const firebaseLike = { toDate: () => instant }
  const serialized = { _seconds: Math.floor(instant.getTime() / 1000), _nanoseconds: 20_000_000 }
  expect(formatPhilippineTimestamp(firebaseLike)).toBe('11/9/2026, 10:29 PM')
  expect(formatPhilippineTimestamp(serialized)).toBe('11/9/2026, 10:29 PM')
  expect(formatPhilippineTimestamp(instant.toISOString())).toBe('11/9/2026, 10:29 PM')
  expect(asDate(0)?.getTime()).toBe(0)
})

test('invalid and missing timestamps return the fallback without throwing', () => {
  const invalidDate = new Date(Number.NaN)
  const invalidFirebaseTimestamp = { toDate: () => invalidDate }
  const throwingFirebaseTimestamp = { toDate: () => { throw new RangeError('Invalid time value') } }
  const outOfRangeSerializedTimestamp = { seconds: Number.MAX_VALUE, nanoseconds: 0 }

  for (const value of [undefined, null, '', '   ', 'not-a-date', invalidDate, invalidFirebaseTimestamp,
    throwingFirebaseTimestamp, outOfRangeSerializedTimestamp]) {
    expect(asDate(value)).toBeNull()
    expect(formatPhilippineTimestamp(value, 'Not available')).toBe('Not available')
  }
  expect(formatPhilippineTimestamp('not-a-date')).toBe('Not recorded')
  expect(formatPhilippineTimestamp('not-a-date', 'Unavailable')).toBe('Unavailable')
})

test('nested timestamp fields are formatted for audit details and exports', () => {
  expect(formatTimestampFields({
    createdAt: instant.toISOString(),
    review: { reviewed_at: { seconds: Math.floor(instant.getTime() / 1000), nanoseconds: 0 } },
    note: 'unchanged',
  })).toEqual({
    createdAt: '11/9/2026, 10:29 PM',
    review: { reviewed_at: '11/9/2026, 10:29 PM' },
    note: 'unchanged',
  })
  expect(formatTimestampFields({ resolvedAt: 'invalid' })).toEqual({ resolvedAt: 'Not recorded' })
})

test('evacuation status is operationally closed or derived from occupancy and configured capacity', () => {
  expect(centerStatus({ status: 'OPEN', capacity: 20000, occupied: 0 })).toBe('AVAILABLE')
  expect(centerStatus({ status: 'OPEN', capacity: 20000, occupied: 1 })).toBe('AVAILABLE')
  expect(centerStatus({ status: 'OPEN', capacity: 100, occupied: 80 })).toBe('NEARLY FULL')
  expect(centerStatus({ status: 'FULL', capacity: 100, occupied: 10 })).toBe('AVAILABLE')
  expect(centerStatus({ status: 'OPEN', capacity: 100, occupied: 100 })).toBe('FULL')
  expect(centerStatus({ status: 'CLOSED', capacity: 100, occupied: 0 })).toBe('CLOSED')
})

test('grouped map locations retain their original pins and show actual supporting report counts',()=>{
 const result=monitoringRecords({floodReports:[{id:'report-a',location:'Wawa',latitude:14.81,longitude:120.91,status:'Verified',incidentId:'incident-full-id',incidentReportCount:2,incidentReportIds:['report-a','report-b']}]});
 expect(result[0].position).toEqual([14.81,120.91]);expect(result[0].incidentReportCount).toBe(2);expect(result[0].description).toContain('2 supporting reports');expect(result[0].incidentId).toBe('incident-full-id');
});
