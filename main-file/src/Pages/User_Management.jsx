import RefreshButton from '../Components/RefreshButton';
import React, { useCallback, useMemo, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import '../Components/FunctionalData.css'
import '../Components/User_Management.css'
import Profile_Overlay from './Profile_Overlay.jsx'
import Notification from './Notification.jsx'
import GlobalSearch from '../Components/GlobalSearch.jsx'
import Add_User from './Add_User.jsx'
import UserDetail_Window from './UserDetail_Window.jsx'
import { formatUserDetail } from '../Functions/UserDetail_Window.js'
import { downloadCsv } from '../data/table.js'
import { formatBarangay } from '../data/barangays.js'
import { timestamp } from '../data/monitoring.js'
import { apiRequest, databasePaths, getSessionUser, setSessionUser } from '../api/client.js'
import { useDatabaseResource } from '../data/useDatabaseResource.js'
import { useEmergencyMode } from '../api/useEmergencyMode.js'
import { publishProfileUpdate } from '../data/profileResource.js'

import shield from '../Components/Assets/shield.png'
import layout from '../Components/Assets/layoutfluid.png'
import map from '../Components/Assets/map.png'
import document from '../Components/Assets/document.png'
import stats from '../Components/Assets/stats.png'
import bell from '../Components/Assets/bell.png'
import apartment from '../Components/Assets/apartment.png'
import usersIcon from '../Components/Assets/users.png'
import clipboard from '../Components/Assets/clipboard.png'
import help from '../Components/Assets/interrogation.png'
import settingsIcon from '../Components/Assets/settings.png'
import exit from '../Components/Assets/exit.png'
import warning from '../Components/Assets/warning.png'
import userIcon from '../Components/Assets/user.png'

const operationalNavItems = [
  [layout, 'Dashboard', '/Dashboard'],
  [map, 'Map Monitoring', '/Map_Monitoring'],
  [document, 'Reports Management', '/Reports_Management'],
  [stats, 'Reports & Analytics', '/Reports_Analytics'],
  [bell, 'Alerts Management', '/Alerts_Management'],
  [apartment, 'Evacuation Centers', '/Evacuation_Centers'],
  [usersIcon, 'User Management', '/User_Management'],
  [clipboard, 'Audit Logs', '/Audit_Logs'],
]
const userNavItem = [usersIcon, 'User Management', '/User_Management']
const emptyUsers = []
const emptyAccess = { canManage: false, canBootstrapSuperAdmin: false, visibleRoles: [] }
const roleLabels = {
  SUPER_ADMIN: 'Super Admin',
  LGU_ADMIN: 'LGU Admin',
  BARANGAY_OFFICIAL: 'Barangay Official',
}
const knownRoles = new Set(Object.keys(roleLabels))
const roleDescriptions = [
  ['Super Admin', 'Manages system accounts, permissions, and system settings.', 'super-admin'],
  ['LGU Admin', 'MDRRMO personnel responsible for flood monitoring, alerts, and evacuation centers.', 'lgu-admin'],
  ['Barangay Official', 'Uses the mobile app for report verification and evacuation-related tasks.', 'barangay-official'],
]
const pageSize = 10

const UserIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.1" /><path d="M5.5 19c.6-3 2.9-4.6 6.5-4.6s5.9 1.6 6.5 4.6" /></svg>
const ShieldIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 18.5 6v5.2c0 4.1-2.5 7.4-6.5 9.3-4-1.9-6.5-5.2-6.5-9.3V6L12 3.5Z" /></svg>
const SearchIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="5.7" /><path d="m15.2 15.2 4 4" /></svg>
const EyeIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.8 12s3.2-5 9.2-5 9.2 5 9.2 5-3.2 5-9.2 5-9.2-5-9.2-5Z" /><circle cx="12" cy="12" r="2.1" /></svg>
const EditIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16.8-.7 3.9 3.9-.7L18.4 8.8l-3.2-3.2L4 16.8ZM13.8 7l3.2 3.2" /></svg>
const TrashIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 7.5h13M9 7.5V5.7h6v1.8M7.5 7.5l.7 11h7.6l.7-11M10 11v4M14 11v4" /></svg>
const ShieldNoticeIcon = ({ className }) => <svg className={className} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 18.5 6v5.2c0 4.1-2.5 7.4-6.5 9.3-4-1.9-6.5-5.2-6.5-9.3V6L12 3.5Z" /><path d="m9.2 11.9 1.8 1.8 3.9-4" /></svg>

function displayTimestamp(value) {
  return timestamp(value)
}

function makeUserRow(account) {
  const role = roleLabels[account.role]
  const name = account.name || account.displayName || 'Unnamed account'
  const disabled = account.disabled === true
  const row = [
    name,
    account.email || 'No email recorded',
    role,
    account.role === 'BARANGAY_OFFICIAL' ? formatBarangay(account.barangayId) : 'Municipal',
    disabled ? 'Inactive' : 'Active',
    displayTimestamp(account.lastActiveAt || account.lastLoginAt),
    account.id,
    account.displayId || '',
  ]
  row.source = account
  return row
}

function initials(name) {
  return String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join('')
}

export default function User_Management() {
  const navigate = useNavigate()
  const sessionUser = getSessionUser()
  const isSuperAdmin = sessionUser?.role === 'SUPER_ADMIN'
  const loadAccounts = useCallback((path, options) => (
    isSuperAdmin ? apiRequest(path, options) : Promise.resolve(emptyUsers)
  ), [isSuperAdmin])
  const accessResource = useDatabaseResource('users/access', emptyAccess)
  const usersResource = useDatabaseResource(databasePaths.users, emptyUsers, loadAccounts)
  const { isEmergencyActive, toggleEmergency: setIsEmergencyActive } = useEmergencyMode()
  const [showAdd, setShowAdd] = useState(false)
  const [detail, setDetail] = useState(null)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('All Roles')
  const [statusFilter, setStatusFilter] = useState('All Status')
  const [sort, setSort] = useState({ key: 0, direction: 'asc' })
  const [page, setPage] = useState(1)
  const [notice, setNotice] = useState('')
  const access = accessResource.data || emptyAccess
  const canManage = isSuperAdmin && access.canManage === true
  const canBootstrap = !isSuperAdmin && access.canBootstrapSuperAdmin === true
  const canCreate = canManage || canBootstrap
  const navItems = isSuperAdmin ? [userNavItem] : operationalNavItems
  const rawAccounts = Array.isArray(usersResource.data) ? usersResource.data : emptyUsers

  const staffAccounts = useMemo(
    () => rawAccounts.filter(account => knownRoles.has(String(account.role || '').toUpperCase())),
    [rawAccounts],
  )
  const rows = useMemo(() => staffAccounts.map(makeUserRow), [staffAccounts])
  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase()
    return rows.filter(row => {
      const matchesQuery = !query || row.slice(0, 6).join(' ').toLowerCase().includes(query) || String(row[6]).toLowerCase().includes(query) || String(row[7]).toLowerCase().includes(query)
      return matchesQuery
        && (roleFilter === 'All Roles' || row[2] === roleFilter)
        && (statusFilter === 'All Status' || row[4] === statusFilter)
    }).sort((a, b) => {
      const left = String(a[sort.key] ?? '').toLowerCase()
      const right = String(b[sort.key] ?? '').toLowerCase()
      return left.localeCompare(right, undefined, { numeric: true }) * (sort.direction === 'asc' ? 1 : -1)
    })
  }, [rows, search, roleFilter, statusFilter, sort])
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const pageRows = filteredRows.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const countFor = role => staffAccounts.filter(account => account.role === role).length
  const summary = [
    { label: 'Staff Accounts', count: staffAccounts.length, color: 'blue', icon: <UserIcon /> },
    { label: 'Super Admins', count: countFor('SUPER_ADMIN'), color: 'purple', icon: <ShieldIcon /> },
    { label: 'LGU Admins', count: countFor('LGU_ADMIN'), color: 'green', icon: <ShieldIcon /> },
    { label: 'Barangay Officials', count: countFor('BARANGAY_OFFICIAL'), color: 'teal', icon: <UserIcon /> },
  ]

  const refresh = async () => {
    await Promise.all([accessResource.refresh(), usersResource.refresh()])
  }
  const submitNewUser = async values => {
    const role = String(values.role || '')
    if (canBootstrap && role !== 'SUPER_ADMIN') throw new Error('The first account must be a Super Admin.')
    if (role === 'BARANGAY_OFFICIAL' && !values.location) throw new Error('Choose the official’s barangay.')
    await usersResource.request('', {
      method: 'POST',
      body: {
        name: String(values.name || '').trim(),
        email: String(values.email || '').trim(),
        phone: String(values.phone || '').trim(),
        photoURL: values.photoURL || undefined,
        password: values.password,
        role,
        barangayId: role === 'BARANGAY_OFFICIAL' ? values.location : null,
        disabled: values.status === 'Inactive',
      },
    })
    setNotice(role === 'SUPER_ADMIN' ? 'Super Admin account created.' : 'Staff account created.')
    setPage(1)
    await refresh()
  }
  const saveUser = async updated => {
    const saved = await usersResource.request('/' + encodeURIComponent(updated.id), {
      method: 'PATCH',
      body: {
        name: updated.name,
        email: updated.email,
        phone: updated.phone,
        photoURL: updated.photoURL,
        role: updated.backendRole,
        barangayId: updated.backendRole === 'BARANGAY_OFFICIAL' ? updated.barangayId : null,
        disabled: updated.status === 'Inactive',
      },
    })
    if (updated.id === sessionUser?.id && saved) {
      setSessionUser({ ...sessionUser, ...saved })
      publishProfileUpdate(saved)
    }
    setNotice('Account changes saved.')
    setDetail(null)
    await refresh()
  }
  const deleteUser = async () => {
    if (!detail?.id) return
    await usersResource.request('/' + encodeURIComponent(detail.id), { method: 'DELETE' })
    setNotice('Staff account deleted.')
    setDetail(null)
    await refresh()
  }
  const exportRows = () => downloadCsv('ligtas-staff-accounts.csv', [
    ['User ID', 'Name', 'Email', 'Role', 'Barangay', 'Status', 'Last active'],
    ...filteredRows.map(row => [row[7] || row[6], ...row.slice(0, 6)]),
  ])
  const changeSort = key => setSort(current => ({
    key,
    direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc',
  }))
  const sortLabel = key => (sort.key === key ? (sort.direction === 'asc' ? ' ↑' : ' ↓') : ' ↕')

  return (
    <div className="user-management-page">
      <aside className="rm-sidebar">
        <div>
          <NavLink className="rm-brand" to={isSuperAdmin ? '/User_Management' : '/Dashboard'} aria-label="LigTAS Admin Panel home"><span><img src={shield} alt="" /></span><div><h1>LigTAS</h1><p>Admin Panel</p></div></NavLink>
          <nav className="rm-nav" aria-label="Main navigation"><ul>{navItems.map(([icon, label, href]) => <li key={label}><NavLink to={href}><img src={icon} alt="" /><span>{label}</span></NavLink></li>)}</ul></nav>
        </div>
        <div className="rm-sidebar-footer">
          {!isSuperAdmin && <NavLink to="/Support"><img src={help} alt="" /><span>Support</span></NavLink>}
          <NavLink to="/Settings"><img src={settingsIcon} alt="" /><span>Settings</span></NavLink>
          <button type="button" onClick={() => navigate('/Login')}><img src={exit} alt="" /><span>Logout</span></button>
        </div>
      </aside>

      <header className="rm-header">
        <GlobalSearch className="rm-global-search" />
        <div className="rm-header-actions">
          {!isSuperAdmin && <button type="button" className={'rm-emergency emergency-toggle' + (isEmergencyActive ? ' is-active' : '')} onClick={() => setIsEmergencyActive(current => !current)}><img src={warning} alt="" /><span><b>{isEmergencyActive ? 'Deactivate Emergency' : 'Activate Emergency'}</b><small>Mobile App Mode</small></span></button>}
          <Notification><button type="button" className="rm-notification" aria-label="Open notifications"><img src={bell} alt="" /></button></Notification>
          <Profile_Overlay onLogout={() => navigate('/Login')}><img src={userIcon} alt="" className="rm-avatar" /><span className="rm-user"><b>Account</b><small>{isSuperAdmin ? 'Super Admin' : 'LGU Admin'}</small></span></Profile_Overlay>
        </div>
      </header>

      <main className="um-main">
        <section className="um-heading">
          <div><h1>User Management</h1><p>Manage staff accounts and system access. Resident accounts remain in the resident app and are not shown here.</p></div>
          {canCreate && <button type="button" className="um-add" onClick={() => setShowAdd(true)}><span>＋</span>{canBootstrap ? 'Create Super Admin' : 'Add Staff Account'}</button>}
        </section>

        {isSuperAdmin && <section className="um-role-guide" aria-label="Account role responsibilities">
          {roleDescriptions.map(([title, description, roleClass]) => <article className={'um-role-guide-card ' + roleClass} key={title}><b>{title}</b><p>{description}</p></article>)}
        </section>}

        {canManage && <section className="um-summary">{summary.map(card => <article className={card.color} key={card.label}><i>{card.icon}</i><p>{card.label}</p><b>{card.count}</b></article>)}</section>}

        {notice && <div className="um-feedback" role="status"><ShieldNoticeIcon />{notice}<button type="button" onClick={() => setNotice('')} aria-label="Dismiss message">×</button></div>}

        {accessResource.loading && <div className="um-state">Checking account permissions…</div>}
        {!accessResource.loading && accessResource.error && <div className="um-state um-state-error" role="alert">{accessResource.error.message || 'Unable to check account permissions.'}</div>}

        {!accessResource.loading && !accessResource.error && !canManage && !canBootstrap && <section className="um-access-card">
          <ShieldNoticeIcon />
          <div><h2>Super Admin access required</h2><p>Only the Super Admin can view, create, update, or remove staff accounts. Resident profiles remain in the mobile system and are not shown here.</p></div>
        </section>}

        {!accessResource.loading && !accessResource.error && canBootstrap && <section className="um-access-card um-bootstrap-card">
          <ShieldNoticeIcon />
          <div><h2>Set up the first Super Admin</h2><p>No active Super Admin is registered yet. Create the initial Super Admin account to manage staff accounts and system access. Residents are not affected.</p></div>
          <button type="button" className="um-add" onClick={() => setShowAdd(true)}>Create Super Admin</button>
        </section>}

        {canManage && <section className="um-directory">
          <div className="um-directory-top"><p><ShieldNoticeIcon className="um-directory-shield" />Staff account directory <span>Residents are managed in the mobile app and do not appear here.</span></p><div><RefreshButton label="Refresh accounts" loading={accessResource.loading || usersResource.loading} onClick={refresh} /><button type="button" onClick={exportRows} disabled={!filteredRows.length}>Export CSV</button></div></div>
          {usersResource.error && <p className="data-error" role="alert">{usersResource.error.message || 'Unable to load staff accounts.'}</p>}
          <div className="um-controls">
            <label><SearchIcon /><input type="search" value={search} onChange={event => { setSearch(event.target.value); setPage(1) }} placeholder="Search by name, email, barangay, or account ID…" /></label>
            <select aria-label="Filter by role" value={roleFilter} onChange={event => { setRoleFilter(event.target.value); setPage(1) }}><option>All Roles</option><option>Super Admin</option><option>LGU Admin</option><option>Barangay Official</option></select>
            <select aria-label="Filter by status" value={statusFilter} onChange={event => { setStatusFilter(event.target.value); setPage(1) }}><option>All Status</option><option>Active</option><option>Inactive</option></select>
          </div>
          <div className="um-scroll"><table><thead><tr>
            {[['Name', 0], ['Email', 1], ['Role', 2], ['Barangay', 3], ['Status', 4], ['Last Active', 5]].map(([title, key]) => <th key={title}><button type="button" onClick={() => changeSort(key)}>{title}{sortLabel(key)}</button></th>)}
            <th>Actions</th>
          </tr></thead><tbody>
            {pageRows.map(row => {
              const person = formatUserDetail(row)
              const roleClass = person.backendRole.toLowerCase().replaceAll('_', '-')
              return <tr key={person.id}>
                <td><div className="um-person"><i>{person.photoURL ? <img src={person.photoURL} alt={person.name + ' profile'} /> : initials(person.name)}</i><span><b data-no-translate>{person.name}</b><small data-no-translate>{person.displayId || person.id}</small></span></div></td>
                <td data-no-translate>{person.email}</td>
                <td><em className={'role ' + roleClass}>{person.role}</em></td>
                <td data-no-translate>{person.location}</td>
                <td><em className={'status ' + person.status.toLowerCase()}>{person.status}</em></td>
                <td data-no-translate>{person.lastActive}</td>
                <td><div className="um-actions">
                  <button type="button" aria-label={'View ' + person.name} title="View account" onClick={() => setDetail({ mode: 'view', person })}><EyeIcon /></button>
                  <button type="button" className="edit" aria-label={'Edit ' + person.name} title="Edit account" onClick={() => setDetail({ mode: 'edit', person })}><EditIcon /></button>
                  <button type="button" className="delete" aria-label={'Delete ' + person.name} title="Delete account" onClick={() => setDetail({ mode: 'delete', person })}><TrashIcon /></button>
                </div></td>
              </tr>
            })}
          </tbody></table></div>
          {!usersResource.loading && !usersResource.error && pageRows.length === 0 && <div className="um-empty">No staff accounts match the selected filters.</div>}
          <footer className="um-pagination"><span>Showing {filteredRows.length ? (currentPage - 1) * pageSize + 1 : 0}–{Math.min(currentPage * pageSize, filteredRows.length)} of {filteredRows.length} staff accounts</span><div><button type="button" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Previous</button><span>Page {currentPage} of {totalPages}</span><button type="button" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>Next</button></div></footer>
        </section>}
      </main>

      {showAdd && <Add_User onClose={() => setShowAdd(false)} onSubmit={submitNewUser} allowedRoles={canBootstrap ? ['SUPER_ADMIN'] : ['SUPER_ADMIN', 'LGU_ADMIN', 'BARANGAY_OFFICIAL']} />}
      {detail && <UserDetail_Window
        key={detail.person.id + detail.mode}
        mode={detail.mode}
        person={detail.person}
        canManage={canManage}
        currentUserId={sessionUser?.id}
        onClose={() => setDetail(null)}
        onModeChange={mode => setDetail(current => ({ ...current, mode }))}
        onSave={saveUser}
        onDelete={deleteUser}
      />}
    </div>
  )
}
