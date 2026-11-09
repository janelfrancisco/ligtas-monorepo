import React from 'react';
import { render, screen } from '@testing-library/react';
import User_Management from './User_Management';

const mockUseDatabaseResource = jest.fn();
jest.mock('react-router-dom', () => ({
  NavLink: ({ to, children, ...props }) => <a href={to} {...props}>{children}</a>,
  useNavigate: () => jest.fn(),
}));
jest.mock('../api/client.js', () => ({
  apiRequest: jest.fn(),
  databasePaths: { users: 'users' },
  getSessionUser: () => ({ id: 'lgu-1', role: 'LGU_ADMIN', name: 'LGU Admin' }),
  setSessionUser: jest.fn(),
}));
jest.mock('../data/useDatabaseResource.js', () => ({ useDatabaseResource: (...args) => mockUseDatabaseResource(...args) }));
jest.mock('../api/useEmergencyMode.js', () => ({ useEmergencyMode: () => ({ isEmergencyActive: false, toggleEmergency: jest.fn() }) }));
jest.mock('./Profile_Overlay.jsx', () => ({ children }) => <div>{children}</div>);
jest.mock('./Notification.jsx', () => ({ children }) => <div>{children}</div>);
jest.mock('../Components/GlobalSearch.jsx', () => () => <div />);
jest.mock('./Add_User.jsx', () => () => null);

beforeEach(() => {
  mockUseDatabaseResource.mockImplementation(path => path === 'users/access'
    ? { data: { canView: true, canManage: false }, loading: false, error: null, refresh: jest.fn() }
    : { data: [{ id: 'staff-1', displayId: 'USR0001', name: 'Barangay Staff', email: 'staff@example.com', role: 'BARANGAY_OFFICIAL', barangayId: 'barangay_longos', disabled: false }], loading: false, error: null, refresh: jest.fn(), request: jest.fn() });
});

test('LGU Admin can filter and view the staff directory without mutation controls', () => {
  render(<User_Management />);
  expect(screen.getByText('Read-only access')).toBeTruthy();
  expect(screen.getByText('USR0001')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'View Barangay Staff' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Add Staff Account' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Edit Barangay Staff' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Delete Barangay Staff' })).toBeNull();
});
