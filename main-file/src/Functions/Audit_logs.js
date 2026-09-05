export const filterAuditLogs = (logs, query, category, role) => {
  const normalizedQuery = query.toLowerCase();
  return logs.filter((log) => (
    log.join(' ').toLowerCase().includes(normalizedQuery)
    && (category === 'All Categories' || log[3] === category)
    && (role === 'All Roles' || log[2] === role)
  ));
};

export const paginateItems = (items, page, pageSize) => {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const firstItem = (currentPage - 1) * pageSize;
  return {
    totalPages,
    currentPage,
    firstItem,
    pageItems: items.slice(firstItem, firstItem + pageSize),
    showPagination: items.length > pageSize,
  };
};

export const downloadAuditLogsCsv = (rows) => {
  const headings = ['Timestamp', 'User', 'Role', 'Category', 'Action', 'Details', 'IP Address'];
  const csv = [headings, ...rows].map((row) => row.join(',')).join(String.fromCharCode(10));
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'audit-logs.csv';
  link.click();
  URL.revokeObjectURL(url);
};

export function AuditLogGlyph({ type = 'Report' }) {
  const shapes = {
    search: <><circle cx='10.5' cy='10.5' r='5.5' /><path d='m15 15 4 4' /></>,
    filter: <path d='M4 5h16l-6 7v5l-4 2v-7L4 5Z' />,
    download: <><path d='M12 4v10m0 0 3-3m-3 3-3-3M5 16v3h14v-3' /></>,
    person: <><circle cx='10' cy='9' r='2.5' /><path d='M5 18c.4-3 2.2-4.8 5-4.8s4.6 1.8 5 4.8M17 8.2a2.4 2.4 0 0 1 0 4.6' /></>,
    Alert: <><path d='M7.2 15.7h9.6l-1-1.6v-3.8a3.8 3.8 0 1 0-7.6 0v3.8l-1 1.6Z' /><path d='M10.2 18h3.6' /></>,
    Evacuation: <><path d='M5.5 19V8.6h13V19M8 8.6V5h8v3.6M8.5 12h1M12 12h1M15.5 12h1M8.5 15.2h1M12 15.2h1M15.5 15.2h1' /></>,
    Map: <><path d='M12 20s5-4.7 5-9a5 5 0 1 0-10 0c0 4.3 5 9 5 9Z' /><circle cx='12' cy='11' r='1.6' /></>,
    User: <><circle cx='10' cy='9' r='2.5' /><path d='M4.8 18c.4-3 2.3-4.8 5.2-4.8s4.8 1.8 5.2 4.8M16.5 8a2.2 2.2 0 0 1 0 4.4' /></>,
    System: <><circle cx='12' cy='12' r='3' /><path d='M12 4v2M12 18v2M20 12h-2M6 12H4m13.7-5.7-1.4 1.4M7.7 16.3l-1.4 1.4m11.4 0-1.4-1.4M7.7 7.7 6.3 6.3' /></>,
  };
  const fallback = <><path d='M7 4.5h7l3 3V19H7Z' /><path d='M14 4.5v3h3M10 11h4m-4 3h4' /></>;
  return <svg viewBox='0 0 24 24' aria-hidden='true'>{shapes[type] || fallback}</svg>;
}
