import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiRequest, isDatabaseConfigured } from '../api/client.js';

const liveResources = new Set(['reports', 'alerts', 'dashboard', 'map', 'analytics', 'evacuation-centers', 'notifications', 'users', 'audit-logs']);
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
    if (!isDatabaseConfigured || !liveResources.has(path.split('/')[0])) return undefined;
    const update = () => refresh({ background: true });
    const timer = window.setInterval(update, 15000);
    window.addEventListener('focus', update);
    document.addEventListener('visibilitychange', update);
    window.addEventListener(resourceChangedEvent, update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', update);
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

  return { data, setData, loading, error, lastSuccessfulAt, autoRefreshEnabled: isDatabaseConfigured && liveResources.has(path.split('/')[0]), usingPlaceholders: !isDatabaseConfigured, refresh, request };
}
