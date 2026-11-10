import { act, renderHook } from '@testing-library/react';
import { useEmergencyMode } from './useEmergencyMode.js';

var mockResource;
var mockRole;
jest.mock('../data/useDatabaseResource.js', () => ({ useDatabaseResource: () => mockResource }));
jest.mock('./client.js', () => ({ getSessionUser: () => ({ role: mockRole }) }));

const makeResource = (overrides = {}) => ({
  data: { active: false, revision: 0 },
  setData: jest.fn(),
  request: jest.fn(),
  loading: false,
  error: null,
  refresh: jest.fn(),
  ...overrides,
});

beforeEach(() => {
  mockResource = makeResource();
  mockRole = 'LGU_ADMIN';
});

test('saves with the confirmed revision and updates only from the server response', async () => {
  mockResource.data = { active: false, revision: 6 };
  mockResource.request.mockResolvedValue({ active: true, revision: 7, changedBy: 'admin' });
  const dispatch = jest.spyOn(window, 'dispatchEvent');
  const { result } = renderHook(() => useEmergencyMode());

  await act(async () => { await result.current.toggleEmergency(current => !current); });

  expect(mockResource.request).toHaveBeenCalledWith('', {
    method: 'PATCH', body: { active: true, expectedRevision: 6 },
  });
  const update = mockResource.setData.mock.calls[0][0];
  expect(update({ active: false, revision: 6 })).toMatchObject({ active: true, revision: 7, changedBy: 'admin' });
  expect(dispatch.mock.calls.map(([event]) => event.detail)).toEqual([
    'Saving emergency mode…', 'Emergency mode activated.',
  ]);
  dispatch.mockRestore();
});

test('a rejected save never reports success or changes the confirmed mode', async () => {
  const failure = Object.assign(new Error('Permission denied.'), { status: 403 });
  mockResource.request.mockRejectedValue(failure);
  const dispatch = jest.spyOn(window, 'dispatchEvent');
  const { result } = renderHook(() => useEmergencyMode());

  await act(async () => { await result.current.toggleEmergency(true); });

  expect(mockResource.setData).not.toHaveBeenCalled();
  expect(dispatch.mock.calls.map(([event]) => event.detail)).toEqual(['Saving emergency mode…', 'Permission denied.']);
  dispatch.mockRestore();
});

test('a stale revision refreshes the server state and does not claim the update succeeded', async () => {
  const conflict = Object.assign(new Error('Emergency mode changed elsewhere.'), { status: 409 });
  mockResource.request.mockRejectedValue(conflict);
  mockResource.refresh.mockResolvedValue({ active: true, revision: 1 });
  const dispatch = jest.spyOn(window, 'dispatchEvent');
  const { result } = renderHook(() => useEmergencyMode());

  await act(async () => { await result.current.toggleEmergency(true); });

  expect(mockResource.refresh).toHaveBeenCalledTimes(1);
  expect(mockResource.setData).not.toHaveBeenCalled();
  expect(dispatch.mock.calls.map(([event]) => event.detail)).toEqual([
    'Saving emergency mode…', 'Emergency mode changed elsewhere. The confirmed status has been refreshed; try again if needed.',
  ]);
  dispatch.mockRestore();
});

test('does not allow a change until the backend has confirmed a mode value', async () => {
  mockResource.data = { active: null, revision: 0 };
  const { result } = renderHook(() => useEmergencyMode());

  await act(async () => { await result.current.toggleEmergency(true); });

  expect(mockResource.request).not.toHaveBeenCalled();
  expect(result.current.isModeConfirmed).toBe(false);
});

test('barangay officials cannot send a mode update', async () => {
  mockRole = 'BARANGAY_OFFICIAL';
  const { result } = renderHook(() => useEmergencyMode());
  await act(async () => { await result.current.toggleEmergency(true); });
  expect(result.current.canChangeMode).toBe(false);
  expect(mockResource.request).not.toHaveBeenCalled();
});
