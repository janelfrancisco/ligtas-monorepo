import { apiRequest } from '../api/client';

// The backend returns values for the existing dashboard. No sample fallback.
export async function loadReportAnalytics(path, options) {
  const data = await apiRequest(path, options);
  const view = data?.presentation;
  if (data?.analyticsVersion !== 1 || view?.version !== 1 || !Array.isArray(view.metrics) ||
      !Array.isArray(view.barangays) || !Array.isArray(view.roads) || !Array.isArray(view.verification) ||
      !Array.isArray(view.resolution) || !Array.isArray(view.statusLegend) || !Array.isArray(view.csvRows) ||
      !view.charts?.peak || !view.charts?.trend) {
    throw new Error('Update and restart the backend to load report analytics, then refresh this page.');
  }
  const overview = data?.overview;
  if (overview?.version !== 1 || !Array.isArray(overview.metrics) || overview.metrics.length !== 4 || !overview.evacuation || !overview.charts?.trend) {
    throw new Error('Update and restart the backend to load flood and evacuation analytics, then refresh this page.');
  }
  return data;
}
