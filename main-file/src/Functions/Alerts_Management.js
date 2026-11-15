export const createBlankAlert = () => ({ alertType: '', title: '', severity: 'Information', message: '', targets: [], validityMode:'', expiration:'' });

export const updateAlertField = (form, field, value) => ({ ...form, [field]: value });

export const toggleAlertTarget = (targets, target, allTargets) => {
  if (target === 'all') return targets.length === allTargets.length ? [] : [...allTargets];
  return targets.includes(target) ? targets.filter((item) => item !== target) : [...targets, target];
};

export const getAlertValidationMessage = (form) => (
  !form.alertType || !form.title || !form.message || !form.targets.length
    ? 'Complete all required fields and select at least one target area.'
    : ''
);

export const createAlertHistoryItem = (form, allTargets, date = new Date()) => {
  const isAllTargets = form.targets.length === allTargets.length;
  const recipients = isAllTargets ? 'All Barangays' : form.targets.join(', ');
  const timestamp = new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
  }).format(date);
  const targetCount = isAllTargets ? 'All' : form.targets.length;
  const suffix = form.targets.length === 1 ? '' : 's';
  return {
    title: form.title,
    type: form.alertType,
    severity: form.severity,
    message: form.message,
    meta: `${timestamp} • ${targetCount} target area${suffix} • ${recipients}`,
  };
};

export const clampAlertMapZoom = (zoom, change) => Math.min(220, Math.max(120, zoom + change));
