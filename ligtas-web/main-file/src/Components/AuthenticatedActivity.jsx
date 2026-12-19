import { useEffect } from 'react';
import { apiRequest, getAccessToken } from '../api/client.js';

const activityIntervalMs = 15 * 60 * 1000;

export default function AuthenticatedActivity() {
  useEffect(() => {
    let lastSuccessfulAt = 0;
    let retryAfter = 0;
    let pending = false;

    const record = () => {
      if (!getAccessToken() || document.visibilityState === 'hidden' || pending) return;
      const now = Date.now();
      if (now < retryAfter || now - lastSuccessfulAt < activityIntervalMs) return;
      pending = true;
      void apiRequest('users/activity', { method: 'POST', timeoutMs: 8000 })
        .then(() => {
          lastSuccessfulAt = Date.now();
          retryAfter = lastSuccessfulAt + activityIntervalMs;
        })
        .catch(() => { retryAfter = Date.now() + 30_000; })
        .finally(() => { pending = false; });
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') record();
    };

    window.addEventListener('pointerdown', record, { passive: true });
    window.addEventListener('keydown', record);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pointerdown', record);
      window.removeEventListener('keydown', record);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return null;
}
