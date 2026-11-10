import RefreshButton from '../Components/RefreshButton';
import React, { useCallback, useMemo, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import '../Components/FunctionalData.css'
import '../Components/User_Management.css'
import '../Components/User_Management_Directory.css'
import Profile_Overlay from './Profile_Overlay.jsx'
import Notification from './Notification.jsx'
import GlobalSearch from '../Components/GlobalSearch.jsx'
import Add_User from './Add_User.jsx'
import UserDetail_Window from './UserDetail_Window.jsx'
import ResidentWindow from './Resident_window.jsx'
import { formatUserDetail } from '../Functions/UserDetail_Window.js'
import AccountIdValue from '../Components/AccountIdValue.jsx'
import '../Components/AccountIdValue.css'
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
const emptyUsers = []
const emptyAccess = { canView: false, canManage: false, visibleRoles: [] }
const roleLabels = {
  SUPER_ADMIN: 'Super Admin',
  LGU_ADMIN: 'LGU Admin',
  BARANGAY_OFFICIAL: 'Barangay Official',
  RESIDENT: 'Resident',
}
const knownRoles = new Set(['SUPER_ADMIN', 'LGU_ADMIN', 'BARANGAY_OFFICIAL'])
const accountTabs = [['lgu', 'LGU Administrators'], ['bo', 'Barangay Officials (BO)'], ['residents', 'Residents']]
const initialTabState = () => ({ search: '', roleFilter: 'All Roles', statusFilter: 'All Status', barangayFilter: '', sort: { key: 0, direction: 'asc' }, page: 1 })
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
    ['BARANGAY_OFFICIAL', 'RESIDENT'].includes(account.role) ? formatBarangay(account.barangayId) : 'Municipal',
    disabled ? 'Inactive' : 'Active',
    displayTimestamp(account.lastActiveAt),
    account.id,
    account.displayId || '',
    displayTimestamp(account.lastLoginAt),
    account.phone || account.phoneNumber || 'Not recorded',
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
  const loadAccounts = useCallback((path, options) => apiRequest(path, options), [])
  const accessResource = useDatabaseResource('users/access', emptyAccess)
  const usersResource = useDatabaseResource(databasePaths.users, emptyUsers, loadAccounts)
  const { isEmergencyActive, toggleEmergency: setIsEmergencyActive } = useEmergencyMode()
  const [showAdd, setShowAdd] = useState(false)
  const [detail, setDetail] = useState(null)
  const [activeTab, setActiveTab] = useState('lgu')
  const [tabStates, setTabStates] = useState(() => Object.fromEntries(accountTabs.map(([id]) => [id, initialTabState()])))
  const { search, roleFilter, statusFilter, barangayFilter, sort, page } = tabStates[activeTab]
  const updateTab = (key, value) => setTabStates(current => ({ ...current, [activeTab]: { ...current[activeTab], [key]: typeof value === 'function' ? value(current[activeTab][key]) : value } }))
  const setSearch = value => updateTab('search', value)
  const setRoleFilter = value => updateTab('roleFilter', value)
  const setStatusFilter = value => updateTab('statusFilter', value)
  const setSort = value => updateTab('sort', value)
  const setPage = value => updateTab('page', value)
  const residentTab = activeTab === 'residents'
  const [notice, setNotice] = useState('')
  const access = accessResource.data || emptyAccess
  const canManage = isSuperAdmin && access.canManage === true
  const canView = access.canView === true
  const canCreate = canManage
  const navItems = operationalNavItems
  const rawAccounts = Array.isArray(usersResource.data) ? usersResource.data : emptyUsers

  const staffAccounts = useMemo(
    () => rawAccounts.filter(account => knownRoles.has(String(account.role || '').toUpperCase())),
    [rawAccounts],
  )
  const residentAccounts = useMemo(() => rawAccounts.filter(account => account.role === 'RESIDENT'), [rawAccounts])
  const rows = useMemo(() => {
    const accounts = activeTab === 'lgu' ? staffAccounts.filter(account => ['SUPER_ADMIN', 'LGU_ADMIN'].includes(account.role)) : activeTab === 'bo' ? staffAccounts.filter(account => account.role === 'BARANGAY_OFFICIAL') : residentAccounts
    return accounts.map(makeUserRow)
  }, [activeTab, staffAccounts, residentAccounts])
  const barangayFilters = [...new Set(rows.map(row => row[3]))].sort()
  const tabLabel = accountTabs.find(([id]) => id === activeTab)[1]
  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase()
    return rows.filter(row => {
      const matchesQuery = !query || [...row.slice(0, 6), row.source?.phone || row.source?.phoneNumber || ''].join(' ').toLowerCase().includes(query) || String(row[6]).toLowerCase().includes(query) || String(row[7]).toLowerCase().includes(query)
      return matchesQuery
        && (roleFilter === 'All Roles' || row[2] === roleFilter)
        && (statusFilter === 'All Status' || row[4] === statusFilter)
        && (!barangayFilter || row[3] === barangayFilter)
    }).sort((a, b) => {
      const left = String(a[sort.key] ?? '').toLowerCase()
      const right = String(b[sort.key] ?? '').toLowerCase()
      return left.localeCompare(right, undefined, { numeric: true }) * (sort.direction === 'asc' ? 1 : -1)
    })
  }, [rows, search, roleFilter, statusFilter, barangayFilter, sort])
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const pageRows = filteredRows.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const countFor = role => staffAccounts.filter(account => account.role === role).length
  const summary = [
    { label: 'LGU Administrators', count: countFor('SUPER_ADMIN') + countFor('LGU_ADMIN'), color: 'blue', icon: <ShieldIcon /> },
    { label: 'Barangay Officials', count: countFor('BARANGAY_OFFICIAL'), color: 'teal', icon: <UserIcon /> },
    { label: 'Residents', count: residentAccounts.length, color: 'green', icon: <UserIcon /> },
  ]

  const refresh = async () => {
    await Promise.all([accessResource.refresh(), usersResource.refresh()])
  }
  const submitNewUser = async values => {
    const role = String(values.role || '')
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
    const userId = detail?.person?.id
    if (!userId) return
    await usersResource.request('/' + encodeURIComponent(userId), { method: 'DELETE' })
    setNotice('Staff account deleted.')
    setDetail(null)
    await refresh()
  }
  const requestPasswordReset = async person => {
    await usersResource.request('/' + encodeURIComponent(person.id) + '/password-reset', { method: 'POST' })
    setNotice(`Password reset instructions sent to ${person.email}.`)
  }
  const exportRows = () => downloadCsv(residentTab ? 'ligtas-residents.csv' : 'ligtas-staff-accounts.csv', residentTab ? [
    ['Name', 'Email', 'Account ID', 'Barangay', 'Contact Number', 'Account Status', 'Last Active', 'Last Login'],
    ...filteredRows.map(row => [row[0], row[1], row[7] || row[6], row[3], row[9], row[4], row[5], row[8]]),
  ] : [
    ['Account ID', 'Name', 'Email', 'Role', 'Barangay', 'Status', 'Last active', 'Last login'],
    ...filteredRows.map(row => [row[7] || row[6], ...row.slice(0, 6), row[8]]),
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
          <NavLink className="rm-brand" to="/Dashboard" aria-label="LigTAS Admin Panel home"><span><img src={shield} alt="" /></span><div><h1>LigTAS</h1><p>Admin Panel</p></div></NavLink>
          <nav className="rm-nav" aria-label="Main navigation"><ul>{navItems.map(([icon, label, href]) => <li key={label}><NavLink to={href}><img src={icon} alt="" /><span>{label}</span></NavLink></li>)}</ul></nav>
        </div>
        <div className="rm-sidebar-footer">
          <NavLink to="/Support"><img src={help} alt="" /><span>Support</span></NavLink>
          <NavLink to="/Settings"><img src={settingsIcon} alt="" /><span>Settings</span></NavLink>
          <button type="button" onClick={() => navigate('/Login')}><img src={exit} alt="" /><span>Logout</span></button>
        </div>
      </aside>

      <header className="rm-header">
        <GlobalSearch className="rm-global-search" />
        <div className="rm-header-actions">
          <button type="button" className={'rm-emergency emergency-toggle' + (isEmergencyActive ? ' is-active' : '')} onClick={() => setIsEmergencyActive(current => !current)}><img src={warning} alt="" /><span><b>{isEmergencyActive ? 'Deactivate Emergency' : 'Activate Emergency'}</b><small>Mobile App Mode</small></span></button>
          <Notification><button type="button" className="rm-notification" aria-label="Open notifications"><img src={bell} alt="" /></button></Notification>
          <Profile_Overlay onLogout={() => navigate('/Login')}><img src={userIcon} alt="" className="rm-avatar" /><span className="rm-user"><b>Account</b><small>{isSuperAdmin ? 'Super Admin' : 'LGU Admin'}</small></span></Profile_Overlay>
        </div>
      </header>

      <main className="um-main">
        <section className="um-heading">
          <div><h1>User Management</h1><p>Browse account directories and access details.</p></div>
          {canCreate && <button type="button" className="um-add" onClick={() => setShowAdd(true)}><span>＋</span>Add Staff Account</button>}
        </section>

        {isSuperAdmin && <section className="um-role-guide" aria-label="Account role responsibilities">
          {roleDescriptions.map(([title, description, roleClass]) => <article className={'um-role-guide-card ' + roleClass} key={title}><b>{title}</b><p>{description}</p></article>)}
        </section>}

        {canView && !usersResource.loading && !usersResource.error && <section className="um-summary" aria-label="Account totals">{summary.map(card => <article data-testid="user-summary-card" className={card.color} key={card.label}><i>{card.icon}</i><p>{card.label}</p><b>{card.count}</b></article>)}</section>}

        {notice && <div className="um-feedback" role="status"><ShieldNoticeIcon />{notice}<button type="button" onClick={() => setNotice('')} aria-label="Dismiss message">×</button></div>}

        {accessResource.loading && <div className="um-state">Checking account permissions…</div>}
        {!accessResource.loading && accessResource.error && <div className="um-state um-state-error" role="alert"><span>{accessResource.error.message || 'Unable to check account permissions.'}</span><button type="button" onClick={refresh}>Retry</button></div>}

        {!accessResource.loading && !accessResource.error && !canView && <section className="um-access-card">
          <ShieldNoticeIcon />
          <div><h2>Staff account access required</h2><p>Access is limited to Super Admins and LGU Admins.</p></div>
        </section>}

        {canView && <><div className="um-account-tabs" role="tablist" aria-label="Account types">{accountTabs.map(([id, label]) => <button key={id} id={'um-tab-' + id} type="button" role="tab" aria-selected={activeTab === id} aria-controls="um-account-panel" tabIndex={activeTab === id ? 0 : -1} onClick={() => setActiveTab(id)} onKeyDown={event => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
            event.preventDefault()
            const index = accountTabs.findIndex(([tab]) => tab === activeTab)
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? 2 : (index + (event.key === 'ArrowRight' ? 1 : -1) + 3) % 3
            setActiveTab(accountTabs[next][0]); event.currentTarget.parentElement.children[next].focus()
          }}>{label}</button>)}</div><section className="um-directory" id="um-account-panel" role="tabpanel" aria-labelledby={'um-tab-' + activeTab}>
          <div className="um-directory-top"><p><ShieldNoticeIcon className="um-directory-shield" />{tabLabel} {canManage && !residentTab ? null : <span>Read-only access</span>}</p><div><RefreshButton label="Refresh accounts" loading={accessResource.loading || usersResource.loading} onClick={refresh} /><button type="button" onClick={exportRows} disabled={!filteredRows.length}>Export CSV</button></div></div>
          {usersResource.error && <div className="data-error" role="alert"><span>{usersResource.error.message || 'Unable to load accounts.'}</span><button type="button" onClick={() => usersResource.refresh()}>Retry</button></div>}
          {residentTab && !residentAccounts.length && !usersResource.loading && !usersResource.error && <p className="um-resident-note" role="status">No registered resident accounts were found.</p>}
          {activeTab === 'lgu' && <p className="um-tab-note">Includes Super Admin accounts.</p>}
          <div className="um-controls">
            <label><SearchIcon /><input aria-label="Search accounts" type="search" value={search} onChange={event => { setSearch(event.target.value); setPage(1) }} placeholder="Search by name, email, barangay, or account ID…" /></label>
            {activeTab === 'lgu' ? <select aria-label="Filter by role" value={roleFilter} onChange={event => { setRoleFilter(event.target.value); setPage(1) }}><option>All Roles</option><option>Super Admin</option><option>LGU Admin</option></select> : <select aria-label="Filter by barangay" value={barangayFilter} onChange={event => { updateTab('barangayFilter', event.target.value); setPage(1) }}><option value="">All Barangays</option>{barangayFilters.map(name => <option key={name}>{name}</option>)}</select>}
            <select aria-label="Filter by status" value={statusFilter} onChange={event => { setStatusFilter(event.target.value); setPage(1) }}><option>All Status</option><option>Active</option><option>Inactive</option></select>
          </div>
          <div className="um-scroll"><table className={residentTab ? "um-resident-table" : ""} aria-label={tabLabel + " accounts"}><thead><tr>
            {(residentTab
              ? [['Name', 0], ['Email', 1], ['Account ID', 7], ['Barangay', 3], ['Contact Number', 9], ['Account Status', 4], ['Last Active', 5], ['Last Login', 8]]
              : [['Name', 0], ['Email', 1], ['Role', 2], ['Barangay', 3], ['Account ID', 7], ['Status', 4], ['Last Active', 5], ['Last Login', 8]]
            ).map(([title, key]) => <th key={title}><button type="button" onClick={() => changeSort(key)}>{title}{sortLabel(key)}</button></th>)}
            <th>Actions</th>
          </tr></thead><tbody>
            {pageRows.map(row => {
              const person = formatUserDetail(row)
              const roleClass = person.backendRole.toLowerCase().replaceAll('_', '-')
              return <tr key={person.id}>
                <td title={person.name}><div className="um-person"><i>{person.photoURL ? <img src={person.photoURL} alt={person.name + ' profile'} /> : initials(person.name)}</i><span><b data-no-translate>{person.name}</b></span></div></td>
                <td data-no-translate title={person.email}>{person.email}</td>
                {!residentTab && <td><em className={'role ' + roleClass}>{person.role}</em></td>}
                {residentTab
                  ? <><td className="um-account-cell"><AccountIdValue id={person.id} displayId={person.displayId} compact /></td><td data-no-translate title={person.location}>{person.location}</td><td data-no-translate title={person.phone}>{person.phone}</td></>
                  : <><td data-no-translate title={person.location}>{person.location}</td><td className="um-account-cell"><AccountIdValue id={person.id} displayId={person.displayId} compact /></td></>}
                <td><em className={'status ' + person.status.toLowerCase()}>{person.status}</em></td>
                <td data-no-translate>{person.lastActive}</td><td data-no-translate>{person.lastLogin}</td>
                <td><div className="um-actions">
                  <button type="button" aria-label={'View ' + person.name} title="View account" onClick={() => setDetail({ mode: 'view', person })}><EyeIcon /></button>
                  {canManage && !residentTab && <button type="button" className="edit" aria-label={'Edit ' + person.name} title="Edit account" onClick={() => setDetail({ mode: 'edit', person })}><EditIcon /></button>}
                  {canManage && !residentTab && <button type="button" className="delete" aria-label={'Delete ' + person.name} title="Delete account" onClick={() => setDetail({ mode: 'delete', person })}><TrashIcon /></button>}
                </div></td>
              </tr>
            })}
          </tbody></table></div>
          {!usersResource.loading && !usersResource.error && pageRows.length === 0 && !(residentTab && !residentAccounts.length) && <div className="um-empty">No accounts match the selected filters.</div>}
          <footer className="um-pagination"><span>Showing {filteredRows.length ? (currentPage - 1) * pageSize + 1 : 0}–{Math.min(currentPage * pageSize, filteredRows.length)} of {filteredRows.length} accounts</span><div><button type="button" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Previous</button><span>Page {currentPage} of {totalPages}</span><button type="button" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>Next</button></div></footer>
        </section></>}
      </main>

      {showAdd && <Add_User onClose={() => setShowAdd(false)} onSubmit={submitNewUser} allowedRoles={['SUPER_ADMIN', 'LGU_ADMIN', 'BARANGAY_OFFICIAL']} />}
      {detail?.person.backendRole === 'RESIDENT' ? <ResidentWindow person={detail.person} onClose={() => setDetail(null)} /> : detail && <UserDetail_Window
        key={detail.person.id + detail.mode}
        mode={detail.mode}
        person={detail.person}
        canManage={canManage}
        currentUserId={sessionUser?.id}
        onClose={() => setDetail(null)}
        onModeChange={mode => setDetail(current => ({ ...current, mode }))}
        onSave={saveUser}
        onDelete={deleteUser}
        onPasswordReset={requestPasswordReset}
      />}
    </div>
  )
}
