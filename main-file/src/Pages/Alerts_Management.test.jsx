import React from 'react';
import { render, screen } from '@testing-library/react';
import AlertsManagement from './Alerts_Management';
import { useDatabaseResource } from '../data/useDatabaseResource';
jest.mock('react-router-dom', () => ({ useNavigate: () => jest.fn(), useSearchParams: () => [new URLSearchParams()], NavLink: ({ children }) => <span>{children}</span> }));
jest.mock('../Components/LiveMap', () => () => null);
jest.mock('./Profile_Overlay', () => () => null);
jest.mock('./Notification', () => ({ children }) => children);
jest.mock('../api/useEmergencyMode', () => ({ useEmergencyMode: () => ({ isEmergencyActive: false, toggleEmergency: jest.fn() }) }));
jest.mock('../data/useDatabaseResource', () => ({ useDatabaseResource: jest.fn() }));
const save = jest.fn();
const resource = data => ({ data, loading: false, error: null, request: save, refresh: jest.fn() });
beforeEach(() => { save.mockReset(); });

test('resident alert publication stays with the LGU and uses the live feed data', () => {
  useDatabaseResource.mockImplementation(path => resource(path === 'alerts/automation'
    ? { enabled: true, started: true, reportsReady: true, pushDeliveryEnabled: true }
    : [{ id: 'a', title: 'Verified flood warning', category: 'Flood Warning', priority: 'High', message: 'Avoid the affected street.', automatic: true, status: 'active', affectedAreas: ['Dalig'], publishedAt: '2026-10-27T00:00:00Z' }]));
  render(<AlertsManagement />);
  expect(screen.getByText('LGU-controlled alerts')).toBeInTheDocument();
  expect(screen.getByText(/LGU Admin reviews the report and manually creates and publishes an alert here/)).toBeInTheDocument();
  expect(screen.getByText('Avoid the affected street.')).toBeInTheDocument();
  expect(screen.getByText(/Automatic · active/)).toBeInTheDocument();
  expect(screen.getByText(/Push delivery is enabled for registered resident devices/)).toBeInTheDocument();
  expect(save).not.toHaveBeenCalled();
});

test('feed-only Expo Go setup never claims push delivery is enabled', () => {
  useDatabaseResource.mockImplementation(path => resource(path === 'alerts/automation' ? { enabled: false, pushDeliveryEnabled: false } : []));
  render(<AlertsManagement />);
  expect(screen.getByText('LGU-controlled alerts')).toBeInTheDocument();
  expect(screen.getByText(/Push delivery is disabled on the backend/)).toBeInTheDocument();
  expect(screen.getByText(/Android Expo Go supports the feed/)).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /Create Resident Alert/ })).toBeInTheDocument();
});
