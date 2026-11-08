import { apiRequest, getAccessToken } from '../api/client.js';

const CACHE_MS = 30_000;
let cachedToken = null;
let cachedAt = 0;
let cachedProfile = null;
let pendingToken = null;
let pendingRequest = null;

export function loadProfile(path, options = {}) {
  const token = getAccessToken();
  if (token && token === cachedToken && Date.now() - cachedAt < CACHE_MS && cachedProfile) {
    return Promise.resolve(cachedProfile);
  }
  if (token && token === pendingToken && pendingRequest) return pendingRequest;

  pendingToken = token;
  // A shared read must outlive an individual component unmount so route changes
  // and React StrictMode do not trigger duplicate profile reads.
  pendingRequest = apiRequest(path, { ...options, signal: undefined }).then(profile => {
    if (token === getAccessToken()) {
      cachedToken = token;
      cachedAt = Date.now();
      cachedProfile = profile;
    }
    return profile;
  }).finally(() => {
    if (pendingToken === token) { pendingToken = null; pendingRequest = null; }
  });
  return pendingRequest;
}

export function publishProfileUpdate(profile) {
  if (!profile || typeof profile !== 'object') return;
  const token = getAccessToken();
  cachedToken = token;
  cachedAt = Date.now();
  cachedProfile = profile;
  window.dispatchEvent(new CustomEvent('ligtas:profile-updated', { detail: profile }));
}
