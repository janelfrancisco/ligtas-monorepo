import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import User_Management from './User_Management';
import { timestamp } from '../data/monitoring.js';

const mockUseDatabaseResource = jest.fn();
const mockUserRequest = jest.fn();
const mockSetUsers = jest.fn();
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

beforeEach(() => {
  mockUserRequest.mockReset();
  mockUserRequest.mockResolvedValue({disabled:true});
  mockSetUsers.mockReset();
  mockSession.user = { id: 'lgu-1', role: 'LGU_ADMIN', name: 'LGU Admin' };
  mockUseDatabaseResource.mockImplementation(path => path === 'users/access'
    ? { data: { canView: true, canManage: mockSession.user.role === 'SUPER_ADMIN' }, loading: false, error: null, refresh: jest.fn() }
    : { data: [{ id: 'staff-1', displayId: 'USR0001', name: 'Barangay Staff', email: 'staff@example.com', role: 'BARANGAY_OFFICIAL', barangayId: 'barangay_longos', disabled: false }], setData: mockSetUsers, loading: false, error: null, refresh: jest.fn(), request: mockUserRequest });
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
  expect(screen.queryByRole('button', { name: 'Delete Barangay Staff' })).toBeNull();expect(screen.getByRole('button', { name: 'Deactivate Barangay Staff' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'View Barangay Staff' }));
  expect(screen.getByRole('button', { name: 'Send Password Reset' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Edit User' }));
  expect(screen.getByLabelText('Email address')).toHaveProperty('readOnly', true);
});

test('Super Admin deactivation confirmation uses the selected BO user ID', async () => {
  mockSession.user = { id: 'super-1', role: 'SUPER_ADMIN', name: 'Super Admin' };
  render(<User_Management />);
  fireEvent.click(screen.getByRole('tab', { name: 'Barangay Officials (BO)' }));
  fireEvent.click(screen.getByRole('button', { name: 'Deactivate Barangay Staff' }));
  fireEvent.click(screen.getByRole('button', { name: 'Deactivate account' }));
  await waitFor(() => expect(mockUserRequest).toHaveBeenCalledWith('/staff-1/status', { method: 'PATCH', body: {disabled:true} }));
});

const useAccounts = (accounts, permissions = {}) => mockUseDatabaseResource.mockImplementation(path => path === 'users/access'
  ? { data: { canView: true, canManage: mockSession.user.role === 'SUPER_ADMIN', ...permissions }, loading: false, error: null, refresh: jest.fn() }
  : { data: accounts, setData: mockSetUsers, loading: false, error: null, refresh: jest.fn(), request: mockUserRequest });
const resident = (id, overrides = {}) => ({ id, name: 'Resident ' + id, email: id + '@example.invalid', role: 'RESIDENT', barangayId: 'barangay_longos', phone: 'Recorded contact', disabled: false, ...overrides });

test('role tabs separate records and residents retain the requested fields and read-only details', () => {
  mockSession.user.role = 'SUPER_ADMIN';
  useAccounts([{id:'lgu',name:'LGU personnel',role:'LGU_ADMIN'}, {id:'bo',name:'BO personnel',role:'BARANGAY_OFFICIAL'}, resident('one')]);
  render(<User_Management />);
  expect(screen.getByRole('table', {name:'LGU Administrators accounts'})).toBeInTheDocument();
  expect(screen.queryByText('BO personnel')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', {name:'Residents'}));
  expect(screen.getByRole('table', {name:'Residents accounts'})).toBeInTheDocument();
  expect(screen.getByRole('columnheader', {name:/Contact Number/})).toBeInTheDocument();
  expect(screen.getByRole('columnheader', {name:/Account Status/})).toBeInTheDocument();
  expect(screen.getByRole('columnheader', {name:/Account ID/})).toBeInTheDocument();
  expect(screen.getByRole('columnheader', {name:/Last Active/})).toBeInTheDocument();
  expect(screen.getByRole('columnheader', {name:/Last Login/})).toBeInTheDocument();
  expect(screen.getByText('Recorded contact')).toBeInTheDocument();
  expect(screen.queryByRole('button', {name:'Edit Resident one'})).not.toBeInTheDocument();
  expect(screen.queryByRole('button', {name:'Delete Resident one'})).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', {name:'View Resident one'}));
  expect(screen.getByRole('dialog')).toHaveTextContent('Profile details are read-only');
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

test('a successful directory response with no residents shows an accurate empty state', () => {
  render(<User_Management />);
  fireEvent.click(screen.getByRole('tab', {name:'Residents'}));
  expect(screen.getByText('No registered resident accounts were found.')).toBeInTheDocument();
  expect(screen.getByRole('table', {name:'Residents accounts'})).toBeInTheDocument();
  expect(screen.getByRole('button', {name:'Export CSV'})).toBeDisabled();
});

test('exactly three summary cards use live account roles and include registered residents', () => {
  mockSession.user.role = 'SUPER_ADMIN';
  useAccounts([
    { id:'super', role:'SUPER_ADMIN', name:'Super Admin' },
    { id:'lgu-one', role:'LGU_ADMIN', name:'LGU One' },
    { id:'lgu-two', role:'LGU_ADMIN', name:'LGU Two' },
    { id:'bo', role:'BARANGAY_OFFICIAL', name:'BO' },
    resident('resident-one'), resident('resident-two'),
  ]);
  render(<User_Management />);
  const cards = screen.getAllByTestId('user-summary-card');
  expect(cards).toHaveLength(3);
  expect(cards[0]).toHaveTextContent('LGU Administrators');
  expect(cards[0]).toHaveTextContent('3');
  expect(cards[1]).toHaveTextContent('Barangay Officials');
  expect(cards[1]).toHaveTextContent('1');
  expect(cards[2]).toHaveTextContent('Residents');
  expect(cards[2]).toHaveTextContent('2');
  expect(screen.queryByText('Staff Accounts')).not.toBeInTheDocument();
  expect(screen.queryByText('Super Admins')).not.toBeInTheDocument();
  expect(screen.queryByText('LGU Admins')).not.toBeInTheDocument();
});

test('backend directory failures show an error and retry instead of zero counts or an empty residents state', () => {
  const refresh = jest.fn();
  mockUseDatabaseResource.mockImplementation(path => path === 'users/access'
    ? { data: { canView: true, canManage: true }, loading: false, error: null, refresh: jest.fn() }
    : path === 'access-requests'
      ? { data: [], loading: false, error: null, refresh: jest.fn() }
    : { data: [], loading: false, error: new Error('Directory unavailable.'), refresh, request: mockUserRequest });
  render(<User_Management />);
  expect(screen.getByRole('alert')).toHaveTextContent('Directory unavailable.');
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(refresh).toHaveBeenCalled();
  expect(screen.queryByTestId('user-summary-card')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', { name: 'Residents' }));
  expect(screen.queryByText('No registered resident accounts were found.')).not.toBeInTheDocument();
});

test('permission-service failure offers retry without exposing a zero-user directory', () => {
  const retryAccess = jest.fn();
  mockUseDatabaseResource.mockImplementation(path => path === 'users/access'
    ? { data: null, loading: false, error: new Error('Permission service unavailable.'), refresh: retryAccess }
    : { data: [], loading: false, error: null, refresh: jest.fn(), request: mockUserRequest });
  render(<User_Management />);
  expect(screen.getByRole('alert')).toHaveTextContent('Permission service unavailable.');
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(retryAccess).toHaveBeenCalled();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(screen.queryByTestId('user-summary-card')).not.toBeInTheDocument();
});

test('permission denial still hides all account tables and tab controls', () => {
  useAccounts([resident('one')], {canView:false});render(<User_Management />);
  expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
});

test('missing readable IDs show a backfill status while the full Firebase UID remains copyable', async () => {
  const uid = '7EEmxk2SgHez8A3h7OfT297';
  const writeText = jest.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  useAccounts([resident(uid)]);
  render(<User_Management />);
  fireEvent.click(screen.getByRole('tab', { name: 'Residents' }));

  expect(screen.getByText('Pending backfill')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Copy full Firebase Account ID' })).toBeInTheDocument();
  fireEvent.change(screen.getByRole('searchbox', { name: 'Search accounts' }), { target: { value: uid } });
  expect(screen.getByText('Resident ' + uid)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Copy full Firebase Account ID' }));
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(uid));

  fireEvent.click(screen.getByRole('button', { name: 'View Resident ' + uid }));
  expect(screen.getAllByText('Pending backfill').length).toBeGreaterThanOrEqual(2);
  expect(screen.getAllByRole('button', { name: 'Copy full Firebase Account ID' })).toHaveLength(2);
});

test('backend account IDs appear in resident tables and account details', () => {
  const uid = 'firebase-user-uid';
  useAccounts([resident(uid, { accountId: 'ACC-00042', displayId: 'USR0009' })]);
  render(<User_Management />);
  fireEvent.click(screen.getByRole('tab', { name: 'Residents' }));
  expect(screen.getByText('ACC-00042')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'View Resident ' + uid }));
  expect(screen.getAllByText('ACC-00042')).toHaveLength(2);
  expect(screen.queryByText('USR0009')).not.toBeInTheDocument();
});

test('short display IDs remain unchanged while the copy action retains the Firebase UID', async () => {
  const uid = 'firebase-uid-which-is-long';
  const writeText = jest.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  useAccounts([resident(uid, { displayId: 'USR0042' })]);
  render(<User_Management />);
  fireEvent.click(screen.getByRole('tab', { name: 'Residents' }));

  expect(screen.getByText('USR0042')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Copy full Firebase Account ID' }));
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(uid));
});

test('access-request approval registers through POST /users with the request ID', async () => {
  mockSession.user = { id: 'super-1', role: 'SUPER_ADMIN', name: 'Super Admin' };
  const request = { id: 'access-req-42', fullName: 'Applicant Example', email: 'applicant@example.test', role: 'LGU Admin', position: 'LGU Staff', barangay: 'Balagtas', phone: '09170000000', status: 'Pending', reason: 'Municipal response work' };
  const refresh = jest.fn().mockResolvedValue(undefined);
  const createUser = jest.fn().mockResolvedValue({ name: request.fullName, email: request.email });
  mockUseDatabaseResource.mockImplementation(path => path === 'users/access'
    ? { data: { canView: true, canManage: true }, loading: false, error: null, refresh: jest.fn() }
    : path === 'access-requests'
      ? { data: [request], loading: false, error: null, refresh, request: jest.fn() }
      : { data: [], loading: false, error: null, refresh, request: createUser });

  render(<User_Management />);
  fireEvent.click(screen.getByRole('row', { name: /Review access request from Applicant Example/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Accept and Register' }));
  expect(screen.getByLabelText('EMAIL ADDRESS')).toHaveProperty('readOnly', true);
  fireEvent.change(screen.getByLabelText('INITIAL PASSWORD'), { target: { value: 'capstone-password-123' } });
  fireEvent.change(screen.getByLabelText('STATUS'), { target: { value: 'Active' } });
  fireEvent.click(screen.getByRole('button', { name: 'Register' }));

  await waitFor(() => expect(createUser).toHaveBeenCalledWith('', expect.objectContaining({
    method: 'POST',
    body: expect.objectContaining({ name: request.fullName, email: request.email, accessRequestId: request.id, role: 'LGU_ADMIN' }),
  })));
  expect(await screen.findByText(/has been registered successfully/)).toBeInTheDocument();
});

test.each([{label:'unavailable delivery status',notification:{emailSent:false},message:/No email notification was sent/},{label:'SMTP accepted',notification:{emailSent:true,emailStatus:'accepted'},message:/rejection email with the reason was sent/},{label:'missing SMTP configuration',notification:{emailSent:false,emailStatus:'not_configured'},message:/outgoing email is not configured/},{label:'SMTP delivery failure',notification:{emailSent:false,emailStatus:'failed'},message:/email delivery failed/}])('access-request rejection sends the reason and reports $label', async ({notification,message}) => {
  mockSession.user = { id: 'super-1', role: 'SUPER_ADMIN', name: 'Super Admin' };
  const request = { id: 'access-req-43', fullName: 'Applicant Example', email: 'applicant@example.test', role: 'LGU Admin', status: 'Pending', reason: 'Municipal response work' };
  const rejectRequest = jest.fn().mockResolvedValue({ status: 'Rejected', notification });
  mockUseDatabaseResource.mockImplementation(path => path === 'users/access'
    ? { data: { canView: true, canManage: true }, loading: false, error: null, refresh: jest.fn() }
    : path === 'access-requests'
      ? { data: [request], loading: false, error: null, refresh: jest.fn(), request: rejectRequest }
      : { data: [], loading: false, error: null, refresh: jest.fn(), request: mockUserRequest });

  render(<User_Management />);
  fireEvent.click(screen.getByRole('row', { name: /Review access request from Applicant Example/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
  expect(screen.getByText(/rejection reason will be emailed/)).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Reason for rejection'), { target: { value: 'Please provide an official appointment record.' } });
  fireEvent.click(screen.getByRole('button', { name: 'Confirm rejection' }));

  await waitFor(() => expect(rejectRequest).toHaveBeenCalledWith('/access-req-43', {
    method: 'PATCH', body: { status: 'Rejected', rejectionReason: 'Please provide an official appointment record.' },
  }));
  expect(await screen.findByText(message)).toBeInTheDocument();
});

test('all directory timestamps render in Manila time and invalid or missing values stay unrecorded', () => {
  const validIso = '2026-11-09T02:00:00.000Z';
  const validFirebaseTimestamp = { _seconds: 1_794_196_800, _nanoseconds: 0 };
  useAccounts([
    resident('timed', { lastActiveAt: validIso, lastLoginAt: validFirebaseTimestamp }),
    resident('missing', { lastActiveAt: null, lastLoginAt: 'not-a-date' }),
  ]);
  render(<User_Management />);
  fireEvent.click(screen.getByRole('tab', { name: 'Residents' }));

  expect(screen.getByText(timestamp(validIso))).toBeInTheDocument();
  expect(screen.getByText(timestamp(validFirebaseTimestamp))).toBeInTheDocument();
  expect(screen.getAllByText('Not recorded').length).toBeGreaterThanOrEqual(2);
});

for(const role of ['LGU_ADMIN','SUPER_ADMIN'])test(role+' can deactivate resident accounts with a status-only request',async()=>{mockSession.user.role=role;useAccounts([resident('one')]);mockUserRequest.mockResolvedValue({disabled:true});render(<User_Management/>);fireEvent.click(screen.getByRole('tab',{name:'Residents'}));fireEvent.click(screen.getByRole('button',{name:'Deactivate Resident one'}));expect(screen.getByRole('alertdialog')).toHaveTextContent('Existing reports and records will be retained');fireEvent.click(screen.getByRole('button',{name:'Deactivate account'}));await waitFor(()=>expect(mockUserRequest).toHaveBeenCalledWith('/one/status',{method:'PATCH',body:{disabled:true}}));await waitFor(()=>expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());});
test('failed deactivation remains open and does not claim success',async()=>{useAccounts([resident('one')]);mockUserRequest.mockRejectedValue(new Error('Access denied'));render(<User_Management/>);fireEvent.click(screen.getByRole('tab',{name:'Residents'}));fireEvent.click(screen.getByRole('button',{name:'Deactivate Resident one'}));fireEvent.click(screen.getByRole('button',{name:'Deactivate account'}));await waitFor(()=>expect(screen.getByRole('alert')).toHaveTextContent('Access denied'));expect(screen.getByRole('alertdialog')).toBeInTheDocument();expect(screen.queryByText('Account deactivated.')).not.toBeInTheDocument();});
test('LGU Admin cannot reactivate disabled residents and CSV has the shared export icon',()=>{useAccounts([resident('one',{disabled:true})]);render(<User_Management/>);fireEvent.click(screen.getByRole('tab',{name:'Residents'}));expect(screen.queryByRole('button',{name:'Deactivate Resident one'})).not.toBeInTheDocument();expect(screen.queryByRole('button',{name:'Reactivate Resident one'})).not.toBeInTheDocument();expect(screen.getByRole('button',{name:'Export CSV'}).querySelector('svg')).not.toBeNull();});

test.each(['RESIDENT','BARANGAY_OFFICIAL','LGU_ADMIN','SUPER_ADMIN'])('Super Admin reactivation of %s requires confirmation and cancellation sends no request',async backendRole=>{
  mockSession.user={id:'super-caller',role:'SUPER_ADMIN'};
  useAccounts([{id:'target',name:'Disabled user',role:backendRole,disabled:true}]);
  render(<User_Management/>);
  if(backendRole!=='LGU_ADMIN'&&backendRole!=='SUPER_ADMIN')fireEvent.click(screen.getByRole('tab',{name:backendRole==='RESIDENT'?'Residents':'Barangay Officials (BO)'}));
  fireEvent.click(screen.getByRole('button',{name:'Reactivate Disabled user'}));
  expect(screen.getByRole('alertdialog')).toHaveTextContent('existing role and barangay assignment');
  expect(mockUserRequest).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button',{name:'Cancel'}));
  expect(mockUserRequest).not.toHaveBeenCalled();
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Reactivate Disabled user'}));
  mockUserRequest.mockResolvedValue({id:'target',disabled:false});
  fireEvent.click(screen.getByRole('button',{name:'Reactivate account'}));
  await waitFor(()=>expect(mockUserRequest).toHaveBeenCalledWith('/target/status',{method:'PATCH',body:{disabled:false}}));
  await waitFor(()=>expect(screen.getByText('Account reactivated.')).toBeInTheDocument());
  expect(mockSetUsers).toHaveBeenCalledTimes(1);
});

test('the successful status response updates the table immediately even if refresh cannot fetch new data',async()=>{
  mockSession.user.role='SUPER_ADMIN';
  const original=resident('one',{disabled:true,householdId:'original-household'});
  const refresh=jest.fn().mockResolvedValue([]);
  mockUseDatabaseResource.mockImplementation(function useFixtureResource(path){
    const [data,setData]=React.useState([original]);
    return path==='users/access'?{data:{canView:true,canManage:true},refresh}:
      {data,setData,refresh,request:mockUserRequest,loading:false,error:null};
  });
  mockUserRequest.mockResolvedValue({id:'one',disabled:false});
  render(<User_Management/>);fireEvent.click(screen.getByRole('tab',{name:'Residents'}));
  fireEvent.click(screen.getByRole('button',{name:'Reactivate Resident one'}));
  fireEvent.click(screen.getByRole('button',{name:'Reactivate account'}));
  await waitFor(()=>expect(screen.getByRole('button',{name:'Deactivate Resident one'})).toBeInTheDocument());
  expect(screen.queryByRole('button',{name:'Reactivate Resident one'})).not.toBeInTheDocument();
  expect(screen.getByRole('row',{name:/Resident one/})).toHaveTextContent('Active');
});

test.each([new Error('Account status could not be confirmed'),{disabled:true}])('failed or unconfirmed reactivation stays open without changing the table',async result=>{
  mockSession.user.role='SUPER_ADMIN';useAccounts([resident('one',{disabled:true})]);
  if(result instanceof Error)mockUserRequest.mockRejectedValue(result);else mockUserRequest.mockResolvedValue(result);
  render(<User_Management/>);fireEvent.click(screen.getByRole('tab',{name:'Residents'}));
  fireEvent.click(screen.getByRole('button',{name:'Reactivate Resident one'}));fireEvent.click(screen.getByRole('button',{name:'Reactivate account'}));
  await waitFor(()=>expect(screen.getByRole('alert')).toHaveTextContent(/confirm/));
  expect(screen.getByRole('alertdialog')).toBeInTheDocument();expect(mockSetUsers).not.toHaveBeenCalled();
  expect(screen.queryByText('Account reactivated.')).not.toBeInTheDocument();
});

test('Super Admin cannot change their own account status through the table',()=>{
  mockSession.user={id:'self',role:'SUPER_ADMIN'};useAccounts([{id:'self',name:'Self',role:'SUPER_ADMIN',disabled:false}]);
  render(<User_Management/>);expect(screen.queryByRole('button',{name:'Deactivate Self'})).not.toBeInTheDocument();
});
test('edit user removes photo controls and preserves single-field inputs',()=>{mockSession.user.role='SUPER_ADMIN';render(<User_Management/>);fireEvent.click(screen.getByRole('tab',{name:'Barangay Officials (BO)'}));fireEvent.click(screen.getByRole('button',{name:'Edit Barangay Staff'}));expect(screen.getByRole('dialog').querySelector('input[type="file"]')).toBeNull();expect(screen.queryByRole('button',{name:'Change profile picture'})).not.toBeInTheDocument();expect(screen.getByLabelText('Full name')).toBeInTheDocument();expect(screen.getByLabelText('Phone number')).toBeInTheDocument();});

test('LGU Admin cannot see LGU staff requests and the municipal table has no barangay column', () => {
  const request = {id:'staff-request',role:'LGU Staff',fullName:'Municipal Applicant',status:'Pending',email:'municipal@example.test'};
  mockUseDatabaseResource.mockImplementation(path => path === 'users/access'
    ? {data:{canView:true,canManage:false},loading:false,error:null,refresh:jest.fn()}
    : path === 'access-requests' ? {data:[request],loading:false,error:null,refresh:jest.fn()}
    : {data:[],loading:false,error:null,refresh:jest.fn(),request:mockUserRequest});
  render(<User_Management/>);
  expect(screen.queryByText('Pending Access Requests')).not.toBeInTheDocument();
  expect(screen.queryByRole('columnheader',{name:/Barangay/})).not.toBeInTheDocument();
  expect(screen.queryByRole('row',{name:/Municipal Applicant/})).not.toBeInTheDocument();
});
