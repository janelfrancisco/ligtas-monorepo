import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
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
  try { return { ...defaults, ...JSON.parse(localStorage.getItem(preferenceKey) || '{}') }; }
  catch { return defaults; }
}

export function PreferencesProvider({ children }) {
  const [preferences, setPreferences] = useState(getInitialPreferences);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    if (!isDatabaseConfigured) { setLoaded(true); return () => { active = false; }; }
    apiRequest(databasePaths.settings)
      .then(value => { if (active && value && typeof value === 'object') setPreferences(current => ({ ...current, ...value, notifications: { ...current.notifications, ...(value.notifications || {}) } })); })
      .catch(() => undefined)
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, []);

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
    try {
      if (isDatabaseConfigured) await apiRequest(databasePaths.settings, { method: 'PATCH', body: changes });
      return next;
    } catch (error) {
      setPreferences(previous);
      throw error;
    }
  }, [preferences]);

  const value = useMemo(() => ({ preferences, loaded, updatePreferences }), [preferences, loaded, updatePreferences]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function usePreferences() {
  const value = useContext(Context);
  if (!value) throw new Error('usePreferences must be used inside PreferencesProvider');
  return value;
}
