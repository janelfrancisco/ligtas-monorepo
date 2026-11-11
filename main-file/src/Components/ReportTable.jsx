import ReporterRoleBadge from './ReporterRoleBadge';
import React, { useState } from 'react';
import { sortRows } from '../data/table';
import { reportLocationLabel, reportStatusLabel, reportStatusTone } from '../data/reportTablePresentation';
import { reportDisplayLabel } from '../data/reportDisplayId';
import './FunctionalData.css';

const columns = [['displayId', 'Report ID'], ['name', 'Reporter'], ['location', 'Location'], ['status', 'Status'], ['level', 'Priority']];
export default function ReportTable({ reports, onView, selection }) {
  const [sort, setSort] = useState({ column: 'displayId', direction: 'asc' });
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const rows = sort.column === 'displayId'
    ? [...reports].sort((a, b) => reportDisplayLabel(a.displayId).localeCompare(reportDisplayLabel(b.displayId), undefined, { numeric: true }) * (sort.direction === 'asc' ? 1 : -1))
    : sortRows(reports, sort.column, sort.direction);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, pages);
  const start = (current - 1) * size;
  const pageRows = rows.slice(start, start + size);
  const eligiblePage = pageRows.filter(row => row.status === 'approved' && !row.readOnly);
  const allPageSelected = eligiblePage.length > 0 && eligiblePage.every(row => selection?.ids.has(row.id));
  return <section className="rm-table-section" aria-label="Report table">
    <div className="data-toolbar rm-table-size"><label>Rows per page <select value={size} onChange={e => { setSize(Number(e.target.value)); setPage(1); }}><option>10</option><option>25</option><option>50</option></select></label></div>
    <div className="report-table-scroll"><table className="functional-table rm-record-table"><thead><tr>{selection && <th className="rm-select-cell"><input type="checkbox" aria-label="Select verified reports on this page" disabled={selection.disabled || !eligiblePage.length} checked={allPageSelected} ref={node => { if (node) node.indeterminate = !allPageSelected && eligiblePage.some(row => selection.ids.has(row.id)); }} onChange={event => selection.toggleMany(eligiblePage.map(row => row.id), event.target.checked)} /></th>}{columns.map(([key, label]) => <th key={key} aria-sort={sort.column === key ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'}><button className="sort-button" onClick={() => { setSort({ column: key, direction: sort.column === key && sort.direction === 'asc' ? 'desc' : 'asc' }); setPage(1); }}>{label} {sort.column === key ? (sort.direction === 'asc' ? '↑' : '↓') : '↕'}</button></th>)}<th>Date posted</th><th>Action</th></tr></thead>
    <tbody>{pageRows.map(row => <tr key={row.id}>{selection && <td className="rm-select-cell"><input type="checkbox" aria-label={'Select report ' + (row.displayId ? reportDisplayLabel(row.displayId) : row.name)} disabled={selection.disabled || row.status !== 'approved' || row.readOnly} checked={selection.ids.has(row.id)} onChange={event => selection.toggleMany([row.id], event.target.checked)} /></td>}{columns.map(([key]) => <td key={key} className={'rm-table-' + key}>{key === 'displayId' ? reportDisplayLabel(row.displayId) : key === 'name' ? <span className="reporter-name-with-role"><span>{row.name}</span><ReporterRoleBadge role={row.reporterRole} /></span> : key === 'location' ? reportLocationLabel(row.location) : key === 'status' ? <span className={'rm-table-status-badge ' + reportStatusTone(row.status)}>{reportStatusLabel(row.status)}</span> : key === 'level' ? <span className={'rm-table-priority ' + String(row.level || 'unknown').toLowerCase()}>{reportStatusLabel(row.level)}</span> : row[key]}</td>)}<td className="rm-table-date">{row.time}</td><td className="rm-table-action"><button type="button" onClick={() => onView(row)}>View report</button></td></tr>)}</tbody></table></div>
    <div className="data-toolbar rm-table-pagination"><span>Showing {rows.length ? start + 1 : 0}–{Math.min(start + size, rows.length)} of {rows.length}</span><button disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button><span>Page {current} of {pages}</span><button disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button></div>
  </section>;
}
