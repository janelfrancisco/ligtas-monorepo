import React from 'react';
export default function Pagination({ total, page, pageSize, onPageChange, noun = 'records' }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.max(1, Math.min(page, pages));
  return <footer className="app-pagination"><span>Showing {total ? (current - 1) * pageSize + 1 : 0}{'\u2013'}{Math.min(current * pageSize, total)} of {total} {noun}</span><nav aria-label={noun + ' pages'}><button type="button" disabled={current <= 1} onClick={() => onPageChange(current - 1)}>Previous</button><span>Page {current} of {pages}</span><button type="button" disabled={current >= pages} onClick={() => onPageChange(current + 1)}>Next</button></nav></footer>;
}
