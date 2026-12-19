import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { apiRequest, databasePaths, getSessionUser, isDatabaseConfigured } from '../api/client.js';
import { translateStaticText } from '../data/translations.js';

const defaults = {
  theme: false,
  autoBackup: true,
  language: 'English',
  timezone: 'Asia/Manila (GMT+8)',
  notifications: { email: true, push: true, critical: true, reports: true },
};
const Context = createContext(null);
const preferenceKey = `ligtas.preferences.${getSessionUser()?.id || 'current'}`;
const pendingPreferenceKey = `${preferenceKey}.pending`;

function readPendingPreferences() {
  try { return JSON.parse(localStorage.getItem(pendingPreferenceKey) || '{}'); }
  catch { return {}; }
}
const translatedNodes = new WeakMap();
const translatedAttributes = new WeakMap();

function translateTextNode(node, language) {
  if (node.parentElement?.closest('[data-no-translate]')) return;
  const previous = translatedNodes.get(node);
  const original = previous && node.nodeValue === previous.rendered ? previous.original : node.nodeValue;
  const rendered = translateStaticText(original, language);
  translatedNodes.set(node, { original, rendered });
  if (node.nodeValue !== rendered) node.nodeValue = rendered;
}

function translateElement(element, language) {
  if (element.closest?.('[data-no-translate]')) return;
  for (const name of ['placeholder', 'title', 'aria-label', 'aria-description']) {
    if (!element.hasAttribute(name)) continue;
    let values = translatedAttributes.get(element);
    if (!values) { values = new Map(); translatedAttributes.set(element, values); }
    const previous = values.get(name);
    const current = element.getAttribute(name);
    const original = previous && current === previous.rendered ? previous.original : current;
    const rendered = translateStaticText(original, language);
    values.set(name, { original, rendered });
    if (current !== rendered) element.setAttribute(name, rendered);
  }
  element.childNodes.forEach(node => {
    if (node.nodeType === Node.TEXT_NODE) translateTextNode(node, language);
    else if (node.nodeType === Node.ELEMENT_NODE) translateElement(node, language);
  });
}

function getInitialPreferences() {
  try { return { ...defaults, ...JSON.parse(localStorage.getItem(preferenceKey) || '{}'), ...readPendingPreferences() }; }
  catch { return defaults; }
}

if (typeof document !== 'undefined') {
  document.documentElement.dataset.theme = getInitialPreferences().theme ? 'dark' : 'light';
}

export function PreferencesProvider({ children }) {
  const [preferences, setPreferences] = useState(getInitialPreferences);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(null);
  const activeRef = useRef(false);

  const refresh = useCallback(async () => {
    if (!isDatabaseConfigured) {
      if (activeRef.current) {
        setLoaded(true);
        setError(new Error('Backend is not configured. Saved preferences are unavailable.'));
      }
      return;
    }
    if (activeRef.current) setLoaded(false);
    try {
      const value = await apiRequest(databasePaths.settings);
      const pending = readPendingPreferences();
      if (activeRef.current && value && typeof value === 'object') {
        setPreferences(current => ({
          ...current,
          ...value,
          ...pending,
          notifications: { ...defaults.notifications, ...current.notifications, ...(value.notifications || {}) },
        }));
      }
      if (activeRef.current) setError(null);
    } catch (requestError) {
      if (activeRef.current) setError(requestError);
    } finally {
      if (activeRef.current) setLoaded(true);
    }
  }, []);

  useEffect(() => {
    activeRef.current = true;
    void refresh();
    return () => { activeRef.current = false; };
  }, [refresh]);

  useEffect(() => {
    try { localStorage.setItem(preferenceKey, JSON.stringify(preferences)); } catch { /* Preferences remain available in memory. */ }
    document.documentElement.dataset.theme = preferences.theme ? 'dark' : 'light';
    document.documentElement.lang = preferences.language === 'Filipino' ? 'fil' : 'en';
    const root = document.getElementById('root');
    if (!root) return undefined;
    translateElement(root, preferences.language);
    const observer = new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'characterData') translateTextNode(record.target, preferences.language);
        else if (record.type === 'attributes' && record.target instanceof Element) translateElement(record.target, preferences.language);
        else record.addedNodes.forEach(node => {
          if (node.nodeType === Node.TEXT_NODE) translateTextNode(node, preferences.language);
          else if (node.nodeType === Node.ELEMENT_NODE) translateElement(node, preferences.language);
        });
      }
    });
    observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label', 'aria-description'] });
    return () => observer.disconnect();
  }, [preferences]);

  const updatePreferences = useCallback(async changes => {
    const previous = preferences;
    const next = { ...previous, ...changes, notifications: { ...previous.notifications, ...(changes.notifications || {}) } };
    setPreferences(next);
    const keepsThemeLocally = typeof changes.theme === 'boolean';
    if (keepsThemeLocally) {
      try { localStorage.setItem(pendingPreferenceKey, JSON.stringify({ theme: changes.theme })); } catch { /* Keep the selected theme in memory. */ }
    }
    try {
      if (isDatabaseConfigured) await apiRequest(databasePaths.settings, { method: 'PATCH', body: changes });
      if (keepsThemeLocally && readPendingPreferences().theme === changes.theme) {
        try { localStorage.removeItem(pendingPreferenceKey); } catch { /* The saved preference remains available in memory. */ }
      }
      return next;
    } catch (error) {
      if (!keepsThemeLocally) setPreferences(previous);
      throw error;
    }
  }, [preferences]);

  const value = useMemo(() => ({ preferences, loaded, error, refresh, updatePreferences }), [preferences, loaded, error, refresh, updatePreferences]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function usePreferences() {
  const value = useContext(Context);
  if (!value) throw new Error('usePreferences must be used inside PreferencesProvider');
  return value;
}
