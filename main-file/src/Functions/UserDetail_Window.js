import { timestamp } from '../data/monitoring.js';
import { formatBarangay } from '../data/barangays.js';

const roleLabels = { SUPER_ADMIN: 'Super Admin', LGU_ADMIN: 'LGU Admin', BARANGAY_OFFICIAL: 'Barangay Official', RESIDENT: 'Resident' };

export const formatUserDetail = (row) => {
  const [name, email, role, location, status, lastActive, id] = row;
  const source = row.source || {};
  return {
    id: source.id || row.uid || id || '',
    accountId: source.accountId || source.displayId || '',
    displayId: source.accountId || source.displayId || '',
    name,
    email,
    role: roleLabels[source.role] || role,
    backendRole: source.role || (role === 'Super Admin' ? 'SUPER_ADMIN' : role === 'LGU Admin' || role === 'Admin' ? 'LGU_ADMIN' : 'BARANGAY_OFFICIAL'),
    barangayId: source.barangayId || '',
    location: source.barangayId
      ? formatBarangay(source.barangayId)
      : (location || 'Not assigned'),
    status,
    disabled: source.disabled === true || status === 'Inactive',
    lastActive,
    lastLogin: timestamp(source.lastLoginAt),
    avatar: source.role === 'SUPER_ADMIN' || source.role === 'LGU_ADMIN' ? 'administrator' : 'responder',
    joined: timestamp(source.createdAt || source.created_at || source.joinedAt),
    phone: source.phone || source.phoneNumber || 'Not recorded',
    photoURL: source.photoURL || source.photoUrl || '',
  };
};

export const toUserRow = (user) => [
  user.name, user.email, roleLabels[user.role] || user.role,
  user.location, user.status, user.lastActive, user.id || user.avatar,
];

export const getUserInitials = (name = '') => name.split(' ').filter(Boolean).map((part) => part[0]).join('').slice(0, 2);
