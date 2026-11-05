export const filterUsers = (people, query, role, status) => {
  const normalizedQuery = query.toLowerCase();
  return people.filter((row) => {
    const [name, email, userRole, location, userStatus] = row;
    return [name, email, location, userRole, row.source?.id || row.uid]
      .some((value) => String(value ?? '').toLowerCase().includes(normalizedQuery))
      && (role === 'All Roles' || role === userRole)
      && (status === 'All Status' || status === userStatus);
  });
};
export const paginateUsers = (users, page, pageSize) => {
  const totalPages = Math.max(1, Math.ceil(users.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const firstItem = (currentPage - 1) * pageSize;
  return { totalPages, currentPage, firstItem, pageUsers: users.slice(firstItem, firstItem + pageSize), showPagination: users.length > pageSize };
};
export const getInitials = (name) => name.split(' ').map((part) => part[0]).join('').slice(0, 2);
export const PeopleIcon = () => <svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3" /><path d="M3.5 19c0-3 2.3-5 5.5-5s5.5 2 5.5 5M16.5 5.5a2.5 2.5 0 0 1 0 5M17 14c2.2.2 3.7 1.8 3.7 4.2" /></svg>;
export const ShieldIcon = () => <svg viewBox="0 0 24 24"><path d="M12 3.5 18 6v5.2c0 4-2.4 7.5-6 9.3-3.6-1.8-6-5.3-6-9.3V6l6-2.5ZM9.4 12l1.7 1.7 3.6-3.7" /></svg>;
export const SearchIcon = () => <svg viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="5.7" /><path d="m15.2 15.2 4 4" /></svg>;
export const EyeIcon = () => <svg viewBox="0 0 24 24"><path d="M2.8 12s3.2-5 9.2-5 9.2 5 9.2 5-3.2 5-9.2 5-9.2-5-9.2-5Z" /><circle cx="12" cy="12" r="2.1" /></svg>;
export const EditIcon = () => <svg viewBox="0 0 24 24"><path d="m4 16.8-.7 3.9 3.9-.7L18.4 8.8l-3.2-3.2L4 16.8ZM13.8 7l3.2 3.2" /></svg>;
export const TrashIcon = () => <svg viewBox="0 0 24 24"><path d="M5.5 7.5h13M9 7.5V5.7h6v1.8M7.5 7.5l.7 11h7.6l.7-11M10 11v4M14 11v4" /></svg>;
