import { useCallback } from 'react';
import { useDatabaseResource } from '../data/useDatabaseResource.js';

const emergencyModePlaceholder = { active: false };

/** Shared emergency-mode state with a placeholder-safe PATCH endpoint. */
export function useEmergencyMode() {
  const { data, setData, request } = useDatabaseResource('emergency-mode', emergencyModePlaceholder);
  const isEmergencyActive = Boolean(data?.active);

  const toggleEmergency = useCallback(async (updater) => {
    const nextActive = typeof updater === 'function' ? Boolean(updater(isEmergencyActive)) : !isEmergencyActive;
    await request('', { method: 'PATCH', body: { active: nextActive } });
    setData((current) => ({ ...current, active: nextActive }));
  }, [isEmergencyActive, request, setData]);

  return { isEmergencyActive, toggleEmergency };
}
