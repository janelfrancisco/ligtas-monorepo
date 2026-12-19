import { apiRequest } from '../api/client';
import { loadReportAnalytics } from './reportAnalytics';
import { populated } from './reportAnalytics.fixture.json';
jest.mock('../api/client', () => ({ apiRequest: jest.fn() }));

test('the legacy endpoint fails clearly rather than using the original sample data', async () => {
  apiRequest.mockResolvedValue({total:9,byStatus:{Pending:9}});
  await expect(loadReportAnalytics('analytics/reports')).rejects.toThrow('Update and restart the backend');
});
test('the loader forwards cancellation and returns the backend presentation unchanged', async () => {
  apiRequest.mockResolvedValue(populated);
  const options={signal:new AbortController().signal};
  await expect(loadReportAnalytics('analytics/reports',options)).resolves.toBe(populated);
  expect(apiRequest).toHaveBeenLastCalledWith('analytics/reports',options);
});

test('the new overview contract rejects an old backend rather than inventing evacuation data',async()=>{const legacy={...populated};delete legacy.overview;apiRequest.mockResolvedValue(legacy);await expect(loadReportAnalytics('analytics/reports')).rejects.toThrow('Update and restart the backend');});
