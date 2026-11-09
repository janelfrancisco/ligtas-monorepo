import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import User_Management from './User_Management';

const mockUseDatabaseResource = jest.fn();
const mockUserRequest = jest.fn();
const mockSession = { user: { id: 'lgu-1', role: 'LGU_ADMIN', name: 'LGU Admin' } };
jest.mock('react-router-dom', () => ({
  NavLink: ({ to, children, ...props }) => <a href={to} {...props}>{children}</a>,
  useNavigate: () => jest.fn(),
}));
jest.mock('../api/client.js', () => ({
  apiRequest: jest.fn(),
  databasePaths: { users: 'users' },
  getSessionUser: () => mockSession.user,
  setSessionUser: jest.fn(),
}));
jest.mock('../data/useDatabaseResource.js', () => ({ useDatabaseResource: (...args) => mockUseDatabaseResource(...args) }));
jest.mock('../api/useEmergencyMode.js', () => ({ useEmergencyMode: () => ({ isEmergencyActive: false, toggleEmergency: jest.fn() }) }));
jest.mock('./Profile_Overlay.jsx', () => ({ children }) => <div>{children}</div>);
jest.mock('./Notification.jsx', () => ({ children }) => <div>{children}</div>);
jest.mock('../Components/GlobalSearch.jsx', () => () => <div />);
jest.mock('./Add_User.jsx', () => () => null);

beforeEach(() => {
  mockUserRequest.mockReset();
  mockSession.user = { id: 'lgu-1', role: 'LGU_ADMIN', name: 'LGU Admin' };
  mockUseDatabaseResource.mockImplementation(path => path === 'users/access'
    ? { data: { canView: true, canManage: mockSession.user.role === 'SUPER_ADMIN' }, loading: false, error: null, refresh: jest.fn() }
    : { data: [{ id: 'staff-1', displayId: 'USR0001', name: 'Barangay Staff', email: 'staff@example.com', role: 'BARANGAY_OFFICIAL', barangayId: 'barangay_longos', disabled: false }], loading: false, error: null, refresh: jest.fn(), request: mockUserRequest });
});

test('LGU Admin can filter and view the staff directory without mutation controls', () => {
  render(<User_Management />);
  expect(screen.getByText('Read-only access')).toBeTruthy();
  expect(screen.getByText('USR0001')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'View Barangay Staff' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'View Barangay Staff' }));
  expect(screen.queryByRole('button', { name: 'Send Password Reset' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Add Staff Account' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Edit Barangay Staff' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Delete Barangay Staff' })).toBeNull();
});

test('Super Admin can see the staff account management controls', () => {
  mockSession.user = { id: 'super-1', role: 'SUPER_ADMIN', name: 'Super Admin' };
  render(<User_Management />);
  expect(screen.getByRole('button', { name: /Add Staff Account/ })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Edit Barangay Staff' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Delete Barangay Staff' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'View Barangay Staff' }));
  expect(screen.getByRole('button', { name: 'Send Password Reset' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Edit User' }));
  expect(screen.getByLabelText('Email address')).toHaveProperty('readOnly', true);
});

test('Super Admin delete confirmation uses the selected user ID', async () => {
  mockSession.user = { id: 'super-1', role: 'SUPER_ADMIN', name: 'Super Admin' };
  render(<User_Management />);
  fireEvent.click(screen.getByRole('button', { name: 'Delete Barangay Staff' }));
  fireEvent.click(screen.getByRole('button', { name: 'Yes, Delete' }));
  await waitFor(() => expect(mockUserRequest).toHaveBeenCalledWith('/staff-1', { method: 'DELETE' }));
});
