import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiRequest, isDatabaseConfigured } from '../api/client.js';

const liveResources = new Set(['reports', 'alerts', 'dashboard', 'map', 'analytics', 'evacuation-centers', 'notifications', 'users', 'audit-logs']);
const focusRefreshResources = new Set(['emergency-mode']);
const resourceChangedEvent = 'ligtas:resource-changed';
const clonePlaceholder = (value) => JSON.parse(JSON.stringify(value));

/**
 * Reads a REST resource when REACT_APP_API_URL is configured.  Placeholder
 * data is always rendered first and remains the safe fallback if no backend
 * exists yet. `request` is used by forms/windows for POST/PATCH/DELETE.
 */
export function useDatabaseResource(path, placeholder, load = apiRequest) {
  const initialValue = useMemo(() => clonePlaceholder(placeholder), [placeholder]);
  const [data, setData] = useState(initialValue);
  const [loading, setLoading] = useState(isDatabaseConfigured);
  const [error, setError] = useState(null);
  const [lastSuccessfulAt, setLastSuccessfulAt] = useState(null);
  const controllerRef = useRef(null);

  const refresh = useCallback(async ({ background = false } = {}) => {
    if (background && (document.visibilityState === 'hidden' || controllerRef.current)) return;
    if (!isDatabaseConfigured) {
      setLoading(false);
      setError(new Error('Backend is not configured. Set REACT_APP_API_URL and restart the website.'));
      return initialValue;
    }
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    if (!background) setLoading(true);
    try {
      const nextData = await load(path, { signal: controller.signal });
      if (!controller.signal.aborted && nextData !== null && nextData !== undefined) {
        setData(nextData);
        setLastSuccessfulAt(Date.now());
      }
      if (!controller.signal.aborted) setError(null);
      return nextData;
    } catch (requestError) {
      if (!controller.signal.aborted && requestError.name !== 'AbortError') setError(requestError);
      return initialValue;
    } finally {
      if (!controller.signal.aborted) setLoading(false);
      if (controllerRef.current === controller) controllerRef.current = null;
    }
  }, [initialValue, path, load]);

  useEffect(() => {
    refresh();
    return () => controllerRef.current?.abort();
  }, [refresh]);

  useEffect(() => {
    const resourceName = path.split('/')[0];
    if (!isDatabaseConfigured || (!liveResources.has(resourceName) && !focusRefreshResources.has(resourceName))) return undefined;
    const update = () => refresh({ background: true });
    const refreshOnReconnect = focusRefreshResources.has(resourceName) || ['dashboard/weather', 'map/monitoring'].includes(path);
    const timer = window.setInterval(update, liveResources.has(resourceName) ? 15000 : 60000);
    window.addEventListener('focus', update);
    if (refreshOnReconnect) window.addEventListener('online', update);
    document.addEventListener('visibilitychange', update);
    window.addEventListener(resourceChangedEvent, update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', update);
      window.removeEventListener('online', update);
      document.removeEventListener('visibilitychange', update);
      window.removeEventListener(resourceChangedEvent, update);
    };
  }, [path, refresh]);

  const request = useCallback(async (suffix = '', options = {}) => {
    if (!isDatabaseConfigured) throw new Error('Backend is not configured. Changes cannot be saved.');
    try {
      const result = await apiRequest(`${path}${suffix}`, options);
      setError(null);
      window.dispatchEvent(new Event(resourceChangedEvent));
      return result;
    } catch (requestError) {
      setError(requestError);
      throw requestError;
    }
  }, [path]);

  const resourceName = path.split('/')[0];
  return { data, setData, loading, error, lastSuccessfulAt, autoRefreshEnabled: isDatabaseConfigured && (liveResources.has(resourceName) || focusRefreshResources.has(resourceName)), usingPlaceholders: !isDatabaseConfigured, refresh, request };
}
