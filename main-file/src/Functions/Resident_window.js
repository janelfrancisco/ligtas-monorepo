export const residentWindowDetails = ([name, email, role, location, status, lastActive, avatar]) => ({
  name, email, role, location, status, lastActive, avatar,
  joined: 'January 15, 2024',
});

export const residentInitials = (name) => name.split(' ').map((part) => part[0]).join('').slice(0, 2);
