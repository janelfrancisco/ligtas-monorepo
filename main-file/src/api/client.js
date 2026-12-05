/**
 * Canonical HTTP client for LigTAS API connections.
 *
 * Set REACT_APP_API_URL to a backend base URL. When it is unset, callers can
 * retain placeholder data until the corresponding endpoint is available.
 */
const configuredBaseUrl = (process.env.REACT_APP_API_URL || '').replace(/\/$/, '');
const tokenStorageKey = 'ligtas.accessToken';
const sessionUserStorageKey = 'ligtas.sessionUser';

export const isDatabaseConfigured = Boolean(configuredBaseUrl);

export class DatabaseConnectionError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'DatabaseConnectionError';
    this.status = status;
  }
}

export const setAccessToken = (token) => {
  if (!token) {
    window.sessionStorage.removeItem(tokenStorageKey);
    window.sessionStorage.removeItem(sessionUserStorageKey);
  }
  else window.sessionStorage.setItem(tokenStorageKey, token);
};

export const getAccessToken = () => window.sessionStorage.getItem(tokenStorageKey);
export const normalizeSessionRole = (role) => {
  const key = String(role ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (['super_admin', 'superadmin'].includes(key)) return 'SUPER_ADMIN';
  if (['lgu_admin', 'lguadmin'].includes(key)) return 'LGU_ADMIN';
  if (['barangay_official', 'barangayofficial'].includes(key)) return 'BARANGAY_OFFICIAL';
  if (key === 'resident') return 'RESIDENT';
  return 'RESIDENT';
};
const normalizeSessionUser = (user) => user && ({ ...user, role: normalizeSessionRole(user.role) });
export const setSessionUser = (user) => {
  if (!user) window.sessionStorage.removeItem(sessionUserStorageKey);
  else window.sessionStorage.setItem(sessionUserStorageKey, JSON.stringify(normalizeSessionUser(user)));
};
export const getSessionUser = () => {
  try { return normalizeSessionUser(JSON.parse(window.sessionStorage.getItem(sessionUserStorageKey) || 'null')); }
  catch { return null; }
};

const toQueryString = (query) => {
  const values = Object.entries(query || {}).filter(([, value]) => value !== undefined && value !== null && value !== '');
  return values.length ? `?${new URLSearchParams(values).toString()}` : '';
};

export async function apiRequest(path, { method = 'GET', body, query, signal, timeoutMs = 20000 } = {}) {
  if (!isDatabaseConfigured) throw new DatabaseConnectionError('No API URL has been configured.');
  const reportPath = path.replace(/^\/+|\/+$/g, '');
  if ((reportPath === 'reports' || reportPath.startsWith('reports/')) && method.toUpperCase() !== 'GET') {
    const lifecycle = /^reports\/[^/]+$/.test(reportPath) && method.toUpperCase() === 'PATCH'
      && ['Rejected', 'Resolved'].includes(body?.status) && Object.keys(body).length === 1;
    const incident = /^reports\/[^/]+\/incident$/.test(reportPath) && method.toUpperCase() === 'POST'
      && (['resolve', 'ungroup'].includes(body?.operation) || (body?.operation === 'group' && body.requireVerified === true))
      && Object.keys(body).every(key => ['operation', 'reportIds', 'requireVerified'].includes(key));
    if (!lifecycle && !incident) throw new DatabaseConnectionError('This report action is unavailable on the website.', 403);
  }

  const controller = new AbortController();
  let timedOut = false;
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);
  try {
  const token = getAccessToken();
  const response = await fetch(`${configuredBaseUrl}/${path.replace(/^\//, '')}${toQueryString(query)}`, {
    method,
    signal: controller.signal,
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
    if (response.status === 401 && path !== 'auth/login') {
      setAccessToken(null);
      window.location.href = '/Login';
    }
    const message = payload?.message || payload?.error || `Request failed with status ${response.status}.`;
    throw new DatabaseConnectionError(message, response.status);
  }
  if (text && typeof payload === 'string') throw new DatabaseConnectionError('The server returned an unexpected response. Check the API address.', response.status);
  if (payload?.data !== undefined) {
    // Keep response metadata such as optional email-delivery status available
    // to callers while preserving the usual resource-shaped return value.
    if (payload.notification !== undefined && payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data)) {
      return { ...payload.data, notification: payload.notification };
    }
    return payload.data;
  }
  return payload;
  } catch (error) {
    if (timedOut) throw new DatabaseConnectionError('The request timed out. Check your connection. For saved changes, refresh before retrying.');
    if (error.name === 'AbortError' || error instanceof DatabaseConnectionError) throw error;
    throw new DatabaseConnectionError('Unable to reach the server. Check your connection and try again.');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

export const optionalDatabaseRequest = (path, options = {}) => (
  apiRequest(path, options)
);

export const databasePaths = {
  auth: { login: 'auth/login', passwordReset: 'auth/forgot-password', accessRequests: 'access-requests', accessRequestOptions: 'access-requests/options' },
  dashboard: 'dashboard', reports: 'reports', analytics: 'analytics/reports', alerts: 'alerts',
  map: 'map/monitoring', centers: 'evacuation-centers', users: 'users', auditLogs: 'audit-logs',
  notifications: 'notifications', profile: 'profile', settings: 'settings', emergencyMode: 'emergency-mode',
};
