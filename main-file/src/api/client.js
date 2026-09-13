/**
 * Canonical HTTP client for LigTAS API connections.
 *
 * Set REACT_APP_API_URL to a backend base URL. When it is unset, callers can
 * retain placeholder data until the corresponding endpoint is available.
 */
const configuredBaseUrl = (process.env.REACT_APP_API_URL || '').replace(/\/$/, '');
const tokenStorageKey = 'ligtas.accessToken';

export const isDatabaseConfigured = Boolean(configuredBaseUrl);

export class DatabaseConnectionError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'DatabaseConnectionError';
    this.status = status;
  }
}

export const setAccessToken = (token) => {
  if (!token) window.sessionStorage.removeItem(tokenStorageKey);
  else window.sessionStorage.setItem(tokenStorageKey, token);
};

export const getAccessToken = () => window.sessionStorage.getItem(tokenStorageKey);

const toQueryString = (query) => {
  const values = Object.entries(query || {}).filter(([, value]) => value !== undefined && value !== null && value !== '');
  return values.length ? `?${new URLSearchParams(values).toString()}` : '';
};

export async function apiRequest(path, { method = 'GET', body, query, signal } = {}) {
  if (!isDatabaseConfigured) throw new DatabaseConnectionError('No API URL has been configured.');

  const token = getAccessToken();
  const response = await fetch(`${configuredBaseUrl}/${path.replace(/^\//, '')}${toQueryString(query)}`, {
    method,
    signal,
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  const text = await response.text();
  let payload = null;
  if (text) {
    try { payload = JSON.parse(text); } catch { payload = text; }
  }
    if (!response.ok) {
    if (response.status === 401) {
      setAccessToken(null);
      window.location.href = '/Login';
    }
    const message = payload?.message || payload?.error || `Request failed with status ${response.status}.`;
    throw new DatabaseConnectionError(message, response.status);
  }
  return payload?.data ?? payload;
}

export const optionalDatabaseRequest = (path, options = {}) => (
  isDatabaseConfigured ? apiRequest(path, options) : Promise.resolve(options.body ?? null)
);

export const databasePaths = {
  auth: { login: 'auth/login', accessRequests: 'access-requests' },
  dashboard: 'dashboard', reports: 'reports', analytics: 'analytics/reports', alerts: 'alerts',
  map: 'map/monitoring', centers: 'evacuation-centers', users: 'users', auditLogs: 'audit-logs',
  notifications: 'notifications', profile: 'profile', settings: 'settings', emergencyMode: 'emergency-mode',
};
