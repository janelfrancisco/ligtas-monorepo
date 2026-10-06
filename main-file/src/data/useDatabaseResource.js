import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiRequest, isDatabaseConfigured } from '../api/client.js';

const clonePlaceholder = (value) => JSON.parse(JSON.stringify(value));

/**
 * Reads a REST resource when REACT_APP_API_URL is configured.  Placeholder
 * data is always rendered first and remains the safe fallback if no backend
 * exists yet. `request` is used by forms/windows for POST/PATCH/DELETE.
 */
export function useDatabaseResource(path, placeholder) {
  const initialValue = useMemo(() => clonePlaceholder(placeholder), [placeholder]);
  const [data, setData] = useState(initialValue);
  const [loading, setLoading] = useState(isDatabaseConfigured);
  const [error, setError] = useState(null);
  const controllerRef = useRef(null);

  const refresh = useCallback(async () => {
    if (!isDatabaseConfigured) {
      setLoading(false);
      setError(new Error('Backend is not configured. Set REACT_APP_API_URL and restart the website.'));
      return initialValue;
    }
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setLoading(true);
    try {
      const nextData = await apiRequest(path, { signal: controller.signal });
      if (!controller.signal.aborted && nextData !== null && nextData !== undefined) setData(nextData);
      if (!controller.signal.aborted) setError(null);
      return nextData;
    } catch (requestError) {
      if (!controller.signal.aborted && requestError.name !== 'AbortError') setError(requestError);
      return initialValue;
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [initialValue, path]);

  useEffect(() => {
    refresh();
    return () => controllerRef.current?.abort();
  }, [refresh]);

  const request = useCallback(async (suffix = '', options = {}) => {
    if (!isDatabaseConfigured) throw new Error('Backend is not configured. Changes cannot be saved.');
    try {
      const result = await apiRequest(`${path}${suffix}`, options);
      setError(null);
      return result;
    } catch (requestError) {
      setError(requestError);
      throw requestError;
    }
  }, [path]);

  return { data, setData, loading, error, usingPlaceholders: !isDatabaseConfigured, refresh, request };
}
