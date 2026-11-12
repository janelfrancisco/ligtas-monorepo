import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Settings from './Settings.jsx';

const mockSession = { user: { id: 'lgu-1', role: 'LGU_ADMIN', name: 'LGU Admin', email: 'admin@example.com' } };
const mockOptionalRequest = jest.fn();
const mockProfileRequest = jest.fn();
const mockProfile = { name: 'LGU Admin', role: 'LGU_ADMIN', email: 'admin@example.com', phone: '09171234567', barangayId: '', photoURL: '' };
const mockProfileError = { current: null };
const mockPreferencesError = { current: null };
const mockRefreshPreferences = jest.fn();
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
jest.mock('../contexts/PreferencesContext.jsx', () => ({ usePreferences: () => ({ preferences: mockPreferences, updatePreferences: jest.fn(), error: mockPreferencesError.current, refresh: mockRefreshPreferences }) }));
jest.mock('./Profile_Overlay.jsx', () => () => <div />);
jest.mock('./Notification.jsx', () => () => <div />);
jest.mock('../Components/GlobalSearch.jsx', () => () => <div />);
jest.mock('../data/profileImage.js', () => ({ compressProfileImage: jest.fn() }));

beforeEach(() => {
  mockOptionalRequest.mockReset();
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

test('a wrong current password is shown with error styling and accessibility semantics', async () => {
  mockOptionalRequest.mockRejectedValue({ message: 'Your current password is incorrect.' });
  render(<Settings />);
  fireEvent.change(screen.getAllByLabelText('Current Password')[1], { target: { value: 'incorrect' } });
  fireEvent.change(screen.getByLabelText('New Password'), { target: { value: 'a-long-new-password' } });
  fireEvent.change(screen.getByLabelText('Confirm Password'), { target: { value: 'a-long-new-password' } });
  fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));
  const feedback = await screen.findByRole('alert');
  expect(feedback).toHaveTextContent('Your current password is incorrect.');
  expect(feedback).toHaveClass('is-error');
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
  expect(await screen.findByRole('alert')).toHaveTextContent('Profile service unavailable.');
});

test('Super Admin still sees Data and Backup and System Status when status requests fail', async () => {
  mockSession.user.role = 'SUPER_ADMIN';
  mockProfile.role = 'SUPER_ADMIN';
  mockOptionalRequest.mockRejectedValue(new Error('Status service unavailable.'));
  render(<Settings />);
  expect(screen.getByRole('heading', { name: 'Data & Backup' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'System Status' })).toBeInTheDocument();
  const alerts = await screen.findAllByRole('alert');
  expect(alerts.length).toBeGreaterThanOrEqual(1);
  expect(alerts.some(alert => alert.textContent.includes('Status service unavailable.'))).toBe(true);
  expect(screen.getByRole('heading', { name: 'Profile Settings' })).toBeInTheDocument();
});

test('Super Admin Settings remains visible when system and backup timestamps are missing or malformed', async () => {
  mockSession.user.role = 'SUPER_ADMIN';
  mockProfile.role = 'SUPER_ADMIN';
  mockOptionalRequest.mockImplementation(path => Promise.resolve(
    path === 'settings/system-status'
      ? { lastUpdated: 'not-a-date', version: '1.0', api: 'online', database: 'online', notifications: 'disabled' }
      : { lastBackupAt: '' },
  ));

  render(<Settings />);

  expect(screen.getByRole('heading', { name: 'Profile Settings' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Data & Backup' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'System Status' })).toBeInTheDocument();
  await waitFor(() => expect(screen.getAllByText('Not available', { exact: true })).toHaveLength(2));
});

test('Super Admin Settings formats valid backend ISO timestamps', async () => {
  mockSession.user.role = 'SUPER_ADMIN';
  mockProfile.role = 'SUPER_ADMIN';
  mockOptionalRequest.mockImplementation(path => Promise.resolve(
    path === 'settings/system-status'
      ? { lastUpdated: '2026-11-09T14:29:49.020Z', version: '1.0', api: 'online', database: 'online', notifications: 'disabled' }
      : { lastBackupAt: '2026-11-09T14:29:49.020Z' },
  ));

  render(<Settings />);

  await waitFor(() => expect(screen.getAllByText('11/9/2026, 10:29 PM', { exact: true })).toHaveLength(2));
  expect(screen.getByRole('heading', { name: 'System Status' })).toBeInTheDocument();
});

test('System Status shows backend values and assigns the matching status tone', async () => {
  mockSession.user.role = 'SUPER_ADMIN';
  mockProfile.role = 'SUPER_ADMIN';
  mockOptionalRequest
    .mockResolvedValueOnce({ api: 'online', database: 'degraded', notifications: 'running' })
    .mockResolvedValueOnce({});

  render(<Settings />);

  await waitFor(() => expect(screen.getByTestId('system-status-service')).toHaveTextContent('Service: online'));
  expect(screen.getByTestId('system-status-database')).toHaveTextContent('Database: degraded');
  expect(screen.getByTestId('system-status-notifications')).toHaveTextContent('Notifications: running');
  expect(screen.getByTestId('system-status-service')).toHaveClass('settings-system-status', 'is-healthy');
  expect(screen.getByTestId('system-status-database')).toHaveClass('settings-system-status', 'is-warning');
  expect(screen.getByTestId('system-status-notifications')).toHaveClass('settings-system-status', 'is-healthy');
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
