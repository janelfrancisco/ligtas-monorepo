import { act, renderHook } from '@testing-library/react';
import { apiRequest } from '../api/client';
import { useDatabaseResource } from './useDatabaseResource';
jest.mock('../api/client', () => ({ isDatabaseConfigured: true, apiRequest: jest.fn() }));
const placeholder = [];
beforeEach(() => { jest.useFakeTimers(); apiRequest.mockReset(); apiRequest.mockResolvedValue([]); });
afterEach(() => { jest.useRealTimers(); });
const settle = () => act(async () => { await Promise.resolve(); });
test('mobile updates arrive on the next refresh without replacing the page with a loader', async () => {
  apiRequest.mockResolvedValueOnce([{ id: 'r', status: 'Pending' }]);
  const { result, unmount } = renderHook(() => useDatabaseResource('reports', placeholder));
  await settle();
  expect(result.current.data[0].status).toBe('Pending');
  apiRequest.mockResolvedValueOnce([{ id: 'r', status: 'Verified' }]);
  await act(async () => { jest.advanceTimersByTime(15000); });
  expect(result.current.data[0].status).toBe('Verified');
  expect(result.current.loading).toBe(false);
  unmount();
  jest.advanceTimersByTime(30000);
  expect(apiRequest).toHaveBeenCalledTimes(2);
});
test('hidden pages pause polling and regain fresh data when visible', async () => {
  const { unmount } = renderHook(() => useDatabaseResource('alerts', placeholder));
  await settle();
  const visibility = jest.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
  await act(async () => { jest.advanceTimersByTime(30000); });
  expect(apiRequest).toHaveBeenCalledTimes(1);
  visibility.mockReturnValue('visible');
  await act(async () => { document.dispatchEvent(new Event('visibilitychange')); });
  expect(apiRequest).toHaveBeenCalledTimes(2);
  visibility.mockRestore(); unmount();
});
test('background failure keeps saved rows and does not abort a request already in flight', async () => {
  apiRequest.mockResolvedValueOnce([{ id: 'saved' }]);
  const { result } = renderHook(() => useDatabaseResource('reports', placeholder));
  await settle();
  let rejectRequest;
  apiRequest.mockImplementationOnce(() => new Promise((resolve, reject) => { rejectRequest = reject; }));
  await act(async () => { jest.advanceTimersByTime(15000); });
  await act(async () => { window.dispatchEvent(new Event('focus')); jest.advanceTimersByTime(15000); });
  expect(apiRequest).toHaveBeenCalledTimes(2);
  await act(async () => { rejectRequest(new Error('offline')); });
  expect(result.current.data).toEqual([{ id: 'saved' }]);
  expect(result.current.error.message).toBe('offline');
});
test('a saved action refreshes other active resources', async () => {
  const { result } = renderHook(() => useDatabaseResource('reports', placeholder));
  await settle();
  await act(async () => { await result.current.request('/r', { method: 'PATCH', body: { status: 'Verified' } }); });
  expect(apiRequest).toHaveBeenCalledTimes(3);
  expect(apiRequest.mock.calls[2][0]).toBe('reports');
});

test('weather retries on reconnection and retains its last successful readings during an outage', async () => {
  const saved = { observedAt: '2026-11-21T12:00:00Z', temperatureC: 28, humidity: null, windKmh: 0, rain24hMm: 0, visibilityKm: null };
  apiRequest.mockResolvedValueOnce(saved);
  const fallback = {};
  const { result, unmount } = renderHook(() => useDatabaseResource('dashboard/weather', fallback));
  await settle();
  apiRequest.mockRejectedValueOnce(new Error('Weather update unavailable'));
  await act(async () => { jest.advanceTimersByTime(15000); });
  expect(result.current.data).toEqual(saved);
  expect(result.current.error.message).toBe('Weather update unavailable');
  const fresh = { ...saved, temperatureC: 29, humidity: 80 };
  apiRequest.mockResolvedValueOnce(fresh);
  await act(async () => { window.dispatchEvent(new Event('online')); });
  expect(result.current.data).toEqual(fresh);
  expect(result.current.error).toBeNull();
  expect(apiRequest).toHaveBeenCalledTimes(3);
  unmount();
  await act(async () => { window.dispatchEvent(new Event('online')); jest.advanceTimersByTime(15000); });
  expect(apiRequest).toHaveBeenCalledTimes(3);
});

test('retrieval time advances only for successful reads, preserving the last success on failure', async () => {
 jest.setSystemTime(new Date('2026-11-10T00:00:00Z'));
 const {result}=renderHook(()=>useDatabaseResource('reports',placeholder));await settle();
 const first=result.current.lastSuccessfulAt;expect(first).toBe(Date.now());expect(result.current.autoRefreshEnabled).toBe(true);
 apiRequest.mockRejectedValueOnce(new Error('Connection failed'));await act(async()=>{jest.advanceTimersByTime(15000)});
 expect(result.current.lastSuccessfulAt).toBe(first);expect(result.current.data).toEqual([]);
 apiRequest.mockResolvedValueOnce([{id:'new'}]);await act(async()=>{jest.advanceTimersByTime(15000)});
 expect(result.current.lastSuccessfulAt).toBe(first+30000);expect(result.current.error).toBeNull();
 apiRequest.mockResolvedValueOnce(null);await act(async()=>{jest.advanceTimersByTime(15000)});expect(result.current.lastSuccessfulAt).toBe(first+30000);
});
