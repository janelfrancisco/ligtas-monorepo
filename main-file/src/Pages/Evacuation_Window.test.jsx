import '@testing-library/jest-dom';
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import EvacuationWindow from './Evacuation_Window';
import { apiRequest } from '../api/client.js';

jest.mock('../api/client.js', () => ({ apiRequest: jest.fn() }));

const rawCenter = {
  id: 'center-1', displayId: 'EVC0001', name: 'Balagtas Gym', address: 'Town Plaza',
  barangayId: 'barangay_borol_1st', latitude: 14.8187, longitude: 120.9054,
  capacity: 19999, occupied: 0, status: 'OPEN', facilities: ['Restrooms'], updatedAt: '2026-11-09T00:00:00.000Z',
};
const center = [rawCenter.name, rawCenter.address, rawCenter.capacity, rawCenter.occupied, 'AVAILABLE', 'available', rawCenter.facilities, { person: 'Manager', phone: '09170000000' }, rawCenter.id, rawCenter.displayId, rawCenter];

beforeEach(() => { apiRequest.mockResolvedValue([]); });

test('only the authorized caller sees Edit Center and the form is prefilled from saved center data', async () => {
  const { rerender } = render(<EvacuationWindow center={center} onClose={jest.fn()} canEdit={false} />);
  await screen.findByText('No active household check-ins recorded.');
  expect(screen.queryByRole('button', { name: 'Edit Center' })).not.toBeInTheDocument();
  rerender(<EvacuationWindow center={center} onClose={jest.fn()} canEdit />);
  fireEvent.click(screen.getByRole('button', { name: 'Edit Center' }));
  expect(screen.getByLabelText('Center name')).toHaveValue('Balagtas Gym');
  expect(screen.getByLabelText('Complete address')).toHaveValue('Town Plaza');
  expect(screen.getByLabelText('Center barangay')).toHaveValue('barangay_borol_1st');
  expect(screen.getByLabelText('Total capacity')).toHaveValue(19999);
});

test('saving a center sends configured capacity and expected update version without occupancy edits', async () => {
  const onSaveCenter = jest.fn().mockResolvedValue({ ...rawCenter, capacity: 20000, maxCapacity: 20000 });
  render(<EvacuationWindow center={center} onClose={jest.fn()} canEdit onSaveCenter={onSaveCenter} />);
  await screen.findByText('No active household check-ins recorded.');
  fireEvent.click(screen.getByRole('button', { name: 'Edit Center' }));
  fireEvent.change(screen.getByLabelText('Total capacity'), { target: { value: '20000' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
  await waitFor(() => expect(onSaveCenter).toHaveBeenCalled());
  const [id, payload] = onSaveCenter.mock.calls[0];
  expect(id).toBe('center-1');
  expect(payload.capacity).toBe(20000);
  expect(payload.expectedUpdatedAt).toBe(rawCenter.updatedAt);
  expect(payload).not.toHaveProperty('occupied');
});
