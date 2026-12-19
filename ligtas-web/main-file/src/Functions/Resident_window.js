import { timestamp } from '../data/monitoring.js';
import { formatBarangay } from '../data/barangays.js';

export const residentWindowDetails = (row) => {
  const [name, email, role, location, status, lastActive] = row;
  const source = row.source || {};
  return {
    id: source.id || row.uid || row[6] || '',
    accountId: source.accountId || source.displayId || '',
    displayId: source.accountId || source.displayId || '',
    name, email, role,
    location: source.barangayId
      ? formatBarangay(source.barangayId)
      : (location || 'Not assigned'),
    status, lastActive,
    lastLogin: timestamp(source.lastLoginAt),
    avatar: 'resident',
    phone: source.phone || source.phoneNumber || 'Not recorded',
    joined: timestamp(source.createdAt || source.created_at || source.joinedAt),
  };
};

export const residentInitials = (name = '') => name.split(' ').filter(Boolean).map((part) => part[0]).join('').slice(0, 2);
