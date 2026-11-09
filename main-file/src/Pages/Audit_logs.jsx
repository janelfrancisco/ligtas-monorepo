import RefreshButton from '../Components/RefreshButton';
import { formatPhilippineTimestamp, formatTimestampFields } from '../data/monitoring.js'
import { sortRows, downloadCsv } from '../data/table.js'
import '../Components/FunctionalData.css'
import React, { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import '../Components/Dashboard.css'
import '../Components/Audit_Logs.css'
import Profile_Overlay from './Profile_Overlay.jsx'
import Notification from './Notification.jsx'
import shield from '../Components/Assets/shield.png'
import layout from '../Components/Assets/layoutfluid.png'
import map from '../Components/Assets/map.png'
import documentIcon from '../Components/Assets/document.png'
import stats from '../Components/Assets/stats.png'
import bell from '../Components/Assets/bell.png'
import apartment from '../Components/Assets/apartment.png'
import users from '../Components/Assets/users.png'
import clipboard from '../Components/Assets/clipboard.png'
import help from '../Components/Assets/interrogation.png'
import settings from '../Components/Assets/settings.png'
import exit from '../Components/Assets/exit.png'
import search from '../Components/Assets/search.png'
import warning from '../Components/Assets/warning.png'
import user from '../Components/Assets/user.png'
import { filterAuditLogs, paginateItems } from '../Functions/Audit_logs.js'
import { useDatabaseResource } from '../data/useDatabaseResource.js'
import { useEmergencyMode } from '../api/useEmergencyMode.js'

const nav = [[layout, 'Dashboard', '/Dashboard'], [map, 'Map Monitoring', '/Map_Monitoring'], [documentIcon, 'Reports Management', '/Reports_Management'], [stats, 'Reports & Analytics', '/Reports_Analytics'], [bell, 'Alerts Management', '/Alerts_Management'], [apartment, 'Evacuation Centers', '/Evacuation_Centers'], [users, 'User Management', '/User_Management'], [clipboard, 'Audit Logs', '/Audit_Logs']]
const PAGE_SIZE = 10
const placeholderLogs = []
const Glyph = ({ type = 'Report' }) => {
  const shapes = {
    search: <><circle cx='10.5' cy='10.5' r='5.5' /><path d='m15 15 4 4' /></>,
    filter: <path d='M4 5h16l-6 7v5l-4 2v-7L4 5Z' />,
    download: <><path d='M12 4v10m0 0 3-3m-3 3-3-3M5 16v3h14v-3' /></>,
    person: <><circle cx='10' cy='9' r='2.5' /><path d='M5 18c.4-3 2.2-4.8 5-4.8s4.6 1.8 5 4.8M17 8.2a2.4 2.4 0 0 1 0 4.6' /></>,
    Alert: <><path d='M7.2 15.7h9.6l-1-1.6v-3.8a3.8 3.8 0 1 0-7.6 0v3.8l-1 1.6Z' /><path d='M10.2 18h3.6' /></>,
    Evacuation: <><path d='M5.5 19V8.6h13V19M8 8.6V5h8v3.6M8.5 12h1M12 12h1M15.5 12h1M8.5 15.2h1M12 15.2h1M15.5 15.2h1' /></>,
    Map: <><path d='M12 20s5-4.7 5-9a5 5 0 1 0-10 0c0 4.3 5 9 5 9Z' /><circle cx='12' cy='11' r='1.6' /></>,
    User: <><circle cx='10' cy='9' r='2.5' /><path d='M4.8 18c.4-3 2.3-4.8 5.2-4.8s4.8 1.8 5.2 4.8M16.5 8a2.2 2.2 0 0 1 0 4.4' /></>,
    System: <><circle cx='12' cy='12' r='3' /><path d='M12 4v2M12 18v2M20 12h-2M6 12H4m13.7-5.7-1.4 1.4M7.7 16.3l-1.4 1.4m11.4 0-1.4-1.4M7.7 7.7 6.3 6.3' /></>
  }
  return <svg viewBox='0 0 24 24' aria-hidden='true'>{shapes[type] || <><path d='M7 4.5h7l3 3V19H7Z' /><path d='M14 4.5v3h3M10 11h4m-4 3h4' /></>}</svg>
}

const detailLabel = key => String(key).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').replace(/^./, letter => letter.toUpperCase())
const detailValue = (value, key = '') => {
  if (value === null || value === undefined || value === '') return 'Not recorded'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (Array.isArray(value)) return value.length ? value.map(entry => detailValue(entry, key)).join(', ') : 'None'
  if (typeof value === 'object') {
    if (typeof value.toDate === 'function' || typeof value.seconds === 'number' || typeof value._seconds === 'number') {
      return formatPhilippineTimestamp(value)
    }
    return Object.entries(value).map(([childKey, entry]) => detailLabel(childKey) + ': ' + detailValue(entry, childKey)).join(' · ')
  }
  if (key && /timestamp|(?:At|Date|_date|_time|time)$/i.test(key)) return formatTimestampFields(value, key)
  return String(value).replace(/^(LGU_ADMIN|BARANGAY_OFFICIAL|RESIDENT)$/, role => ({ LGU_ADMIN: 'LGU admin', BARANGAY_OFFICIAL: 'Barangay official', RESIDENT: 'Resident' }[role]))
}
function AuditDetails({ value }) {
  let parsed = value
  try { parsed = JSON.parse(value) } catch { /* Older records may contain plain text. */ }
  const entries = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? Object.entries(parsed) : []
  if (!entries.length) return <span className='al-detail-preview'>{value ? detailValue(parsed) : 'No additional details'}</span>
  return <details className='al-record-details'><summary><span className='al-detail-preview'>{entries.slice(0, 2).map(([key, entry]) => detailLabel(key) + ': ' + detailValue(entry)).join(' · ')}</span><span className='al-details-link'>View details</span></summary><dl>{entries.map(([key, entry]) => <div key={key}><dt>{detailLabel(key)}</dt><dd>{detailValue(entry)}</dd></div>)}</dl></details>
}

export default function Audit_Logs() {
  const navigate = useNavigate()
  const { isEmergencyActive, toggleEmergency: setIsEmergencyActive } = useEmergencyMode()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All Categories')
  const [role, setRole] = useState('All Roles')
  const [page, setPage] = useState(1)
  const categoryFromTargetType = { report: 'Report', alert: 'Alert', user: 'User', accessRequest: 'User', evacuationCenter: 'Evacuation' }
const formatActionLabel = (action) => String(action || '').split('_').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
const roleFromBackendLog = { SUPER_ADMIN: 'Super Admin', LGU_ADMIN: 'Admin', BARANGAY_OFFICIAL: 'Barangay Official', RESIDENT: 'Resident' }
const transformLog = (item) => {
  if (Array.isArray(item)) return item
  return [
    formatPhilippineTimestamp(item.timestamp),
    item.actorName || 'Unknown',
    roleFromBackendLog[item.actorRole] || 'Unknown',
    categoryFromTargetType[item.targetType] || 'System',
    formatActionLabel(item.action),
    item.details ? JSON.stringify(formatTimestampFields(item.details)) : '',
    'N/A',
    { actorId: item.actorId || '', actorEmail: item.actorEmail || item.email || '' },
  ]
}
const { data: logsBackendData, loading, error, refresh } = useDatabaseResource('audit-logs', placeholderLogs)
const logs = (Array.isArray(logsBackendData) ? logsBackendData : placeholderLogs).map(transformLog)
  const [sort, setSort] = useState({column: -1, direction: 'asc'})
  const filtered = filterAuditLogs(logs, query, category, role)
  const rows = sort.column < 0 ? filtered : sortRows(filtered, sort.column, sort.direction)
  const sortBy = column => { setSort(current => ({column, direction: current.column === column && current.direction === 'asc' ? 'desc' : 'asc'})); setPage(1) }
  const { totalPages, currentPage, firstItem, pageItems: pageLogs, showPagination } = paginateItems(rows, page, PAGE_SIZE)
  const exportCsv = () => downloadCsv('audit-logs.csv', [['Timestamp', 'User', 'Role', 'Category', 'Action', 'Details', 'IP Address'], ...rows.map(row => row.slice(0, 7))])
  return <div className='audit-logs-page'>
    <aside className='sidebar'>
      <div>
        <NavLink className='brand' to='/Dashboard'><span><img src={shield} alt='' /></span><div><h2>LigTAS</h2><p>Admin Panel</p></div></NavLink>
        <nav className='nav-menu'><ul>{nav.map(([icon, label, path]) => <li key={label}><NavLink to={path}><img src={icon} alt='' /><span>{label}</span></NavLink></li>)}</ul></nav>
      </div>
      <div className='sidebar-footer'>
        <NavLink to='/Support'><img src={help} alt='' />Support</NavLink>
        <NavLink to='/Settings'><img src={settings} alt='' />Settings</NavLink>
        <button type='button' onClick={() => navigate('/Login')}><img src={exit} alt='' />Logout</button>
      </div>
    </aside>
    <header className='header'>
      <label className='search-bar'><img src={search} alt='' /><input type='search' placeholder='Search audit logs...' value={query} onChange={event => { setQuery(event.target.value); setPage(1) }} /></label>
      <div className='header-right'>
        <button className={`emergency emergency-toggle${isEmergencyActive ? ' is-active' : ''}`} type='button' onClick={() => setIsEmergencyActive((current) => !current)}><img src={warning} alt='' /><span><b>{isEmergencyActive ? 'Deactivate Emergency' : 'Activate Emergency'}</b><small>Mobile App Mode</small></span></button>
        <Notification><button className='notification' type='button'><img src={bell} alt='' /><i>2</i></button></Notification>
        <Profile_Overlay onLogout={() => navigate('/Login')}><img className='avatar' src={user} alt='Admin User' /><span className='admin'><b>Admin User</b><small>System Administrator</small></span></Profile_Overlay>
      </div>
    </header>
    <main className='al-main'>
    <section className='al-heading'>
      <div><h1>Audit Logs</h1><p>Review recorded account and system activities.</p></div>
      <button type='button' className='al-export' onClick={exportCsv}><Glyph type='download' />Export CSV</button>
    </section>
    <section className='al-summary'>
      <article className='actions'><i><Glyph /></i><p>Total Actions</p><b>{logs.length}</b></article>
      <article className='admins'><i><Glyph type='User' /></i><p>Admin Actions</p><b>{logs.filter(row => row[2] === 'Admin' || row[2] === 'Super Admin').length}</b></article>
      <article className='alerts'><i><Glyph type='Alert' /></i><p>Alert Actions</p><b>{logs.filter(row => row[3] === 'Alert').length}</b></article>
      <article className='reports'><i><Glyph type='System' /></i><p>Reports Actioned</p><b>{logs.filter(row => row[3] === 'Report').length}</b></article>
    </section>
    {error && <p className="data-error" role="alert">{error.message}</p>}<div className="data-toolbar"><RefreshButton label="Refresh logs" loading={loading} onClick={refresh} /><button onClick={() => { setQuery(''); setCategory('All Categories'); setRole('All Roles'); setSort({column: -1, direction: 'asc'}); setPage(1) }}>Reset filters and sort</button></div>
    <section className='al-directory'>
      <div className='al-controls'>
        <label><Glyph type='search' /><input value={query} onChange={event => { setQuery(event.target.value); setPage(1) }} placeholder='Search by user, action, or details...' /></label>
        <Glyph type='filter' />
        <select value={category} onChange={event => { setCategory(event.target.value); setPage(1) }}>
          <option>All Categories</option><option>Alert</option><option>Report</option><option>Evacuation</option><option>User</option><option>Map</option><option>System</option>
        </select>
        <select value={role} onChange={event => { setRole(event.target.value); setPage(1) }}>
          <option>All Roles</option><option>Super Admin</option><option>Admin</option><option>Barangay Official</option><option>Resident</option>
        </select>
      </div>
      <div className='al-scroll'><table>
        <thead><tr><th>Timestamp</th>{[[1,'User'],[3,'Category'],[4,'Action'],[5,'Details']].map(([column,label]) => <th key={label} aria-sort={sort.column === column ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'}><button className="sort-button" onClick={() => sortBy(column)}>{label} {sort.column === column ? (sort.direction === 'asc' ? '↑' : '↓') : '↕'}</button></th>)}</tr></thead>
        <tbody>{pageLogs.map(([time, name, userRole, type, action, details, , identity], index) => <tr key={(identity?.actorId || name) + time + action + index}>
          <td><span className='al-date'>{String(time).split(',')[0]}</span><span className='al-time'>{String(time).split(',').slice(1).join(',').trim()}</span></td>
          <td><div className='al-person'><b>{name}</b><small>{identity?.actorEmail || identity?.actorId || 'Account ID not recorded'}</small><em className={userRole === 'Barangay Official' ? 'responder' : userRole.toLowerCase()}><Glyph type='person' />{userRole}</em></div></td>
          <td><span className={'al-category-chip ' + type.toLowerCase()}><Glyph type={type} />{type}</span></td>
          <td className='al-action-cell'>{action}</td><td><AuditDetails value={details} /></td>
        </tr>)}</tbody>
      </table>{!rows.length && <p className='al-empty'>No audit logs match the selected filters.</p>}</div>
      <footer>
        <span>Showing {rows.length ? firstItem + 1 : 0}-{Math.min(firstItem + PAGE_SIZE, rows.length)} of {rows.length} audit logs</span>
        {showPagination && <nav className='al-pagination' aria-label='Audit log pages'>
          <button type='button' onClick={() => setPage(currentPage - 1)} disabled={currentPage === 1}>Previous</button>
          {Array.from({ length: totalPages }, (_, index) => <button type='button' key={index + 1} className={currentPage === index + 1 ? 'active' : ''} onClick={() => setPage(index + 1)}>{index + 1}</button>)}
          <button type='button' onClick={() => setPage(currentPage + 1)} disabled={currentPage === totalPages}>Next</button>
        </nav>}
      </footer>
    </section>
    </main>
  </div>
}
