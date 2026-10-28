import React from 'react';
import { render, screen } from '@testing-library/react';
import AlertsManagement from './Alerts_Management';
import { useDatabaseResource } from '../data/useDatabaseResource';
jest.mock('react-router-dom', () => ({ useNavigate: () => jest.fn(), NavLink: ({ children }) => <span>{children}</span> }));
jest.mock('../Components/LiveMap', () => () => null);
jest.mock('./Profile_Overlay', () => () => null);
jest.mock('./Notification', () => ({ children }) => children);
jest.mock('../api/useEmergencyMode', () => ({ useEmergencyMode: () => ({ isEmergencyActive: false, toggleEmergency: jest.fn() }) }));
jest.mock('../data/useDatabaseResource', () => ({ useDatabaseResource: jest.fn() }));
const save = jest.fn();
const resource = data => ({ data, loading: false, error: null, request: save, refresh: jest.fn() });
beforeEach(() => { save.mockReset(); });

test('automatic alerts show their source, state and actual timestamp without admin composition', () => {
  useDatabaseResource.mockImplementation(path => resource(path === 'alerts/automation'
    ? { enabled: true, started: true, reportsReady: true, pushDeliveryEnabled: true }
    : [{ id: 'a', title: 'Verified flood warning', category: 'Flood Warning', priority: 'High', message: 'Avoid the affected street.', automatic: true, status: 'active', affectedAreas: ['Dalig'], publishedAt: '2026-10-27T00:00:00Z' }]));
  render(<AlertsManagement />);
  expect(screen.getByText('Automatic monitoring is running')).toBeInTheDocument();
  expect(screen.getByText('Avoid the affected street.')).toBeInTheDocument();
  expect(screen.getByText(/Automatic · active/)).toBeInTheDocument();
  expect(screen.getByText(/Phone push delivery is enabled/)).toBeInTheDocument();
  expect(save).not.toHaveBeenCalled();
});

test('disabled workers and a feed-only Expo Go setup never claim delivery is enabled', () => {
  useDatabaseResource.mockImplementation(path => resource(path === 'alerts/automation' ? { enabled: false, pushDeliveryEnabled: false } : []));
  render(<AlertsManagement />);
  expect(screen.getByText('Automatic monitoring is disabled')).toBeInTheDocument();
  expect(screen.getByText(/Phone push delivery is disabled/)).toBeInTheDocument();
  expect(screen.getByText(/Android Expo Go supports the feed/)).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /Additional Manual Alert/ })).toBeInTheDocument();
});
