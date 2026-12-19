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
  if (path.includes('reportType=') && (!data.filters || !Array.isArray(overview.trend) || !overview.incidents)) {
    throw new Error('Update and restart the backend to load filtered report and incident analytics.');
  }
  return data;
}

// Display only the recorded review statuses; excluded categories are not reassigned.
export function reportStatusDistribution(source = []) {
  const keys = new Set(['pending', 'verified', 'rejected', 'resolved']);
  const entries = source.filter(item => keys.has(item.key) && Number.isFinite(item.count) && item.count >= 0);
  const total = entries.reduce((sum, item) => sum + item.count, 0);
  let offset = 0;
  const legend = entries.map(item => ({ ...item, percentage: (total ? item.count / total * 100 : 0).toFixed(1) + '%' }));
  const stops = entries.map(item => { const start = offset; offset += total ? item.count / total * 100 : 0; return item.color + ' ' + start + '% ' + offset + '%'; });
  return { total, legend, description: entries.map(item => item.count + ' ' + item.label).join(', '), gradient: total ? 'conic-gradient(' + stops.join(', ') + ')' : 'var(--app-chart-empty, #e8edf4)' };
}
