import '@testing-library/jest-dom';
import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import EvacuationWindow from './Evacuation_Window';
import { apiRequest } from '../api/client.js';

jest.mock('../api/client.js', () => ({ apiRequest: jest.fn() }));

const rawCenter = {
  id: 'center-1', displayId: 'EVC0001', name: 'Balagtas Gym', address: 'Town Plaza',
  barangayId: 'barangay_borol_1st', capacity: 100, occupied: 3, status: 'OPEN',
};
const center = [rawCenter.name, rawCenter.address, 100, 3, 'AVAILABLE', 'available', [], {}, rawCenter.id, rawCenter.displayId, rawCenter];
const summaryPath = 'evacuation-centers/center-1/occupants?summary=1';
const clearPath = 'evacuation-centers/center-1/attendance/clear';
const preview = { centerId: rawCenter.id, centerName: rawCenter.name, householdCount: 2, memberCount: 3, confirmation: 'a'.repeat(64) };
const snapshot = {
  center: rawCenter,
  records: [
    { id: 'stay-a', householdId: 'household-a', household: 'First Household', members: [{ id: 'a', name: 'Ari' }, { id: 'b', name: 'Bea' }] },
    { id: 'stay-b', householdId: 'household-b', household: 'Second Household', members: [{ id: 'c', name: 'Cal' }] },
  ],
  occupancy: { confirmed: 3, available: 97, state: 'matched' },
  reconciliation: { state: 'matched', savedOccupancy: 3, recordedMembers: 3, activeMembers: 3 },
};
const emptySnapshot = {
  center: { ...rawCenter, occupied: 0 }, records: [],
  occupancy: { confirmed: 0, available: 100, state: 'matched' },
  reconciliation: { state: 'matched', savedOccupancy: 0, recordedMembers: 0, activeMembers: 0 },
};
const postedCalls = () => apiRequest.mock.calls.filter(([, options]) => options?.method === 'POST');

beforeEach(() => {
  apiRequest.mockReset();
  apiRequest.mockImplementation(async path => path === clearPath ? preview : snapshot);
});

test('clear action sits beside Active Evacuees and requires permission and active attendance', async () => {
  const { rerender } = render(<EvacuationWindow center={center} onClose={jest.fn()} />);
  await screen.findByText('First Household');
  expect(screen.queryByRole('button', { name: 'Clear Evacuation' })).not.toBeInTheDocument();
  rerender(<EvacuationWindow center={center} onClose={jest.fn()} canManageAttendance />);
  const button = screen.getByRole('button', { name: 'Clear Evacuation' });
  expect(button).toBeEnabled();
  expect(button.closest('.evacuation-window__records-heading')).toContainElement(screen.getByRole('heading', { name: /Active Evacuees/ }));
  expect(button.querySelector('svg')).toBeInTheDocument();
});

test('empty centers and initial loading never offer a clear operation', async () => {
  let resolveSummary;
  apiRequest.mockImplementation(() => new Promise(resolve => { resolveSummary = resolve; }));
  render(<EvacuationWindow center={center} onClose={jest.fn()} canManageAttendance />);
  expect(screen.queryByRole('button', { name: 'Clear Evacuation' })).not.toBeInTheDocument();
  await act(async () => { resolveSummary(emptySnapshot); });
  expect(await screen.findByText('No active household check-ins recorded.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Clear Evacuation' })).not.toBeInTheDocument();
});

test.each(['review_required', 'unknown', 'legacy_or_unlinked'])('reconciliation state %s disables clearing', async state => {
  apiRequest.mockResolvedValue({ ...snapshot, reconciliation: { ...snapshot.reconciliation, state } });
  render(<EvacuationWindow center={center} onClose={jest.fn()} canManageAttendance />);
  await screen.findByText('First Household');
  const button = screen.getByRole('button', { name: 'Clear Evacuation' });
  expect(button).toBeDisabled();
  fireEvent.click(button);
  expect(apiRequest.mock.calls.every(([path]) => path !== clearPath)).toBe(true);
});

test.each([
  { occupancy: { confirmed: null, available: null, state: 'unknown' } },
  { occupancy: { confirmed: 4, available: 96, state: 'matched' } },
  { reconciliation: { ...snapshot.reconciliation, activeMembers: 4 } },
])('unreliable occupancy or attendance disables clearing (%j)', async changes => {
  apiRequest.mockResolvedValue({ ...snapshot, ...changes });
  render(<EvacuationWindow center={center} onClose={jest.fn()} canManageAttendance />);
  await screen.findByText('First Household');
  expect(screen.getByRole('button', { name: 'Clear Evacuation' })).toBeDisabled();
});

test('failed attendance refresh disables a previously available clear action', async () => {
  apiRequest.mockResolvedValueOnce(snapshot).mockRejectedValue(new Error('Attendance unavailable.'));
  render(<EvacuationWindow center={center} onClose={jest.fn()} canManageAttendance />);
  await screen.findByText('First Household');
  expect(screen.getByRole('button', { name: 'Clear Evacuation' })).toBeEnabled();
  fireEvent(window, new Event('focus'));
  await screen.findByText(/Attendance unavailable\./);
  expect(screen.getByRole('button', { name: 'Clear Evacuation' })).toBeDisabled();
});

test('confirmation shows fresh server counts and cancellation never checks anyone out', async () => {
  apiRequest.mockImplementation(async path => path === clearPath ? { ...preview, householdCount: 4, memberCount: 7 } : snapshot);
  render(<EvacuationWindow center={center} onClose={jest.fn()} canManageAttendance />);
  await screen.findByText('First Household');
  fireEvent.click(screen.getByRole('button', { name: 'Clear Evacuation' }));
  const dialog = await screen.findByRole('alertdialog', { name: 'Clear Evacuation Center?' });
  expect(dialog).toHaveTextContent('Balagtas Gym');
  expect(dialog).toHaveTextContent('Affected households: 4');
  expect(dialog).toHaveTextContent('Members to check out: 7');
  expect(dialog).toHaveTextContent('Household information and attendance history will be preserved.');
  expect(within(dialog).getByRole('button', { name: 'Confirm Clear' })).toBeInTheDocument();
  expect(postedCalls()).toHaveLength(0);
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
  expect(postedCalls()).toHaveLength(0);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Clear Evacuation' })).toBeEnabled());
});

test.each(['checked_out', 'already_processed'])('confirmed clear handles %s, prevents double submission, and refreshes occupants and occupancy', async status => {
  let resolvePost;
  let completed = false;
  apiRequest.mockImplementation(async (path, options) => {
    if (path === clearPath) {
      if (options?.method === 'POST') return new Promise(resolve => { resolvePost = resolve; });
      return preview;
    }
    return completed ? emptySnapshot : snapshot;
  });
  const resourceChanged = jest.fn();
  window.addEventListener('ligtas:resource-changed', resourceChanged);
  try {
    render(<EvacuationWindow center={center} onClose={jest.fn()} canManageAttendance />);
    await screen.findByText('First Household');
    const button = screen.getByRole('button', { name: 'Clear Evacuation' });
    fireEvent.click(button);
    fireEvent.click(button);
    const dialog = await screen.findByRole('alertdialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Confirm Clear' }));
    await waitFor(() => expect(postedCalls()).toHaveLength(1));
    fireEvent.click(button);
    expect(button).toBeDisabled();
    expect(postedCalls()[0]).toEqual([clearPath, { method: 'POST', body: { confirmation: preview.confirmation } }]);
    expect(apiRequest.mock.calls.filter(([path, options]) => path === clearPath && options?.method !== 'POST')).toHaveLength(1);
    completed = true;
    await act(async () => { resolvePost({ status, checkedOutCount: 3, householdCount: 2 }); });
    expect(await screen.findByText('Evacuation center cleared. 3 members checked out.')).toHaveAttribute('role', 'status');
    await screen.findByText('No active household check-ins recorded.');
    expect(document.querySelector('.evacuation-window__metrics')).toHaveTextContent('0Occupied');
    expect(document.querySelector('.evacuation-window__metrics')).toHaveTextContent('100Available');
    expect(resourceChanged).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Clear Evacuation' })).not.toBeInTheDocument();
    expect(apiRequest.mock.calls.filter(([path]) => path === summaryPath)).toHaveLength(2);
  } finally {
    window.removeEventListener('ligtas:resource-changed', resourceChanged);
  }
});

test.each([403, 409, 503])('server error %s is shown without falsely reporting success or silently retrying checkout', async status => {
  apiRequest.mockImplementation(async (path, options) => {
    if (path !== clearPath) return snapshot;
    if (options?.method !== 'POST') return preview;
    throw Object.assign(new Error('Checkout could not be completed. Review attendance.'), { status });
  });
  render(<EvacuationWindow center={center} onClose={jest.fn()} canManageAttendance />);
  await screen.findByText('First Household');
  fireEvent.click(screen.getByRole('button', { name: 'Clear Evacuation' }));
  const dialog = await screen.findByRole('alertdialog');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Confirm Clear' }));
  expect(await screen.findByText('Checkout could not be completed. Review attendance.')).toHaveAttribute('role', 'alert');
  await screen.findByText('First Household');
  expect(screen.queryByText(/Evacuation center cleared/)).not.toBeInTheDocument();
  expect(postedCalls()).toHaveLength(1);
  if (status === 409) expect(apiRequest.mock.calls.filter(([path]) => path === summaryPath)).toHaveLength(2);
});

test('invalid or empty server preview cannot open confirmation or submit a clear', async () => {
  apiRequest.mockImplementation(async path => path === clearPath ? { ...preview, memberCount: 0 } : snapshot);
  render(<EvacuationWindow center={center} onClose={jest.fn()} canManageAttendance />);
  await screen.findByText('First Household');
  fireEvent.click(screen.getByRole('button', { name: 'Clear Evacuation' }));
  expect(await screen.findByText('Active attendance could not be confirmed. Refresh the center before trying again.')).toHaveAttribute('role', 'alert');
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(postedCalls()).toHaveLength(0);
});
