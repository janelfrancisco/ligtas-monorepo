export const formatUserDetail = ([name, email, role, location, status, lastActive, avatar]) => ({
  name, email, role: role === 'Admin' ? 'Administrator' : role, location, status, lastActive, avatar,
  joined: 'Not recorded in this view',
});

export const toUserRow = (user) => [
  user.name, user.email, user.role === 'Administrator' ? 'Admin' : user.role, user.location, user.status, user.lastActive, user.avatar,
];

export const getUserInitials = (name) => name.split(' ').map((part) => part[0]).join('').slice(0, 2);
