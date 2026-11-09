import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Settings from './Settings.jsx';

const mockSession = { user: { id: 'lgu-1', role: 'LGU_ADMIN', name: 'LGU Admin', email: 'admin@example.com' } };
const mockOptionalRequest = jest.fn();
const mockProfileRequest = jest.fn();
const mockProfile = { name: 'LGU Admin', role: 'LGU_ADMIN', email: 'admin@example.com', phone: '555-0100', barangayId: '', photoURL: '' };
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
  useDatabaseResource: () => ({ data: mockProfile, loading: false, error: null, request: (...args) => mockProfileRequest(...args) }),
}));
jest.mock('../api/useEmergencyMode.js', () => ({ useEmergencyMode: () => ({ isEmergencyActive: false, toggleEmergency: jest.fn() }) }));
jest.mock('../contexts/PreferencesContext.jsx', () => ({ usePreferences: () => ({ preferences: mockPreferences, updatePreferences: jest.fn() }) }));
jest.mock('./Profile_Overlay.jsx', () => () => <div />);
jest.mock('./Notification.jsx', () => () => <div />);
jest.mock('../Components/GlobalSearch.jsx', () => () => <div />);
jest.mock('../data/profileImage.js', () => ({ compressProfileImage: jest.fn() }));

beforeEach(() => {
  mockOptionalRequest.mockReset();
  mockProfileRequest.mockReset();
});

test('profile email is read-only and profile save does not bypass email verification', async () => {
  mockProfileRequest.mockResolvedValue({ ...mockProfile, phone: '555-0100' });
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
