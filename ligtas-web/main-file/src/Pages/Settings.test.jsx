import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import Settings from './Settings.jsx';
import {setAccessToken} from '../api/client';

const mockSession = { user: { id: 'lgu-1', role: 'LGU_ADMIN', name: 'LGU Admin', email: 'admin@example.com' } };
const mockOptionalRequest = jest.fn();
const mockProfileRequest = jest.fn();
const mockProfile = { name: 'LGU Admin', role: 'LGU_ADMIN', email: 'admin@example.com', phone: '09171234567', barangayId: '', photoURL: '' };
const mockProfileError = { current: null };
const mockPreferencesError = { current: null };
const mockRefreshPreferences = jest.fn();
const mockUpdatePreferences = jest.fn();
const mockPreferences = { theme: false, language: 'English', timezone: 'Asia/Manila (GMT+8)', notifications: { email: true, push: true, critical: true, reports: true } };

jest.mock('react-router-dom', () => ({
  NavLink: ({ to, children, ...props }) => <a href={to} {...props}>{children}</a>,
  useNavigate: () => jest.fn(),
}));
jest.mock('../api/client.js', () => ({
  databasePaths: { profile: 'profile', settings: 'settings' },
  getSessionUser: () => mockSession.user,
  setSessionUser: jest.fn(),
  setAccessToken: jest.fn(),
  optionalDatabaseRequest: (...args) => mockOptionalRequest(...args),
}));
jest.mock('../data/useDatabaseResource.js', () => ({
  useDatabaseResource: () => ({ data: mockProfile, loading: false, error: mockProfileError.current, refresh: jest.fn(), request: (...args) => mockProfileRequest(...args) }),
}));
jest.mock('../api/useEmergencyMode.js', () => ({ useEmergencyMode: () => ({ isEmergencyActive: false, toggleEmergency: jest.fn() }) }));
jest.mock('../contexts/PreferencesContext.jsx', () => ({ usePreferences: () => ({ preferences: mockPreferences, updatePreferences: mockUpdatePreferences, error: mockPreferencesError.current, refresh: mockRefreshPreferences }) }));
jest.mock('./Profile_Overlay.jsx', () => () => <div />);
jest.mock('./Notification.jsx', () => () => <div />);
jest.mock('../Components/GlobalSearch.jsx', () => () => <div />);
jest.mock('../data/profileImage.js', () => ({ compressProfileImage: jest.fn() }));

beforeEach(() => {
  mockOptionalRequest.mockReset();
  mockOptionalRequest.mockResolvedValue({version:'1.0.0',api:'online',database:'online',checkedAt:new Date().toISOString()});
  mockUpdatePreferences.mockReset();mockUpdatePreferences.mockResolvedValue({});
  mockProfileRequest.mockReset();
  mockPreferencesError.current = null;
  mockRefreshPreferences.mockReset();
  mockProfileError.current = null;
  mockSession.user.role = 'LGU_ADMIN';
  Object.assign(mockProfile, { name: 'LGU Admin', role: 'LGU_ADMIN', email: 'admin@example.com', phone: '09171234567', barangayId: '', photoURL: '' });
});

test('profile email is read-only and profile save does not bypass email verification', async () => {
  mockProfileRequest.mockResolvedValue({ ...mockProfile, phone: '09171234567' });
  render(<Settings />);
  expect(screen.getByLabelText('Email Address')).toHaveProperty('readOnly', true);
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
  await waitFor(() => expect(mockProfileRequest).toHaveBeenCalled());
  expect(mockProfileRequest.mock.calls[0][1].body).not.toHaveProperty('email');
});

test('wrong current password highlights the corresponding field',async()=>{
 mockOptionalRequest.mockImplementation(path=>path==='profile/password'?Promise.reject(new Error('Your current password is incorrect.')):Promise.resolve({version:'1.0.0',api:'online',database:'online'}));render(<Settings/>);
 const current=screen.getAllByLabelText('Current Password')[1];fireEvent.change(current,{target:{value:'incorrect'}});fireEvent.change(screen.getByLabelText('New Password'),{target:{value:'a-long-new-password'}});fireEvent.change(screen.getByLabelText('Confirm Password'),{target:{value:'a-long-new-password'}});fireEvent.click(screen.getByRole('button',{name:'Update Password'}));
 await waitFor(()=>expect(current).toHaveAttribute('aria-invalid','true'));expect(screen.getByText('Your current password is incorrect.')).toHaveAttribute('role','alert');
});

test('email change requests a Firebase verification email and keeps the current address', async () => {
  mockOptionalRequest.mockResolvedValue({ pending: true, email: 'admin@example.com', pendingEmail: 'new@example.com' });
  render(<Settings />);
  fireEvent.change(screen.getByLabelText('New Email Address'), { target: { value: 'new@example.com' } });
  fireEvent.change(screen.getAllByLabelText('Current Password')[0], { target: { value: 'current-password' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send Verification Link' }));
  await waitFor(() => expect(mockOptionalRequest).toHaveBeenCalledWith('profile/email/change', {
    method: 'POST', body: { newEmail: 'new@example.com', currentPassword: 'current-password' },
  }));
  expect(screen.getByLabelText('Email Address')).toHaveValue('admin@example.com');
  expect(await screen.findByText(/Verification pending for/)).toBeTruthy();
});

test('LGU Admin sees the full settings interface even when profile loading fails', async () => {
  mockProfileError.current = new Error('Profile service unavailable.');
  render(<Settings />);
  expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Security Settings' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Notification Preferences' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Appearance' })).toBeInTheDocument();
  await waitFor(()=>expect(screen.getAllByRole('alert').some(node=>node.textContent.includes('Profile service unavailable.'))).toBe(true));
});

test.each(['LGU_ADMIN','SUPER_ADMIN'])('%s has supported settings without barangay, language, timezone, email notifications or backup controls',async role=>{
 mockSession.user.role=role;mockProfile.role=role;render(<Settings/>);
 for(const heading of ['Profile Settings','Change Email Address','Security Settings','Notification Preferences','Appearance','System Information'])expect(screen.getByRole('heading',{name:heading})).toBeInTheDocument();
 for(const text of ['Language','Timezone','Email Notifications','Data & Backup'])expect(screen.queryByText(text,{exact:true})).not.toBeInTheDocument();
 expect(screen.queryByLabelText('Barangay')).not.toBeInTheDocument();
 await waitFor(()=>expect(screen.getByTestId('system-status-service')).toHaveTextContent('Backend: Online'));
 expect(screen.getByTestId('system-status-database')).toHaveTextContent('Database: Online');
});
test('status failures clear prior healthy indicators and keep database unknown',async()=>{
 render(<Settings/>);await waitFor(()=>expect(screen.getByTestId('system-status-service')).toHaveTextContent('Backend: Online'));
 mockOptionalRequest.mockRejectedValueOnce(new Error('Connection lost.'));
 fireEvent.click(screen.getByRole('button',{name:'Refresh system status'}));
 await waitFor(()=>expect(screen.getByTestId('system-status-service')).toHaveTextContent('Backend: Unavailable'));
 expect(screen.getByTestId('system-status-database')).toHaveTextContent('Database: Not verified');expect(screen.queryByText('LigTAS 1.0.0')).not.toBeInTheDocument();
});
test('password visibility, required fields, strength and matching validation work without API calls',()=>{
 render(<Settings/>);const current=screen.getAllByLabelText('Current Password')[1];
 expect(current).toHaveAttribute('type','password');fireEvent.click(screen.getByRole('button',{name:'Show current password'}));expect(current).toHaveAttribute('type','text');fireEvent.click(screen.getByRole('button',{name:'Hide current password'}));expect(current).toHaveAttribute('type','password');
 fireEvent.click(screen.getByRole('button',{name:'Update Password'}));expect(current).toHaveAttribute('aria-invalid','true');
 fireEvent.change(current,{target:{value:'current-password'}});fireEvent.change(screen.getByLabelText('New Password'),{target:{value:'short'}});fireEvent.change(screen.getByLabelText('Confirm Password'),{target:{value:'mismatch'}});fireEvent.click(screen.getByRole('button',{name:'Update Password'}));
 expect(screen.getByText('Use at least 12 characters with visible text.')).toBeInTheDocument();expect(screen.getByText('New passwords do not match.')).toBeInTheDocument();expect(mockOptionalRequest.mock.calls.some(call=>call[0]==='profile/password')).toBe(false);
});
test('notification changes persist only supported keys and revert when saving fails',async()=>{
 render(<Settings/>);const toggle=screen.getByRole('button',{name:'Toggle report updates'});
 mockUpdatePreferences.mockRejectedValueOnce(new Error('Save failed.'));fireEvent.click(toggle);
 await waitFor(()=>expect(mockUpdatePreferences).toHaveBeenCalledWith({notifications:{push:true,critical:true,reports:false}}));await waitFor(()=>expect(toggle).toHaveAttribute('aria-pressed','true'));
});
test('profile save excludes municipality-level barangay assignment and validates an empty name',async()=>{
 mockProfile.barangayId='barangay_santol';mockProfileRequest.mockResolvedValue({...mockProfile});render(<Settings/>);fireEvent.click(screen.getByRole('button',{name:'Save Changes'}));await waitFor(()=>expect(mockProfileRequest).toHaveBeenCalled());expect(mockProfileRequest.mock.calls[0][1].body).not.toHaveProperty('barangayId');
 await waitFor(()=>expect(screen.getByRole('button',{name:'Save Changes'})).toBeEnabled());fireEvent.change(screen.getByLabelText('Full Name'),{target:{value:'   '}});fireEvent.click(screen.getByRole('button',{name:'Save Changes'}));expect(screen.getByLabelText('Full Name')).toHaveAttribute('aria-invalid','true');
});

test('non-string profile fields degrade to safe empty values instead of crashing Settings', () => {
  mockProfile.role = { malformed: true };
  mockProfile.phone = 5550100;
  render(<Settings />);
  expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();
  expect(screen.getByLabelText('Role')).toHaveValue('');
  expect(screen.getByLabelText('Phone Number')).toHaveValue('');
});

test('saved preference request failure leaves Settings visible and offers retry', () => {
  mockPreferencesError.current = new Error('Settings service unavailable.');
  render(<Settings />);
  expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('Settings service unavailable.');
  fireEvent.click(screen.getByRole('button', { name: 'Retry preferences' }));
  expect(mockRefreshPreferences).toHaveBeenCalledTimes(1);
});

test('password success requires backend confirmation and replaces the authenticated session token',async()=>{
 mockOptionalRequest.mockImplementation(path=>Promise.resolve(path==='profile/password'?{updated:true,token:'confirmed-test-token'}:{version:'1.0.0',api:'online',database:'online'}));render(<Settings/>);
 fireEvent.change(screen.getAllByLabelText('Current Password')[1],{target:{value:'old-password'}});fireEvent.change(screen.getByLabelText('New Password'),{target:{value:'a-long-new-password'}});fireEvent.change(screen.getByLabelText('Confirm Password'),{target:{value:'a-long-new-password'}});fireEvent.click(screen.getByRole('button',{name:'Update Password'}));
 await waitFor(()=>expect(setAccessToken).toHaveBeenCalledWith('confirmed-test-token'));expect(screen.getByLabelText('New Password')).toHaveValue('');expect(screen.getByText('Password updated successfully.')).toBeInTheDocument();
});
test('an incomplete password response cannot claim success or discard entered values',async()=>{
 mockOptionalRequest.mockImplementation(path=>Promise.resolve(path==='profile/password'?{}:{version:'1.0.0',api:'online',database:'online'}));render(<Settings/>);
 fireEvent.change(screen.getAllByLabelText('Current Password')[1],{target:{value:'old-password'}});fireEvent.change(screen.getByLabelText('New Password'),{target:{value:'a-long-new-password'}});fireEvent.change(screen.getByLabelText('Confirm Password'),{target:{value:'a-long-new-password'}});fireEvent.click(screen.getByRole('button',{name:'Update Password'}));
 await screen.findByText('Password update was not confirmed. Please try again.');expect(screen.queryByText('Password updated successfully.')).not.toBeInTheDocument();expect(screen.getByLabelText('New Password')).toHaveValue('a-long-new-password');
});
