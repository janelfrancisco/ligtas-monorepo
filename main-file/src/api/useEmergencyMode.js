import { useCallback, useRef } from 'react';
import { useDatabaseResource } from '../data/useDatabaseResource.js';
const emptyMode = { active: false };
export function useEmergencyMode() {
  const { data, setData, request, loading, error, refresh } = useDatabaseResource('emergency-mode', emptyMode);
  const saving = useRef(false);
  const isEmergencyActive = Boolean(data?.active);
  const notify = message => window.dispatchEvent(new CustomEvent('ligtas:notice', { detail: message }));
  const toggleEmergency = useCallback(async updater => {
    if (saving.current) return;
    if (loading || error) { notify('Emergency mode could not be confirmed. Refresh the page before changing it.'); return; }
    saving.current = true;
    const active = typeof updater === 'function' ? Boolean(updater(isEmergencyActive)) : Boolean(updater);
    try {
      await request('', { method: 'PATCH', body: { active } });
      setData(current => ({ ...current, active }));
      notify(active ? 'Emergency mode activated.' : 'Emergency mode deactivated.');
    } catch (error) { notify(error.message || 'Unable to update emergency mode.'); }
    finally { saving.current = false; }
  }, [loading, error, isEmergencyActive, request, setData]);
  return { isEmergencyActive, toggleEmergency, loading, error, refresh };
}
