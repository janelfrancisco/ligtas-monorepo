import React from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import Audit_Logs from './Audit_logs.jsx'

const mockLogs = [{
  timestamp: '2026-11-09T14:29:49.020Z',
  actorName: 'Test Admin', actorRole: 'LGU_ADMIN', targetType: 'user', action: 'profile_updated',
  details: { createdAt: '2026-11-09T14:29:49.020Z', note: 'Updated profile' },
  actorId: 'admin-1',
}]

jest.mock('react-router-dom', () => ({ NavLink: ({ children }) => <a href="/">{children}</a>, useNavigate: () => jest.fn() }))
jest.mock('../data/useDatabaseResource.js', () => ({ useDatabaseResource: () => ({ data: mockLogs, loading: false, error: null, refresh: jest.fn() }) }))
jest.mock('../data/table.js', () => ({ sortRows: rows => rows }))
jest.mock('../api/useEmergencyMode.js', () => ({ useEmergencyMode: () => ({ isEmergencyActive: false, toggleEmergency: jest.fn() }) }))
jest.mock('./Profile_Overlay.jsx', () => () => null)
jest.mock('./Notification.jsx', () => () => null)


test('audit timestamps and timestamp fields in details use Philippine 12-hour time', () => {
  render(<Audit_Logs />)
  const row = screen.getAllByRole('row')[1]
  expect(row.textContent).toContain('11/9/2026')
  expect(row.textContent).toContain('10:29 PM')
  expect(row.textContent).toContain('Created At: 11/9/2026, 10:29 PM')
  expect(row.textContent).not.toContain('.020')

})

test('PDF export and reset appear below metrics in export/reset order', () => {
 const print = jest.spyOn(window, 'print').mockImplementation(() => {});
 render(<Audit_Logs />);
 const actions = screen.getByRole('group', { name: 'Audit log actions' });
 expect(within(actions).getAllByRole('button').map(button => button.textContent)).toEqual(['Export PDF', 'Reset Filter']);
 expect(document.querySelector('.al-summary').compareDocumentPosition(actions) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 fireEvent.click(within(actions).getByRole('button', {name:'Export PDF'}));
 expect(print).toHaveBeenCalledTimes(1);
 print.mockRestore();
 fireEvent.change(screen.getByPlaceholderText('Search by user, action, or details...'), {target:{value:'No matching user'}});
 expect(screen.getByText('No audit logs match the selected filters.')).toBeInTheDocument();
 fireEvent.click(within(actions).getByRole('button', {name:'Reset Filter'}));
 expect(screen.getByPlaceholderText('Search by user, action, or details...')).toHaveValue('');
 expect(within(screen.getByRole('table', {name:'Audit logs'})).getAllByRole('row')).toHaveLength(2);
 expect(document.querySelectorAll('.al-directory col')).toHaveLength(6);
});
