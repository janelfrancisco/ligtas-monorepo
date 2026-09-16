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
const placeholderLogs = [
  ['Jun 2, 2026 - 12:00 PM', 'Admin User', 'Admin', 'Alert', 'Sent Critical Alert', 'Sent flood warning to Barangay San Juan - 1,240 recipients', '192.168.1.1'],
  ['Jun 2, 2026 - 11:30 AM', 'Admin User', 'Admin', 'Report', 'Approved Report', 'Approved flood report RPT-2026-002 submitted by Maria Santos', '192.168.1.1'],
  ['Jun 2, 2026 - 11:00 AM', 'Pedro Reyes', 'Responder', 'Evacuation', 'Updated Evacuation Center', 'Updated occupancy for Balagtas Municipal Gymnasium to 214/500', '192.168.1.45'],
  ['Jun 2, 2026 - 10:00 AM', 'Admin User', 'Admin', 'Evacuation', 'Registered Evacuation Center', 'Registered Borol 1st Covered Court as an evacuation center', '192.168.1.1'],
  ['Jun 2, 2026 - 09:30 AM', 'Juan Dela Cruz', 'Resident', 'Report', 'Submitted Flood Report', 'Submitted flood report RPT-2026-001 for Barangay San Juan, 1.5m depth', '192.168.1.23'],
  ['Jun 2, 2026 - 09:00 AM', 'Admin User', 'Admin', 'Alert', 'Sent Road Closure Alert', 'Sent road closure alert for Balagtas-Guiguinto Road to all barangays', '192.168.1.1'],
  ['Jun 2, 2026 - 08:45 AM', 'Lita Reyes', 'Responder', 'Map', 'Updated Map Pin', 'Marked Panginay-Wawa Road as flooded on the monitoring map', '192.168.1.78'],
  ['Jun 2, 2026 - 08:30 AM', 'Maria Santos', 'Resident', 'Report', 'Submitted Road Report', 'Submitted road condition report RD-2026-002 for Barangay Wawa Highway', '192.168.1.55']
]
placeholderLogs.push(
  ['Jun 2, 2026 - 08:00 AM', 'Admin User', 'Admin', 'User', 'Added New User', 'Added Lita Reyes as a Responder for Barangay Borol 1st', '192.168.1.1'],
  ['Jun 1, 2026 - 05:15 PM', 'Pedro Reyes', 'Responder', 'Report', 'Denied Report', 'Denied report RPT-2026-004 - flagged as false alarm', '192.168.1.45'],
  ['Jun 1, 2026 - 04:00 PM', 'Admin User', 'Admin', 'Alert', 'Sent Weather Advisory', 'Sent weather advisory to all barangays - heavy rainfall forecast', '192.168.1.1'],
  ['Jun 1, 2026 - 03:30 PM', 'Lita Reyes', 'Responder', 'Map', 'Updated Map Pin', 'Marked Wawa Bridge as closed on the monitoring map', '192.168.1.78'],
  ['Jun 1, 2026 - 03:00 PM', 'Admin User', 'Admin', 'User', 'Updated User Role', 'Updated Pedro Reyes to Responder for Emergency Response Team', '192.168.1.1'],
  ['Jun 1, 2026 - 02:30 PM', 'Admin User', 'Admin', 'Evacuation', 'Updated Evacuation Center', 'Updated Municipal Covered Court capacity to 500 persons', '192.168.1.1'],
  ['Jun 1, 2026 - 01:45 PM', 'Admin User', 'Admin', 'System', 'Logged In', 'System administrator signed in from Municipal Hall', '192.168.1.1']
)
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

export default function Audit_Logs() {
  const navigate = useNavigate()
  const { isEmergencyActive, toggleEmergency: setIsEmergencyActive } = useEmergencyMode()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All Categories')
  const [role, setRole] = useState('All Roles')
  const [page, setPage] = useState(1)
  const categoryFromTargetType = { report: 'Report', alert: 'Alert', user: 'User', accessRequest: 'User', evacuationCenter: 'Evacuation' }
const formatLogTime = (value) => {
  const seconds = value?._seconds ?? value?.seconds
  if (seconds) return new Date(seconds * 1000).toLocaleString()
  return 'Recently'
}
const formatActionLabel = (action) => String(action || '').split('_').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
const roleFromBackendLog = { LGU_ADMIN: 'Admin', BARANGAY_OFFICIAL: 'Responder', RESIDENT: 'Resident' }
const transformLog = (item) => {
  if (Array.isArray(item)) return item
  return [
    formatLogTime(item.timestamp),
    item.actorName || 'Unknown',
    roleFromBackendLog[item.actorRole] || 'Admin',
    categoryFromTargetType[item.targetType] || 'System',
    formatActionLabel(item.action),
    item.details ? JSON.stringify(item.details) : '',
    'N/A',
  ]
}
const { data: logsBackendData } = useDatabaseResource('audit-logs', placeholderLogs)
const logs = (Array.isArray(logsBackendData) ? logsBackendData : placeholderLogs).map(transformLog)
  const rows = filterAuditLogs(logs, query, category, role)
  const { totalPages, currentPage, firstItem, pageItems: pageLogs, showPagination } = paginateItems(rows, page, PAGE_SIZE)
  const exportCsv = () => {
    const headings = ['Timestamp', 'User', 'Role', 'Category', 'Action', 'Details', 'IP Address']
    const csv = [headings, ...rows].map(row => row.join(',')).join(String.fromCharCode(10))
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'audit-logs.csv'
    link.click()
    URL.revokeObjectURL(url)
  }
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
      <label className='search-bar'><img src={search} alt='' /><input type='search' placeholder='Search reports, alerts, users, locations...' /></label>
      <div className='header-right'>
        <button className={`emergency emergency-toggle${isEmergencyActive ? ' is-active' : ''}`} type='button' onClick={() => setIsEmergencyActive((current) => !current)}><img src={warning} alt='' /><span><b>{isEmergencyActive ? 'Deactivate Emergency' : 'Activate Emergency'}</b><small>Mobile App Mode</small></span></button>
        <Notification><button className='notification' type='button'><img src={bell} alt='' /><i>2</i></button></Notification>
        <Profile_Overlay onLogout={() => navigate('/Login')}><img className='avatar' src={user} alt='Admin User' /><span className='admin'><b>Admin User</b><small>System Administrator</small></span></Profile_Overlay>
      </div>
    </header>
    <main className='al-main'>
    <section className='al-heading'>
      <div><h1>Audit Logs</h1><p>Full activity trail for all users and system actions</p></div>
      <button type='button' className='al-export' onClick={exportCsv}><Glyph type='download' />Export CSV</button>
    </section>
    <section className='al-summary'>
      <article className='actions'><i><Glyph /></i><p>Total Actions</p><b>15</b></article>
      <article className='admins'><i><Glyph type='User' /></i><p>Admin Actions</p><b>8</b></article>
      <article className='alerts'><i><Glyph type='Alert' /></i><p>Alerts Sent</p><b>3</b></article>
      <article className='reports'><i><Glyph type='System' /></i><p>Reports Actioned</p><b>5</b></article>
    </section>
    <section className='al-directory'>
      <div className='al-controls'>
        <label><Glyph type='search' /><input value={query} onChange={event => { setQuery(event.target.value); setPage(1) }} placeholder='Search by user, action, or details...' /></label>
        <Glyph type='filter' />
        <select value={category} onChange={event => { setCategory(event.target.value); setPage(1) }}>
          <option>All Categories</option><option>Alert</option><option>Report</option><option>Evacuation</option><option>User</option><option>Map</option><option>System</option>
        </select>
        <select value={role} onChange={event => { setRole(event.target.value); setPage(1) }}>
          <option>All Roles</option><option>Admin</option><option>Responder</option><option>Resident</option>
        </select>
      </div>
      <div className='al-scroll'><table>
        <thead><tr><th>Timestamp</th><th>User</th><th>Category</th><th>Action</th><th>Details</th><th>IP Address</th></tr></thead>
        <tbody>{pageLogs.map(([time, name, userRole, type, action, details, ip], index) => <tr key={time + action + index}>
          <td>{time}</td>
          <td><div className='al-person'><b>{name}</b><em className={userRole.toLowerCase()}><Glyph type='person' />{userRole}</em></div></td>
          <td><span className={'al-category-chip ' + type.toLowerCase()}><Glyph type={type} />{type}</span></td>
          <td className='al-action-cell'>{action}</td><td title={details}>{details}</td><td>{ip}</td>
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
