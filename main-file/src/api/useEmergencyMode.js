import { useCallback, useRef, useState } from 'react';
import { useDatabaseResource } from '../data/useDatabaseResource.js';
import { getSessionUser } from './client.js';
const emptyMode = { active: null, revision: 0 };
export function useEmergencyMode() {
  const { data, setData, request, loading, error, refresh } = useDatabaseResource('emergency-mode', emptyMode);
  const saving = useRef(false);
  const [isSaving, setIsSaving] = useState(false);
  const isModeConfirmed = typeof data?.active === 'boolean';
  const isEmergencyActive = data?.active === true;
  const canChangeMode = ['SUPER_ADMIN', 'LGU_ADMIN'].includes(getSessionUser()?.role);
  const notify = message => window.dispatchEvent(new CustomEvent('ligtas:notice', { detail: message }));
  const toggleEmergency = useCallback(async updater => {
    if (!canChangeMode || saving.current) return;
    if (loading || error || !isModeConfirmed) { notify('Emergency mode could not be confirmed. Refresh its status before changing it.'); return; }
    saving.current = true;
    setIsSaving(true);
    const active = typeof updater === 'function' ? Boolean(updater(isEmergencyActive)) : Boolean(updater);
    const currentRevision = Number.isSafeInteger(data?.revision) && data.revision >= 0 ? data.revision : 0;
    notify('Saving emergency mode…');
    try {
      const saved = await request('', {
        method: 'PATCH',
        body: { active, expectedRevision: currentRevision },
      });
      if (!saved || typeof saved.active !== 'boolean') throw new Error('The server did not confirm the emergency mode change. Refresh status before retrying.');
      const confirmed = {
        ...saved,
        active: saved.active,
        revision: Number.isSafeInteger(saved.revision) && saved.revision >= 0 ? saved.revision : currentRevision,
      };
      setData(current => {
        const currentRevision = Number.isSafeInteger(current?.revision) ? current.revision : 0;
        return confirmed.revision >= currentRevision ? { ...current, ...confirmed } : current;
      });
      notify(confirmed.active ? 'Emergency mode activated.' : 'Emergency mode deactivated.');
    } catch (updateError) {
      if (updateError.status === 409) {
        const latest = await refresh();
        notify(typeof latest?.active === 'boolean'
          ? 'Emergency mode changed elsewhere. The confirmed status has been refreshed; try again if needed.'
          : 'Emergency mode changed elsewhere. Refresh its status before trying again.');
      } else notify(updateError.message || 'Unable to update emergency mode.');
    } finally {
      saving.current = false;
      setIsSaving(false);
    }
  }, [canChangeMode, loading, error, isModeConfirmed, isEmergencyActive, data, request, setData, refresh]);
  return { isEmergencyActive, isModeConfirmed, canChangeMode, toggleEmergency, loading, saving: isSaving, error, refresh };
}
