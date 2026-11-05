import React, { useState } from 'react';
import { sortRows } from '../data/table';
import './FunctionalData.css';

const columns = [['id', 'Report ID'], ['name', 'Reporter'], ['location', 'Location'], ['status', 'Status'], ['level', 'Priority']];
export default function ReportTable({ reports, onView }) {
  const [sort, setSort] = useState({ column: 'id', direction: 'asc' });
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const rows = sortRows(reports, sort.column, sort.direction);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, pages);
  const start = (current - 1) * size;
  return <section aria-label="Report table">
    <div className="data-toolbar"><label>Rows per page <select value={size} onChange={e => { setSize(Number(e.target.value)); setPage(1); }}><option>10</option><option>25</option><option>50</option></select></label></div>
    <div className="report-table-scroll"><table className="functional-table"><thead><tr>{columns.map(([key, label]) => <th key={key} aria-sort={sort.column === key ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'}><button className="sort-button" onClick={() => { setSort({ column: key, direction: sort.column === key && sort.direction === 'asc' ? 'desc' : 'asc' }); setPage(1); }}>{label} {sort.column === key ? (sort.direction === 'asc' ? '↑' : '↓') : '↕'}</button></th>)}<th>Date posted</th><th>Action</th></tr></thead>
    <tbody>{rows.slice(start, start + size).map(row => <tr key={row.id}>{columns.map(([key]) => <td key={key}>{row[key]}</td>)}<td>{row.time}</td><td><button onClick={() => onView(row)}>View report</button></td></tr>)}</tbody></table></div>
    <div className="data-toolbar"><span>Showing {rows.length ? start + 1 : 0}–{Math.min(start + size, rows.length)} of {rows.length}</span><button disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button><span>Page {current} of {pages}</span><button disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button></div>
  </section>;
}
