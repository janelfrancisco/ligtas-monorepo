import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import Audit_Logs from './Audit_logs.jsx'

const mockDownloadCsv = jest.fn()
const mockLogs = [{
  timestamp: '2026-11-09T14:29:49.020Z',
  actorName: 'Test Admin', actorRole: 'LGU_ADMIN', targetType: 'user', action: 'profile_updated',
  details: { createdAt: '2026-11-09T14:29:49.020Z', note: 'Updated profile' },
  actorId: 'admin-1',
}]

jest.mock('react-router-dom', () => ({ NavLink: ({ children }) => <a href="/">{children}</a>, useNavigate: () => jest.fn() }))
jest.mock('../data/useDatabaseResource.js', () => ({ useDatabaseResource: () => ({ data: mockLogs, loading: false, error: null, refresh: jest.fn() }) }))
jest.mock('../data/table.js', () => ({ sortRows: rows => rows, downloadCsv: (...args) => mockDownloadCsv(...args) }))
jest.mock('../api/useEmergencyMode.js', () => ({ useEmergencyMode: () => ({ isEmergencyActive: false, toggleEmergency: jest.fn() }) }))
jest.mock('./Profile_Overlay.jsx', () => () => null)
jest.mock('./Notification.jsx', () => () => null)

beforeEach(() => mockDownloadCsv.mockReset())

test('audit timestamps and timestamp fields in details and CSV use Philippine 12-hour time', () => {
  render(<Audit_Logs />)
  const row = screen.getAllByRole('row')[1]
  expect(row.textContent).toContain('11/9/2026')
  expect(row.textContent).toContain('10:29 PM')
  expect(row.textContent).toContain('Created At: 11/9/2026, 10:29 PM')
  expect(row.textContent).not.toContain('.020')

  fireEvent.click(screen.getByRole('button', { name: /Export CSV/i }))
  const csvRows = mockDownloadCsv.mock.calls[0][1]
  expect(csvRows[1][0]).toBe('11/9/2026, 10:29 PM')
  expect(csvRows[1][5]).toContain('"createdAt":"11/9/2026, 10:29 PM"')
})
