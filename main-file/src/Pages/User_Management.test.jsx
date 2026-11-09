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
  fireEvent.click(screen.getByRole('tab', { name: 'Barangay Officials (BO)' }));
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
  fireEvent.click(screen.getByRole('tab', { name: 'Barangay Officials (BO)' }));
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
  fireEvent.click(screen.getByRole('tab', { name: 'Barangay Officials (BO)' }));
  fireEvent.click(screen.getByRole('button', { name: 'Delete Barangay Staff' }));
  fireEvent.click(screen.getByRole('button', { name: 'Yes, Delete' }));
  await waitFor(() => expect(mockUserRequest).toHaveBeenCalledWith('/staff-1', { method: 'DELETE' }));
});

const useAccounts = (accounts, permissions = {}) => mockUseDatabaseResource.mockImplementation(path => path === 'users/access'
  ? { data: { canView: true, canManage: mockSession.user.role === 'SUPER_ADMIN', ...permissions }, loading: false, error: null, refresh: jest.fn() }
  : { data: accounts, loading: false, error: null, refresh: jest.fn(), request: mockUserRequest });
const resident = (id, overrides = {}) => ({ id, name: 'Resident ' + id, email: id + '@example.invalid', role: 'RESIDENT', barangayId: 'barangay_longos', phone: 'Recorded contact', disabled: false, ...overrides });

test('role tabs separate records and residents retain the requested fields and read-only details', () => {
  mockSession.user.role = 'SUPER_ADMIN';
  useAccounts([{id:'lgu',name:'LGU personnel',role:'LGU_ADMIN'}, {id:'bo',name:'BO personnel',role:'BARANGAY_OFFICIAL'}, resident('one')]);
  render(<User_Management />);
  expect(screen.getByRole('table', {name:'LGU Admins accounts'})).toBeInTheDocument();
  expect(screen.queryByText('BO personnel')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', {name:'Residents'}));
  expect(screen.getByRole('table', {name:'Residents accounts'})).toBeInTheDocument();
  expect(screen.getByRole('columnheader', {name:'Contact Number'})).toBeInTheDocument();
  expect(screen.getByRole('columnheader', {name:/Account Status/})).toBeInTheDocument();
  expect(screen.getByText('Recorded contact')).toBeInTheDocument();
  expect(screen.queryByRole('button', {name:'Edit Resident one'})).not.toBeInTheDocument();
  expect(screen.queryByRole('button', {name:'Delete Resident one'})).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', {name:'View Resident one'}));
  expect(screen.getByRole('dialog')).toHaveTextContent('Read-only');
  expect(mockUserRequest).not.toHaveBeenCalled();
});

test('each tab retains its own search, status and pagination', () => {
  useAccounts([resident('inactive', {disabled:true}), ...Array.from({length:12}, (_,i)=>resident('active-' + String(i).padStart(2,'0'))), {id:'bo',name:'BO personnel',role:'BARANGAY_OFFICIAL'}]);
  render(<User_Management />);
  fireEvent.click(screen.getByRole('tab', {name:'Residents'}));
  fireEvent.change(screen.getByRole('combobox', {name:'Filter by status'}), {target:{value:'Active'}});
  fireEvent.click(screen.getByRole('button', {name:'Next',exact:true}));
  expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', {name:'Barangay Officials (BO)'}));
  expect(screen.getByRole('combobox', {name:'Filter by status'})).toHaveValue('All Status');
  fireEvent.change(screen.getByRole('searchbox', {name:'Search accounts'}), {target:{value:'BO personnel'}});
  fireEvent.click(screen.getByRole('tab', {name:'Residents'}));
  expect(screen.getByRole('searchbox', {name:'Search accounts'})).toHaveValue('');
  expect(screen.getByRole('combobox', {name:'Filter by status'})).toHaveValue('Active');
  expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
  fireEvent.change(screen.getByRole('searchbox', {name:'Search accounts'}), {target:{value:'Recorded contact'}});
  expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', {name:'Barangay Officials (BO)'}));
  expect(screen.getByRole('searchbox', {name:'Search accounts'})).toHaveValue('BO personnel');
});

test('barangay filtering and unavailable resident data do not fabricate accounts', () => {
  useAccounts([resident('longos'), resident('wawa', {barangayId:'barangay_wawa'})]);
  render(<User_Management />);
  fireEvent.click(screen.getByRole('tab', {name:'Residents'}));
  fireEvent.change(screen.getByRole('combobox', {name:'Filter by barangay'}), {target:{value:'Barangay Wawa'}});
  expect(screen.getByText('Resident wawa')).toBeInTheDocument();
  expect(screen.queryByText('Resident longos')).not.toBeInTheDocument();
});

test('staff-only response gives a resident unavailable state with no mutation controls', () => {
  render(<User_Management />);
  fireEvent.click(screen.getByRole('tab', {name:'Residents'}));
  expect(screen.getByText(/Resident records are unavailable/)).toBeInTheDocument();
  expect(screen.getByRole('table', {name:'Residents accounts'})).toBeInTheDocument();
  expect(screen.getByRole('button', {name:'Export CSV'})).toBeDisabled();
});

test('permission denial still hides all account tables and tab controls', () => {
  useAccounts([resident('one')], {canView:false});render(<User_Management />);
  expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
});
