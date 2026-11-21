import Pagination from "../Components/Pagination";
import DeactivateUserDialog from '../Components/DeactivateUserDialog';
import RefreshButton from '../Components/RefreshButton';
import React, { useCallback, useMemo, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import '../Components/FunctionalData.css'
import '../Components/User_Management.css'
import '../Components/User_Management_Directory.css'
import Profile_Overlay from './Profile_Overlay.jsx'
import Notification from './Notification.jsx'
import Add_User from './Add_User.jsx'
import AccessRequest_Window from './AccessRequest_Window.jsx'
import UserDetail_Window from './UserDetail_Window.jsx'
import ResidentWindow from './Resident_window.jsx'
import { formatUserDetail } from '../Functions/UserDetail_Window.js'
import AccountIdValue from '../Components/AccountIdValue.jsx'
import '../Components/AccountIdValue.css'
import { downloadCsv } from '../data/table.js'
import { barangayOptions, formatBarangay } from '../data/barangays.js'
import { timestamp } from '../data/monitoring.js'
import { apiRequest, databasePaths, getSessionUser, setSessionUser } from '../api/client.js'
import { useDatabaseResource } from '../data/useDatabaseResource.js'
import { useEmergencyMode } from '../api/useEmergencyMode.js'
import EmergencyModeToggle from '../Components/EmergencyModeToggle.jsx'
import { publishProfileUpdate } from '../data/profileResource.js'

import shield from '../Components/Assets/ligtas-logo-on-dark.png'
import layout from '../Components/Assets/layoutfluid.png'
import map from '../Components/Assets/map.png'
import document from '../Components/Assets/document.png'
import stats from '../Components/Assets/stats.png'
import bell from '../Components/Assets/bell.png'
import apartment from '../Components/Assets/apartment.png'
import usersIcon from '../Components/Assets/users.png'
import clipboard from '../Components/Assets/clipboard.png'
import settingsIcon from '../Components/Assets/settings.png'
import exit from '../Components/Assets/exit.png'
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
const emptyRequests = []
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
    account.accountId || account.displayId || '',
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
  const accessRequestsPath = databasePaths.auth?.accessRequests || 'access-requests'
  const accessRequestsResource = useDatabaseResource(accessRequestsPath, emptyRequests, loadAccounts)
  const emergencyMode = useEmergencyMode()
  const [showAdd, setShowAdd] = useState(false)
  const [detail, setDetail] = useState(null)
  const [deactivationPerson, setDeactivationPerson] = useState(null)
  const [selectedAccessRequest, setSelectedAccessRequest] = useState(null)
  const [registrationRequest, setRegistrationRequest] = useState(null)
  const [registrationConfirmation, setRegistrationConfirmation] = useState(null)
  const [requestActionBusy, setRequestActionBusy] = useState(false)
  const [requestActionError, setRequestActionError] = useState('')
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
  const canReviewAccessRequests = isSuperAdmin || (activeTab === 'bo' && sessionUser?.role === 'LGU_ADMIN')
  const [notice, setNotice] = useState('')
  const access = accessResource.data || emptyAccess
  const canManage = isSuperAdmin && access.canManage === true
  const canView = access.canView === true
  const canDeactivateResidents = canView && ['SUPER_ADMIN', 'LGU_ADMIN'].includes(sessionUser?.role)
  const canCreate = canManage
  const navItems = operationalNavItems
  const rawAccounts = Array.isArray(usersResource.data) ? usersResource.data : emptyUsers

  const staffAccounts = useMemo(
    () => rawAccounts.filter(account => knownRoles.has(String(account.role || '').toUpperCase())),
    [rawAccounts],
  )
  const residentAccounts = useMemo(() => rawAccounts.filter(account => account.role === 'RESIDENT'), [rawAccounts])
  const accessRequests = Array.isArray(accessRequestsResource.data) ? accessRequestsResource.data : emptyRequests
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
  const requestRoleForTab = activeTab === 'lgu' ? 'LGU Staff' : activeTab === 'bo' ? 'Barangay Official' : ''
  const pendingAccessRequests = accessRequests.filter(request => {
    const requestRole = String(request.role || '').toLowerCase()
    const matchesRole = activeTab === 'lgu'
      ? ['lgu staff', 'lgu admin', 'lgu_admin'].includes(requestRole)
      : activeTab === 'bo' && ['barangay official', 'barangay_official'].includes(requestRole)
    const query = search.trim().toLowerCase()
    const matchesQuery = !query || [request.fullName, request.email, request.position, request.barangay, request.reason].join(' ').toLowerCase().includes(query)
    return matchesRole && String(request.status || '').toLowerCase() === 'pending' && matchesQuery
  })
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
    await Promise.all([accessResource.refresh(), usersResource.refresh(), accessRequestsResource.refresh()])
  }
  const submitNewUser = async values => {
    const role = String(values.role || '')
    if (role === 'BARANGAY_OFFICIAL' && !values.location) throw new Error('Choose the official’s barangay.')
    const requestId = registrationRequest?.id || ''
    const created = await usersResource.request('', {
      method: 'POST',
      body: {
        name: String(values.name || '').trim(),
        email: String(values.email || '').trim(),
        phone: String(values.phone || '').trim(),
        position: String(values.position || '').trim(),
        photoURL: values.photoURL || undefined,
        password: values.password,
        role,
        barangayId: role === 'BARANGAY_OFFICIAL' ? values.location : null,
        disabled: values.status === 'Inactive',
        accessRequestId: requestId || undefined,
      },
    })
    setPage(1)
    await refresh()
    if (requestId) {
      setRegistrationConfirmation({ name: created?.name || values.name, email: created?.email || values.email, notification: created?.notification })
      setRegistrationRequest(null)
    } else {
      setNotice(role === 'SUPER_ADMIN' ? 'Super Admin account created.' : 'Staff account created.')
    }
  }
  const registrationValues = request => {
    const requestedBarangay = String(request?.barangay || '').replace(/^barangay\s+/i, '').trim().toLowerCase()
    const barangay = barangayOptions.find(option => option.value === request?.barangayId)
      || barangayOptions.find(option => option.label.replace(/^barangay\s+/i, '').toLowerCase() === requestedBarangay)
    const requestedRole = String(request?.role || '').toLowerCase()
    return {
      name: request?.fullName || '',
      email: request?.email || '',
      phone: request?.phone || '',
      role: requestedRole.includes('barangay') ? 'BARANGAY_OFFICIAL' : 'LGU_ADMIN',
      position: request?.position || '',
      location: barangay?.value || request?.barangayId || '',
      status: 'Active',
    }
  }
  const acceptAndRegister = request => {
    setRequestActionError('')
    setSelectedAccessRequest(null)
    setRegistrationRequest(request)
    setShowAdd(true)
  }
  const rejectAccessRequest = async rejectionReason => {
    const request = selectedAccessRequest
    if (!request?.id || !canReviewAccessRequests || requestActionBusy) return
    setRequestActionBusy(true)
    setRequestActionError('')
    try {
      const result = await accessRequestsResource.request('/' + encodeURIComponent(request.id), { method: 'PATCH', body: { status: 'Rejected', rejectionReason } })
      await accessRequestsResource.refresh()
      setSelectedAccessRequest(null)
      const emailSent = result?.notification?.emailSent === true
      const emailMessage = emailSent ? 'A rejection email with the reason was sent to the applicant.' : ({not_configured:'No email notification was sent: outgoing email is not configured.',invalid_recipient:'No email notification was sent: the requester email address is invalid.',failed:'No email notification was sent: email delivery failed.'})[result?.notification?.emailStatus] || 'No email notification was sent.'
      setNotice(`Access request from ${request.fullName || request.email} was rejected. ${emailMessage}`)
    } catch (error) {
      setRequestActionError(error?.message || 'Unable to reject this access request.')
    } finally {
      setRequestActionBusy(false)
    }
  }
  const saveUser = async updated => {
    const saved = await usersResource.request('/' + encodeURIComponent(updated.id), {
      method: 'PATCH',
      body: {
        name: updated.name,
        phone: updated.phone,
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
  const changeUserStatus = async person => {
    const disabled = person.status !== 'Inactive';
    const saved = await usersResource.request('/' + encodeURIComponent(person.id) + '/status', { method: 'PATCH', body: { disabled } });
    if (saved?.disabled !== disabled || (saved.id && saved.id !== person.id)) throw new Error('The server did not confirm the account status. Refresh before retrying.');
    usersResource.setData(current => current.map(account => account.id === person.id ? { ...account, disabled } : account));
    setNotice(disabled ? 'Account deactivated.' : 'Account reactivated.');
    setDeactivationPerson(null);
    await refresh();
  };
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
    ...filteredRows.map(row => [row[0], row[1], row[7] || 'Pending backfill', row[3], row[9], row[4], row[5], row[8]]),
  ] : [
    ['Account ID', 'Name', 'Email', 'Role', ...(activeTab === 'bo' ? ['Barangay'] : []), 'Status', 'Last active', 'Last login'],
    ...filteredRows.map(row => [row[7] || 'Pending backfill', ...row.slice(0, 3), ...(activeTab === 'bo' ? [row[3]] : []), row[4], row[5], row[8]]),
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
          <NavLink className="rm-brand" to="/Dashboard" aria-label="LigTAS Admin Panel home"><img className="app-brand-logo" src={shield} alt="LigTAS" /></NavLink>
          <nav className="rm-nav" aria-label="Main navigation"><ul>{navItems.map(([icon, label, href]) => <li key={label}><NavLink to={href} aria-label={label}><img src={icon} alt="" /><span>{label}</span></NavLink></li>)}</ul></nav>
        </div>
        <div className="rm-sidebar-footer">

          <NavLink to="/Settings" aria-label="Settings"><img src={settingsIcon} alt="" /><span>Settings</span></NavLink>
          <button type="button" aria-label="Logout" onClick={() => navigate('/Login')}><img src={exit} alt="" /><span>Logout</span></button>
        </div>
      </aside>

      <header className="rm-header"><h1 className="module-header-title">User Management</h1>

        <div className="rm-header-actions">
          <RefreshButton label="Refresh accounts" loading={accessResource.loading || usersResource.loading || accessRequestsResource.loading} onClick={refresh} /><EmergencyModeToggle className="rm-emergency emergency-toggle" mode={emergencyMode} />
          <Notification><button type="button" className="rm-notification" aria-label="Open notifications"><img src={bell} alt="" /></button></Notification>
          <Profile_Overlay onLogout={() => navigate('/Login')}><img src={userIcon} alt="" className="rm-avatar" /><span className="rm-user"><b>Account</b><small>{isSuperAdmin ? 'Super Admin' : 'LGU Admin'}</small></span></Profile_Overlay>
        </div>
      </header>

      <main className="um-main">
        <section className="um-heading">

          {canCreate && <button type="button" className="um-add" onClick={() => { setRegistrationRequest(null); setShowAdd(true); }}><span>＋</span>Add Staff Account</button>}
        </section>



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
          <div className="um-directory-top"><p><ShieldNoticeIcon className="um-directory-shield" />{tabLabel} {(residentTab ? canDeactivateResidents : canManage) ? null : <span>Read-only access</span>}</p><div><button type="button" onClick={exportRows} className="um-export-csv" disabled={!filteredRows.length}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v11m0 0 4-4m-4 4-4-4M5 18v2h14v-2" /></svg>Export CSV</button></div></div>
          {usersResource.error && <div className="data-error" role="alert"><span>{usersResource.error.message || 'Unable to load accounts.'}</span><button type="button" onClick={() => usersResource.refresh()}>Retry</button></div>}
          {residentTab && !residentAccounts.length && !usersResource.loading && !usersResource.error && <p className="um-resident-note" role="status">No registered resident accounts were found.</p>}

          <div className="um-controls">
            <label><SearchIcon /><input aria-label="Search accounts" type="search" value={search} onChange={event => { setSearch(event.target.value); setPage(1) }} placeholder="Search by name, email, barangay, or account ID…" /></label>
            {activeTab === 'lgu' ? <select aria-label="Filter by role" value={roleFilter} onChange={event => { setRoleFilter(event.target.value); setPage(1) }}><option>All Roles</option><option>Super Admin</option><option>LGU Admin</option></select> : <select aria-label="Filter by barangay" value={barangayFilter} onChange={event => { updateTab('barangayFilter', event.target.value); setPage(1) }}><option value="">All Barangays</option>{barangayFilters.map(name => <option key={name}>{name}</option>)}</select>}
            <select aria-label="Filter by status" value={statusFilter} onChange={event => { setStatusFilter(event.target.value); setPage(1) }}><option>All Status</option><option>Active</option><option>Inactive</option></select>
          </div>
          <div className="um-scroll"><table className={residentTab ? "um-resident-table" : ""} aria-label={tabLabel + " accounts"}><thead><tr>
            {(residentTab
              ? [['Name', 0], ['Email', 1], ['Account ID', 7], ['Barangay', 3], ['Contact Number', 9], ['Account Status', 4], ['Last Active', 5], ['Last Login', 8]]
              : [['Name', 0], ['Email', 1], ['Role', 2], ...(activeTab === 'bo' ? [['Barangay', 3]] : []), ['Account ID', 7], ['Status', 4], ['Last Active', 5], ['Last Login', 8]]
            ).map(([title, key]) => <th key={title}><button type="button" onClick={() => changeSort(key)}>{title}{sortLabel(key)}</button></th>)}
            <th>Actions</th>
          </tr></thead><tbody>
            {pageRows.map(row => {
              const person = formatUserDetail(row)
              const roleClass = person.backendRole.toLowerCase().replaceAll('_', '-')
              return <tr
                key={person.id}
                className="um-clickable-row"
                tabIndex={0}
                aria-label={`View details for ${person.name}`}
                title="Click to view account details"
                onClick={event => {
                  if (event.target.closest('button, a, input, select, textarea')) return
                  setDetail({ mode: 'view', person })
                }}
                onKeyDown={event => {
                  if (event.target !== event.currentTarget || !['Enter', ' '].includes(event.key)) return
                  event.preventDefault()
                  setDetail({ mode: 'view', person })
                }}
              >
                <td title={person.name}><div className="um-person"><i>{person.photoURL ? <img src={person.photoURL} alt={person.name + ' profile'} /> : initials(person.name)}</i><span><b data-no-translate>{person.name}</b></span></div></td>
                <td data-no-translate title={person.email}>{person.email}</td>
                {!residentTab && <td><em className={'role ' + roleClass}>{person.role}</em></td>}
                {residentTab
                  ? <><td className="um-account-cell"><AccountIdValue id={person.id} displayId={person.displayId} compact /></td><td data-no-translate title={person.location}>{person.location}</td><td data-no-translate title={person.phone}>{person.phone}</td></>
                  : <>{activeTab === 'bo' && <td data-no-translate title={person.location}>{person.location}</td>}<td className="um-account-cell"><AccountIdValue id={person.id} displayId={person.displayId} compact /></td></>}
                <td><em className={'status ' + person.status.toLowerCase()}>{person.status}</em></td>
                <td data-no-translate>{person.lastActive}</td><td data-no-translate>{person.lastLogin}</td>
                <td><div className="um-actions">
                  <button type="button" aria-label={'View ' + person.name} title="View account" onClick={() => setDetail({ mode: 'view', person })}><EyeIcon /></button>
                  {canManage && !residentTab && <button type="button" className="edit" aria-label={'Edit ' + person.name} title="Edit account" onClick={() => setDetail({ mode: 'edit', person })}><EditIcon /></button>}
                  {canManage && !residentTab && person.backendRole !== 'BARANGAY_OFFICIAL' && <button type="button" className="delete" aria-label={'Delete ' + person.name} title="Delete account" onClick={() => setDetail({ mode: 'delete', person })}><TrashIcon /></button>}
                  {person.id !== sessionUser?.id && (person.status === 'Inactive' ? canManage : canManage || (residentTab && canDeactivateResidents)) && <button type="button" className="deactivate" aria-label={(person.status === 'Inactive' ? 'Reactivate ' : 'Deactivate ') + person.name} title={person.status === 'Inactive' ? 'Reactivate account' : 'Deactivate account'} onClick={() => setDeactivationPerson(person)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v9M6.5 5.8a8 8 0 1 0 11 0" /></svg></button>}
                </div></td>
              </tr>
            })}
          </tbody></table></div>
          {!usersResource.loading && !usersResource.error && pageRows.length === 0 && !(residentTab && !residentAccounts.length) && <div className="um-empty">No accounts match the selected filters.</div>}
          {!residentTab && canReviewAccessRequests && <section className="um-access-requests" aria-label={`${requestRoleForTab} access requests`}>
            <header><div><h2>Pending Access Requests</h2><p>Requests for {requestRoleForTab}</p></div><span>{pendingAccessRequests.length} pending</span></header>
            {accessRequestsResource.error && <div className="data-error" role="alert"><span>{accessRequestsResource.error.message || 'Unable to load access requests.'}</span><button type="button" onClick={() => accessRequestsResource.refresh()}>Retry</button></div>}
            {accessRequestsResource.loading && <p className="um-access-requests__empty" role="status">Loading access requests…</p>}
            {!accessRequestsResource.loading && !accessRequestsResource.error && pendingAccessRequests.length === 0 && <p className="um-access-requests__empty">No pending {requestRoleForTab.toLowerCase()} requests.</p>}
            {!accessRequestsResource.loading && !accessRequestsResource.error && pendingAccessRequests.length > 0 && <div className="um-scroll"><table aria-label={`Pending ${requestRoleForTab} access requests`}><thead><tr><th>Name</th><th>Email</th><th>Position</th>{activeTab === 'bo' && <th>Barangay</th>}<th>Request status</th></tr></thead><tbody>
              {pendingAccessRequests.map(request => <tr key={request.id} tabIndex={0} aria-label={`Review access request from ${request.fullName || request.email}`} title="Click to review this request" onClick={() => { setRequestActionError(''); setSelectedAccessRequest(request); }} onKeyDown={event => { if (event.target === event.currentTarget && ['Enter', ' '].includes(event.key)) { event.preventDefault(); setRequestActionError(''); setSelectedAccessRequest(request); } }}>
                <td data-no-translate>{request.fullName || 'Name not provided'}</td><td data-no-translate>{request.email || 'Email not provided'}</td><td>{request.position || 'Not provided'}</td>{activeTab === 'bo' && <td>{request.barangay || 'Not provided'}</td>}<td><em className="um-request-pending">Pending</em></td>
              </tr>)}
            </tbody></table></div>}
          </section>}
          <Pagination total={filteredRows.length} page={currentPage} pageSize={pageSize} onPageChange={setPage} noun="accounts" />
        </section></>}
      </main>

      {deactivationPerson && <DeactivateUserDialog person={deactivationPerson} onClose={() => setDeactivationPerson(null)} onConfirm={changeUserStatus} />}
      {showAdd && <Add_User key={registrationRequest?.id || 'new-user'} onClose={() => { setShowAdd(false); setRegistrationRequest(null); }} onSubmit={submitNewUser} allowedRoles={['LGU_ADMIN', 'BARANGAY_OFFICIAL']} initialValues={registrationRequest ? registrationValues(registrationRequest) : undefined} emailReadOnly={Boolean(registrationRequest)} title={registrationRequest ? 'Register Requested Account' : 'Add New User'} submitLabel={registrationRequest ? 'Register' : 'Add User'} />}
      {selectedAccessRequest && <AccessRequest_Window request={selectedAccessRequest} canRegister={canManage} canReject={canReviewAccessRequests} busy={requestActionBusy} error={requestActionError} onClose={() => { if (!requestActionBusy) setSelectedAccessRequest(null); }} onAcceptAndRegister={() => acceptAndRegister(selectedAccessRequest)} onReject={rejectAccessRequest} />}
      {registrationConfirmation && <div className="um-register-confirm-backdrop"><section className="um-register-confirm" role="alertdialog" aria-modal="true" aria-labelledby="um-register-confirm-title"><span aria-hidden="true">✓</span><h2 id="um-register-confirm-title">Account registered</h2><p><b data-no-translate>{registrationConfirmation.name}</b> has been registered successfully{registrationConfirmation.email ? <> as <b data-no-translate>{registrationConfirmation.email}</b></> : ''}.</p><p role="status">{registrationConfirmation.notification?.emailSent ? 'Registration email sent to the requester.' : 'The account is registered, but the registration email could not be sent.'}</p><button type="button" onClick={() => setRegistrationConfirmation(null)}>Done</button></section></div>}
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
