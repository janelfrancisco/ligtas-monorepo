export const barangayOptions = ['Borol 1st', 'Borol 2nd', 'Dalig', 'Longos', 'Panginay', 'Pulong Gubat', 'San Juan', 'Santol', 'Wawa'].map(name => ({ label: 'Barangay ' + name, value: 'barangay_' + name.toLowerCase().replaceAll(' ', '_') }));

export function formatBarangay(value) {
  if (!value || value === 'Not assigned') return value || 'Not assigned';
  const known = barangayOptions.find(option => option.value.toLowerCase() === String(value).toLowerCase());
  if (known) return known.label;
  const name = String(value).replace(/^barangay[\s_]+/i, '').replaceAll('_', ' ').trim();
  if (!name) return 'Not assigned';
  return 'Barangay ' + name.replace(/\b\w/g, character => character.toUpperCase());
}
