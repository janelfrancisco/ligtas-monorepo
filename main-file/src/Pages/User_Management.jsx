import { timestamp } from '../data/monitoring.js'
import { sortRows, downloadCsv } from '../data/table.js'
import '../Components/FunctionalData.css'
import React, { useMemo, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import '../Components/Dashboard.css'
import '../Components/User_Management.css'
import Profile_Overlay from './Profile_Overlay.jsx'
import Notification from './Notification.jsx'
import shield from '../Components/Assets/shield.png'
import layout from '../Components/Assets/layoutfluid.png'
import map from '../Components/Assets/map.png'
import document from '../Components/Assets/document.png'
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
import Add_User from './Add_User.jsx'
import UserDetail_Window from './UserDetail_Window.jsx'
import Resident_window from './Resident_window.jsx'
import { filterUsers, paginateUsers } from '../Functions/User_Management.js'
import { formatUserDetail } from '../Functions/UserDetail_Window.js'
import { residentWindowDetails } from '../Functions/Resident_window.js'
import { useDatabaseResource } from '../data/useDatabaseResource.js'
import { useEmergencyMode } from '../api/useEmergencyMode.js'

const menu = [[layout, 'Dashboard', '/Dashboard'], [map, 'Map Monitoring', '/Map_Monitoring'], [document, 'Reports Management', '/Reports_Management'], [stats, 'Reports & Analytics', '/Reports_Analytics'], [bell, 'Alerts Management', '/Alerts_Management'], [apartment, 'Evacuation Centers', '/Evacuation_Centers'], [users, 'User Management', '/User_Management'], [clipboard, 'Audit Logs', '/Audit_Logs']]
const PAGE_SIZE = 10
const people = []

const PeopleIcon = () => <svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3" /><path d="M3.5 19c0-3 2.3-5 5.5-5s5.5 2 5.5 5M16.5 5.5a2.5 2.5 0 0 1 0 5M17 14c2.2.2 3.7 1.8 3.7 4.2" /></svg>
const ShieldIcon = () => <svg viewBox="0 0 24 24"><path d="M12 3.5 18 6v5.2c0 4-2.4 7.5-6 9.3-3.6-1.8-6-5.3-6-9.3V6l6-2.5ZM9.4 12l1.7 1.7 3.6-3.7" /></svg>
const SearchIcon = () => <svg viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="5.7" /><path d="m15.2 15.2 4 4" /></svg>
const EyeIcon = () => <svg viewBox="0 0 24 24"><path d="M2.8 12s3.2-5 9.2-5 9.2 5 9.2 5-3.2 5-9.2 5-9.2-5-9.2-5Z" /><circle cx="12" cy="12" r="2.1" /></svg>
const EditIcon = () => <svg viewBox="0 0 24 24"><path d="m4 16.8-.7 3.9 3.9-.7L18.4 8.8l-3.2-3.2L4 16.8ZM13.8 7l3.2 3.2" /></svg>
const TrashIcon = () => <svg viewBox="0 0 24 24"><path d="M5.5 7.5h13M9 7.5V5.7h6v1.8M7.5 7.5l.7 11h7.6l.7-11M10 11v4M14 11v4" /></svg>

export default function User_Management() {
  const navigate = useNavigate()
  const { isEmergencyActive, toggleEmergency: setIsEmergencyActive } = useEmergencyMode()
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('All Roles')
  const [status, setStatus] = useState('All Status')
  const [isAddUserOpen, setIsAddUserOpen] = useState(false)
  const roleFromBackend = { LGU_ADMIN: 'Admin', BARANGAY_OFFICIAL: 'Responder', RESIDENT: 'Resident' }
const transformUser = (item) => {
  if (Array.isArray(item)) return item
  const role = roleFromBackend[item.role] || 'Resident'
  return [item.name || item.displayName || 'Unnamed', item.email || '', role, item.barangayId || 'Not assigned', item.disabled ? 'Inactive' : 'Active', timestamp(item.lastActiveAt || item.lastLoginAt), item.id || item.email || 'user']
}
const { data: userBackendData, request: saveUser, refresh: refreshUsers, loading, error } = useDatabaseResource('users', people)
const userDirectory = (Array.isArray(userBackendData) ? userBackendData : people).map(transformUser)
  const [detailWindow, setDetailWindow] = useState(null)
  const [residentWindow, setResidentWindow] = useState(null)
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState({ column: 0, direction: 'asc' })
  const results = useMemo(() => sortRows(filterUsers(userDirectory, query, role, status), sort.column, sort.direction), [userDirectory, query, role, status, sort])
  const sortBy = column => { setSort(current => ({column, direction: current.column === column && current.direction === 'asc' ? 'desc' : 'asc'})); setPage(1) }
  const headings = ['Name', 'Email', 'Role', 'Location', 'Status', 'Last Active']
  const exportUsers = () => downloadCsv('users.csv', [headings, ...results.map(row => row.slice(0, 6))])
  const { totalPages, currentPage, firstItem, pageUsers, showPagination } = paginateUsers(results, page, PAGE_SIZE)
  const openDetailWindow = (mode, row) => setDetailWindow({ mode, person: formatUserDetail(row) })
  const closeDetailWindow = () => setDetailWindow(null)
  const addUser = async (values) => {
  const backendRole = values.role === 'Emergency Responder' || values.role === 'DRRM Officer' ? 'BARANGAY_OFFICIAL' : 'LGU_ADMIN'
  await saveUser('', { method: 'POST', body: { email: values.email, name: values.name, role: backendRole, barangayId: values.location || null, password: values.password || 'TempPassword123!' } })
  await refreshUsers()
}
  const saveUserDetail = async updatedUser => {
  await saveUser('/' + encodeURIComponent(detailWindow.person.email), { method: 'PATCH', body: { name: updatedUser.name || updatedUser[0] } })
  await refreshUsers()
  closeDetailWindow()
}
const deleteUserDetail = async () => {
  await saveUser('/' + encodeURIComponent(detailWindow.person.email), { method: 'DELETE' })
  await refreshUsers()
  closeDetailWindow()
}
  const openResidentWindow = row => setResidentWindow(residentWindowDetails(row))

  return <div className="user-management-page">
    <aside className="sidebar"><div><NavLink className="brand" to="/Dashboard"><span><img src={shield} alt="" /></span><div><h2>LigTAS</h2><p>Admin Panel</p></div></NavLink><nav className="nav-menu"><ul>{menu.map(([icon, label, path]) => <li key={label}><NavLink to={path}><img src={icon} alt="" /><span>{label}</span></NavLink></li>)}</ul></nav></div><div className="sidebar-footer"><NavLink to="/Support"><img src={help} alt="" />Support</NavLink><NavLink to="/Settings"><img src={settings} alt="" />Settings</NavLink><button type="button" onClick={() => navigate('/Login')}><img src={exit} alt="" />Logout</button></div></aside>
    <header className="header"><label className="search-bar"><img src={search} alt="" /><input type="search" placeholder="Search users..." value={query} onChange={event => { setQuery(event.target.value); setPage(1) }} /></label><div className="header-right"><button className={`emergency emergency-toggle${isEmergencyActive ? ' is-active' : ''}`} type="button" onClick={() => setIsEmergencyActive((current) => !current)}><img src={warning} alt="" /><span><b>{isEmergencyActive ? 'Deactivate Emergency' : 'Activate Emergency'}</b><small>Mobile App Mode</small></span></button><Notification><button className="notification" type="button" aria-label="2 unread notifications"><img src={bell} alt="" /><i>2</i></button></Notification><Profile_Overlay onLogout={() => navigate('/Login')}><img className="avatar" src={user} alt="Admin User" /><span className="admin"><b>Admin User</b><small>System Administrator</small></span></Profile_Overlay></div></header>
    <main className="um-main">
      <section className="um-heading"><div><h1>User Management</h1><p>Manage system administrators and responders. Residents are read-only.</p></div><button type="button" className="um-add" onClick={() => setIsAddUserOpen(true)}><span>+</span> Add New User</button></section>
      <section className="um-summary"><article className="blue"><i><PeopleIcon /></i><p>Total Users</p><b>{userDirectory.length}</b></article><article className="purple"><i><ShieldIcon /></i><p>Administrators</p><b>{userDirectory.filter(row => row[2] === 'Admin').length}</b></article><article className="green"><i><PeopleIcon /></i><p>Residents</p><b>{userDirectory.filter(row => row[2] === 'Resident').length}</b></article><article className="teal"><i><PeopleIcon /></i><p>Responders</p><b>{userDirectory.filter(row => row[2] === 'Responder').length}</b></article></section>
      <div className="um-notice"><ShieldIcon /><span><b>Resident accounts</b> are managed by the mobile app. They can only be viewed here &mdash; not edited or deleted.</span></div>
      {error && <p className="data-error" role="alert">{error.message}</p>}<div className="data-toolbar"><button onClick={refreshUsers} disabled={loading}>{loading ? 'Loading…' : 'Refresh users'}</button><button onClick={exportUsers} disabled={!results.length}>Export filtered CSV</button></div><section className="um-directory"><div className="um-controls"><label><SearchIcon /><input value={query} onChange={event => { setQuery(event.target.value); setPage(1) }} placeholder="Search by name, email, or location..." /></label><select value={role} onChange={event => { setRole(event.target.value); setPage(1) }}><option>All Roles</option><option>Admin</option><option>Resident</option><option>Responder</option></select><select value={status} onChange={event => { setStatus(event.target.value); setPage(1) }}><option>All Status</option><option>Active</option><option>Inactive</option></select></div><div className="um-scroll"><table><colgroup><col className="um-col-name" /><col className="um-col-email" /><col className="um-col-role" /><col className="um-col-location" /><col className="um-col-status" /><col className="um-col-active" /><col className="um-col-actions" /></colgroup><thead><tr>{headings.map((heading, column) => <th key={heading} aria-sort={sort.column === column ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'}><button className="sort-button" onClick={() => sortBy(column)}>{heading} {sort.column === column ? (sort.direction === 'asc' ? '↑' : '↓') : '↕'}</button></th>)}<th>Actions</th></tr></thead><tbody>{pageUsers.map(([name, email, userRole, location, userStatus, lastActive, avatar], index) => <tr key={email + index}><td><div className="um-person"><i className={avatar}>{name.split(' ').map(part => part[0]).join('').slice(0, 2)}</i><span><b>{name}</b>{userRole === 'Resident' && <small>View only</small>}</span></div></td><td>{email}</td><td><em className={'role ' + (userRole === 'Admin' ? 'administrator' : userRole.toLowerCase())}>{userRole}</em></td><td>{location}</td><td><em className={'status ' + userStatus.toLowerCase()}>{userStatus}</em></td><td>{lastActive}</td><td><div className="um-actions"><button type="button" aria-label={'View ' + name} onClick={() => userRole === 'Resident' ? openResidentWindow([name, email, userRole, location, userStatus, lastActive, avatar]) : openDetailWindow('view', [name, email, userRole, location, userStatus, lastActive, avatar])}><EyeIcon /></button>{userRole !== 'Resident' && <><button type="button" className="edit" aria-label={'Edit ' + name} onClick={() => openDetailWindow('edit', [name, email, userRole, location, userStatus, lastActive, avatar])}><EditIcon /></button><button type="button" className="delete" aria-label={'Delete ' + name} onClick={() => openDetailWindow('delete', [name, email, userRole, location, userStatus, lastActive, avatar])}><TrashIcon /></button></>}</div></td></tr>)}</tbody></table>{!results.length && <p className="um-empty">No users match your search and filters.</p>}</div><footer><span>Showing {results.length ? firstItem + 1 : 0}-{Math.min(firstItem + PAGE_SIZE, results.length)} of {results.length} users</span>{showPagination && <nav className="um-pagination" aria-label="User pages"><button type="button" onClick={() => setPage(currentPage - 1)} disabled={currentPage === 1}>Previous</button>{Array.from({ length: totalPages }, (_, index) => <button type="button" key={index + 1} className={currentPage === index + 1 ? "active" : ""} onClick={() => setPage(index + 1)}>{index + 1}</button>)}<button type="button" onClick={() => setPage(currentPage + 1)} disabled={currentPage === totalPages}>Next</button></nav>}</footer></section>
    </main>
    {isAddUserOpen && <Add_User onClose={() => setIsAddUserOpen(false)} onSubmit={addUser} />}
    {detailWindow && <UserDetail_Window mode={detailWindow.mode} person={detailWindow.person} onClose={closeDetailWindow} onModeChange={mode => setDetailWindow(current => ({ ...current, mode }))} onSave={saveUserDetail} onDelete={deleteUserDetail} />}
    {residentWindow && <Resident_window person={residentWindow} onClose={() => setResidentWindow(null)} />}
  </div>
}
