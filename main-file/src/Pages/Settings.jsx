import React, { useEffect, useRef, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import '../Components/Settings.css'
import ProfileOverlay from './Profile_Overlay.jsx'
import Notification from './Notification.jsx'
import GlobalSearch from '../Components/GlobalSearch.jsx'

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
import user from '../Components/Assets/user.png'
import { getPasswordUpdateMessage, isPasswordUpdateValid, updateField } from '../Functions/Settings.js'
import { databasePaths, getSessionUser, setSessionUser, setAccessToken, optionalDatabaseRequest } from '../api/client.js'
import { useDatabaseResource } from '../data/useDatabaseResource.js'
import { useEmergencyMode } from '../api/useEmergencyMode.js'
import EmergencyModeToggle from '../Components/EmergencyModeToggle.jsx'
import { usePreferences } from '../contexts/PreferencesContext.jsx'
import { formatPhilippineTimestamp } from '../data/monitoring.js'
import { compressProfileImage } from '../data/profileImage.js'
import { barangayOptions } from '../data/barangays.js'
import { loadProfile, publishProfileUpdate } from '../data/profileResource.js'

const operationalNavItems = [
  [layout, 'Dashboard', '/Dashboard'],
  [map, 'Map Monitoring', '/Map_Monitoring'],
  [document, 'Reports Management', '/Reports_Management'],
  [stats, 'Reports & Analytics', '/Reports_Analytics'],
  [bell, 'Alerts Management', '/Alerts_Management'],
  [apartment, 'Evacuation Centers', '/Evacuation_Centers'],
  [users, 'User Management', '/User_Management'],
  [clipboard, 'Audit Logs', '/Audit_Logs'],
]

const settingsPlaceholders = { autoBackup: true, timezone: 'Asia/Manila (GMT+8)', notifications: { email: true, push: true, critical: true, reports: true } }
const textValue = value => typeof value === 'string' ? value : ''
const objectValue = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {}
const getSystemStatusTone = value => {
  const status = typeof value === 'string' ? value.trim().toLowerCase() : ''
  if (['online', 'running', 'healthy', 'operational', 'ok', 'active'].includes(status)) return 'healthy'
  if (['degraded', 'partial', 'limited', 'disabled', 'paused', 'maintenance'].includes(status)) return 'warning'
  if (['offline', 'down', 'stopped', 'failed', 'error', 'unavailable'].includes(status)) return 'unavailable'
  return 'neutral'
}

const SettingIcon = ({ name }) => {
  const shapes = {
    profile: <><circle cx='12' cy='8.2' r='3.15' /><path d='M5.65 19.1c.72-3.03 2.84-4.64 6.35-4.64s5.63 1.61 6.35 4.64' /></>,
    lock: <><rect x='5.65' y='10.15' width='12.7' height='9.25' rx='1.55' /><path d='M8.4 10.15V7.65a3.6 3.6 0 0 1 7.2 0v2.5' /></>,
    mail: <><rect x='4.5' y='6.3' width='15' height='11.4' rx='1.6' /><path d='m5.5 7.7 6.5 4.8 6.5-4.8' /></>,
    bell: <><path d='M6.3 16.4h11.4l-1.25-1.66V10a4.45 4.45 0 0 0-8.9 0v4.74L6.3 16.4Z' /><path d='M10.05 19a2.17 2.17 0 0 0 3.9 0' /></>,
    globe: <><circle cx='12' cy='12' r='8.45' /><path d='M3.55 12h16.9M12 3.55c2.1 2.32 3.15 5.14 3.15 8.45S14.1 18.13 12 20.45C9.9 18.13 8.85 15.3 8.85 12S9.9 5.87 12 3.55Z' /></>,
    database: <><ellipse cx='12' cy='5.8' rx='6.7' ry='2.35' /><path d='M5.3 5.8v5.2c0 1.3 3 2.35 6.7 2.35s6.7-1.05 6.7-2.35V5.8M5.3 11v5.2c0 1.3 3 2.35 6.7 2.35s6.7-1.05 6.7-2.35V11' /></>,
    shield: <path d='M12 3.45 18.65 6v5.23c0 4.22-2.55 7.1-6.65 9.32-4.1-2.22-6.65-5.1-6.65-9.32V6L12 3.45Z' />,
    info: <><circle cx='12' cy='12' r='8.45' /><path d='M12 10.45v5.05M12 7.35h.01' /></>,
  }

  return <svg className='settings-icon' viewBox='0 0 24 24' aria-hidden='true'>{shapes[name]}</svg>
}

const Toggle = ({ checked, onChange, label }) => (
  <button type='button' className={`settings-toggle${checked ? ' is-on' : ''}`} onClick={onChange} aria-pressed={checked} aria-label={label}>
    <span />
  </button>
)

const Settings = () => {
  const navigate = useNavigate()
  const sessionUser = getSessionUser()
  const isSuperAdmin = sessionUser?.role === 'SUPER_ADMIN'
  const navItems = operationalNavItems
  const { data: accountProfile, loading: profileLoading, error: profileError, refresh: refreshProfile, request: profileRequest } = useDatabaseResource('profile', {}, loadProfile)
  const { preferences, updatePreferences, error: preferencesError, refresh: refreshPreferences } = usePreferences()
  const emergencyMode = useEmergencyMode()
  const { error: emergencyModeError, refresh: refreshEmergencyMode } = emergencyMode
  const [profile, setProfile] = useState({ name: '', role: '', email: '', phone: '', address: '', barangayId: '', photoURL: '' })
  const [password, setPassword] = useState({ current: '', next: '', confirm: '' })
  const [emailChange, setEmailChange] = useState({ newEmail: '', currentPassword: '' })
  const [emailSubmitting, setEmailSubmitting] = useState(false)
  const [emailSyncing, setEmailSyncing] = useState(false)
  const [theme, setTheme] = useState(preferences.theme)
  const [language, setLanguage] = useState(preferences.language)
  const [timezone, setTimezone] = useState(settingsPlaceholders.timezone)
  const [notifications, setNotifications] = useState(settingsPlaceholders.notifications)
  const [backupStatus, setBackupStatus] = useState(null)
  const [systemStatus, setSystemStatus] = useState(null)
  const [systemStatusError, setSystemStatusError] = useState('')
  const [backupStatusError, setBackupStatusError] = useState('')
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('success')
  const [photoChanged, setPhotoChanged] = useState(false)
  const photoInput = useRef(null)

  useEffect(() => {
    const source = objectValue(accountProfile)
    setProfile({
      name: textValue(source.name || source.displayName), role: textValue(source.role),
      email: textValue(source.email), pendingEmail: textValue(source.pendingEmail),
      phone: textValue(source.phone), address: textValue(source.address),
      barangayId: textValue(source.barangayId), photoURL: textValue(source.photoURL || source.photoUrl),
    })
    setPhotoChanged(false)
  }, [accountProfile])

  useEffect(() => {
    const saved = objectValue(preferences)
    setTheme(Boolean(saved.theme))
    setLanguage(saved.language === 'Filipino' ? 'Filipino' : 'English')
    setTimezone(saved.timezone === 'UTC (GMT+0)' ? 'UTC (GMT+0)' : settingsPlaceholders.timezone)
    setNotifications({ ...settingsPlaceholders.notifications, ...objectValue(saved.notifications) })
  }, [preferences])

  useEffect(() => {
    if (!isSuperAdmin) return
    let active = true
    Promise.all([
      optionalDatabaseRequest(databasePaths.settings + '/system-status').catch(error => ({ error })),
      optionalDatabaseRequest(databasePaths.settings + '/backup/status').catch(error => ({ error })),
    ]).then(([statusResult, backupResult]) => {
      if (!active) return
      if (statusResult?.error) setSystemStatusError(statusResult.error.message || 'System status is unavailable.')
      else { setSystemStatus(objectValue(statusResult)); setSystemStatusError('') }
      if (backupResult?.error) setBackupStatusError(backupResult.error.message || 'Backup status is unavailable.')
      else { setBackupStatus(objectValue(backupResult)); setBackupStatusError('') }
    })
    return () => { active = false }
  }, [isSuperAdmin])

  const notify = (text, type = 'success') => {
    setMessage(text)
    setMessageType(type)
    window.setTimeout(() => setMessage(''), 2600)
  }

  const updateProfile = (field) => (event) => setProfile((current) => updateField(current, field, event.target.value))
  const updatePassword = (field) => (event) => setPassword((current) => updateField(current, field, event.target.value))
  const persistPreference = (changes) => updatePreferences(changes).catch(error => {
    if (typeof changes.theme === 'boolean') {
      notify(`Dark mode is saved on this device, but account sync failed: ${error.message || 'connection unavailable.'}`, 'error')
      return
    }
    notify(error.message || 'Unable to save settings.', 'error')
  })
  const toggleTheme = () => { const next = !theme; setTheme(next); void persistPreference({ theme: next }) }
  const toggleNotification = (name) => { const next = { ...notifications, [name]: !notifications[name] }; setNotifications(next); void persistPreference({ notifications: next }) }
  const updateLanguage = (event) => { const next = event.target.value; setLanguage(next); void persistPreference({ language: next }) }
  const updateTimezone = (event) => { const next = event.target.value; setTimezone(next); void persistPreference({ timezone: next }) }

  const saveProfile = async () => {
    try {
      const body = { name: profile.name.trim(), barangayId: profile.barangayId || null }
      if (profile.phone.trim()) body.phone = profile.phone.trim()
      if (profile.address.trim()) body.address = profile.address.trim()
      if (photoChanged) body.photoURL = profile.photoURL || null
      const updated = await profileRequest('', { method: 'PATCH', body })
      setProfile(current => ({ ...current, ...updated }))
      setPhotoChanged(false)
      const sessionUser = getSessionUser()
      if (sessionUser) setSessionUser({ ...sessionUser, ...updated })
      publishProfileUpdate(updated)
      notify('Profile changes saved.')
    } catch (error) { notify(error.message || 'Unable to save profile changes.', 'error') }
  }
  const updatePasswordHandler = async () => {
    if (!isPasswordUpdateValid(password)) return notify(getPasswordUpdateMessage(password), 'error')
    if (password.next.length < 12) return notify('Use at least 12 characters for your new password.', 'error')
    try {
      const result = await optionalDatabaseRequest(databasePaths.profile + '/password', { method: 'PATCH', body: { currentPassword: password.current, newPassword: password.next } })
      if (result?.token) setAccessToken(result.token)
      setPassword({ current: '', next: '', confirm: '' })
      notify('Password updated successfully.')
    } catch (error) { notify(error.message || 'Unable to update password.', 'error') }
  }
  const requestEmailChange = async (event) => {
    event.preventDefault()
    if (emailSubmitting) return
    setEmailSubmitting(true)
    try {
      const result = await optionalDatabaseRequest(databasePaths.profile + '/email/change', {
        method: 'POST', body: { newEmail: emailChange.newEmail.trim(), currentPassword: emailChange.currentPassword },
      })
      setProfile(current => ({ ...current, pendingEmail: result.pendingEmail || emailChange.newEmail.trim() }))
      setEmailChange({ newEmail: '', currentPassword: '' })
      notify(`Verification link sent to ${result.pendingEmail || 'the new address'}. Your email changes after verification.`)
    } catch (error) { notify(error.message || 'Unable to request an email change.', 'error') }
    finally { setEmailSubmitting(false) }
  }
  const syncVerifiedEmail = async () => {
    if (emailSyncing) return
    setEmailSyncing(true)
    try {
      const updated = await optionalDatabaseRequest(databasePaths.profile + '/email/sync', { method: 'POST' })
      setProfile(current => ({ ...current, ...updated, pendingEmail: '' }))
      const sessionUser = getSessionUser()
      if (sessionUser) setSessionUser({ ...sessionUser, ...updated })
      publishProfileUpdate(updated)
      notify('Verified email address updated.')
    } catch (error) { notify(error.message || 'The email has not been verified yet.', 'error') }
    finally { setEmailSyncing(false) }
  }
  const downloadBackup = async () => {
    try {
      const backup = await optionalDatabaseRequest(databasePaths.settings + '/backup', { method: 'POST' })
      const objectUrl = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }))
      const link = window.document.createElement('a')
      link.href = objectUrl
      link.download = `ligtas-partial-backup-${new Date().toISOString().slice(0, 10)}.json`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
      const collections = Array.isArray(backup?.collections) ? backup.collections : []
      setBackupStatus({ lastBackupAt: backup?.exportedAt || null, collections: collections.map(item => ({ name: textValue(item?.name), count: Array.isArray(item?.records) ? item.records.length : 0, truncated: item?.truncated === true })), partial: true })
      notify('Partial backup downloaded. This export cannot be restored automatically.')
    } catch (error) { notify(error.message || 'Unable to create the backup export.', 'error') }
  }
  const refreshSystemStatus = async () => {
    try {
      const status = await optionalDatabaseRequest(databasePaths.settings + '/system-status')
      setSystemStatus(objectValue(status))
      setSystemStatusError('')
    } catch (error) { setSystemStatusError(error.message || 'System status is unavailable.') }
  }
  const refreshBackupStatus = async () => {
    try {
      const status = await optionalDatabaseRequest(databasePaths.settings + '/backup/status')
      setBackupStatus(objectValue(status))
      setBackupStatusError('')
    } catch (error) { setBackupStatusError(error.message || 'Backup status is unavailable.') }
  }
  const displaySystemTime = (value, fallback = 'Not available') => formatPhilippineTimestamp(value, fallback)
  const displaySystemValue = value => typeof value === 'string' || typeof value === 'number' ? String(value) : 'Unavailable'
  const choosePhoto = async event => {
    const [file] = event.target.files
    if (!file) return
    try {
      const photoURL = await compressProfileImage(file)
      setProfile(current => ({ ...current, photoURL }))
      setPhotoChanged(true)
    } catch (error) { notify(error.message || 'Unable to process the selected image.', 'error') }
  }

  return (
    <div className={`settings-shell${theme ? ' settings-dark' : ''}`}>
      <aside className='settings-sidebar'>
        <div>
          <NavLink className='settings-brand' to='/Dashboard' aria-label='LigTAS Admin Panel home'><span><img src={shield} alt='' /></span><div><h2>LigTAS</h2><p>Admin Panel</p></div></NavLink>
          <nav className='settings-nav' aria-label='Main navigation'><ul>{navItems.map(([icon, label, href]) => <li key={label}><NavLink to={href}><img src={icon} alt='' /><span>{label}</span></NavLink></li>)}</ul></nav>
        </div>
        <div className='settings-sidebar-footer'>
          <NavLink to='/Support'><img src={help} alt='' />Support</NavLink>
          <NavLink to='/Settings'><img src={settings} alt='' />Settings</NavLink>
          <button type='button' onClick={() => navigate('/Login')}><img src={exit} alt='' />Logout</button>
        </div>
      </aside>

      <header className='settings-header'>
        <GlobalSearch className='settings-search' />
        <div className='settings-header-actions'>
          <EmergencyModeToggle className="settings-emergency emergency-toggle" mode={emergencyMode} />
          <Notification><button type='button' className='settings-notification' aria-label='2 unread notifications'><img src={bell} alt='' /><i>2</i></button></Notification>
          <ProfileOverlay onLogout={() => navigate('/Login')}><img src={user} alt='' className='settings-avatar' /><span className='settings-admin'><b>{profile.name || 'Account'}</b><small>{isSuperAdmin ? 'Super Admin' : 'Profile'}</small></span></ProfileOverlay>
        </div>
      </header>

      <main className='settings-main'>
        <section className='settings-page-heading'><h1>Settings</h1><p>Manage your profile, security, and preferences.</p></section>
        {message && <div className={`settings-feedback${messageType === 'error' ? ' is-error' : ''}`} role={messageType === 'error' ? 'alert' : 'status'}>{message}</div>}
        {emergencyModeError && <div className='settings-feedback is-error' role='alert'><span>Unable to load emergency mode status. {emergencyModeError.message || ''}</span><button type='button' onClick={refreshEmergencyMode}>Retry status</button></div>}
        {preferencesError && <div className='settings-feedback is-error' role='alert'><span>{preferencesError.message || 'Unable to load saved preferences.'}</span><button type='button' onClick={refreshPreferences}>Retry preferences</button></div>}

        <section className='settings-layout'>
          <div className='settings-primary-column'>
            <section className='settings-card settings-profile-card'>
              <header className='settings-card-heading'><SettingIcon name='profile' /><h2>Profile Settings</h2></header>
              <div className='settings-form-grid'>
                {profileError && <p className='settings-wide' role='alert'><span>Unable to load your account profile. {profileError.message || 'Check your connection and retry.'}</span> <button type='button' className='settings-outline-button' onClick={refreshProfile}>Retry profile</button></p>}
                <label>Full Name<input value={profile.name} onChange={updateProfile('name')} placeholder={profileLoading ? 'Loading profile…' : 'Your name'} /></label>
                <label>Role<input value={profile.role.replaceAll('_', ' ')} readOnly /></label>
                <label className='settings-wide'>Email Address<input type='email' aria-label='Email Address' value={profile.email} readOnly aria-describedby='settings-email-help' placeholder='Your email address' /><small id='settings-email-help'>Use Change Email Address below.</small></label>
                <label className='settings-wide'>Phone Number<input type='tel' value={profile.phone} onChange={updateProfile('phone')} placeholder='Add a phone number' /></label>
                <label>Barangay<select value={profile.barangayId} onChange={event => setProfile(current => ({ ...current, barangayId: event.target.value }))} required={profile.role === 'BARANGAY_OFFICIAL'} disabled={profile.role === 'BARANGAY_OFFICIAL'}><option value=''>No barangay assignment</option>{barangayOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
                <div className='settings-profile-picture'><img src={profile.photoURL || user} alt={profile.name ? `${profile.name} profile` : 'Profile'} /><input ref={photoInput} type='file' accept='image/*' onChange={choosePhoto} /><button type='button' className='settings-outline-button' onClick={() => photoInput.current?.click()}>Change profile picture</button></div>
              </div>
              <div className='settings-card-action'><button type='button' className='settings-primary-button' onClick={saveProfile} disabled={profileLoading}>Save Changes</button></div>
            </section>

            <section className='settings-card settings-email-card'>
              <header className='settings-card-heading'><SettingIcon name='mail' /><h2>Change Email Address</h2></header>
              <p className='settings-account-note'>Verify the link sent to your new address to complete the email change.</p>
              <form className='settings-form-grid' onSubmit={requestEmailChange}>
                <label className='settings-wide'>New Email Address<input type='email' autoComplete='email' value={emailChange.newEmail} onChange={event => setEmailChange(current => ({ ...current, newEmail: event.target.value }))} required /></label>
                <label className='settings-wide'>Current Password<input type='password' autoComplete='current-password' value={emailChange.currentPassword} onChange={event => setEmailChange(current => ({ ...current, currentPassword: event.target.value }))} required /></label>
                <div className='settings-card-action settings-wide'><button type='submit' className='settings-primary-button' disabled={emailSubmitting}>{emailSubmitting ? 'Sending…' : 'Send Verification Link'}</button></div>
              </form>
              {profile.pendingEmail && <div className='settings-email-pending' role='status'><span>Verification pending for <b data-no-translate>{profile.pendingEmail}</b>.</span><button type='button' className='settings-outline-button' onClick={syncVerifiedEmail} disabled={emailSyncing}>{emailSyncing ? 'Checking…' : 'I verified my new email'}</button></div>}
            </section>

            <section className='settings-card settings-security-card'>
              <header className='settings-card-heading'><SettingIcon name='lock' /><h2>Security Settings</h2></header>
              <div className='settings-form-grid'>
                <label className='settings-wide'>Current Password<input type='password' value={password.current} onChange={updatePassword('current')} placeholder='Enter current password' /></label>
                <label>New Password<input type='password' value={password.next} onChange={updatePassword('next')} placeholder='Enter new password' /></label>
                <label>Confirm Password<input type='password' value={password.confirm} onChange={updatePassword('confirm')} placeholder='Confirm new password' /></label>
              </div>
              <div className='settings-password-note'><SettingIcon name='info' /><span><b>Password Requirements</b><small>At least 12 characters. Current password required.</small></span></div>
              <div className='settings-card-action'><button type='button' className='settings-primary-button' onClick={updatePasswordHandler}>Update Password</button></div>
            </section>

            <section className='settings-card settings-notifications-card'>
              <header className='settings-card-heading'><SettingIcon name='bell' /><h2>Notification Preferences</h2></header>
              <div className='settings-preference-list'>
                <div><span><b>Email Notifications</b><small>Email notifications are not configured.</small></span><Toggle checked={notifications.email} onChange={() => toggleNotification('email')} label='Toggle email notifications' /></div>
                <div><span><b>Push Notifications</b><small>Receive browser notifications</small></span><Toggle checked={notifications.push} onChange={() => toggleNotification('push')} label='Toggle push notifications' /></div>
                <div><span><b>Critical Alerts</b><small>Emergency flood warnings</small></span><Toggle checked={notifications.critical} onChange={() => toggleNotification('critical')} label='Toggle critical alerts' /></div>
                <div><span><b>Report Updates</b><small>New and updated flood reports</small></span><Toggle checked={notifications.reports} onChange={() => toggleNotification('reports')} label='Toggle report updates' /></div>
              </div>
            </section>
          </div>

          <aside className='settings-secondary-column'>
            <section className='settings-card settings-appearance-card'>
              <header className='settings-card-heading'><SettingIcon name='globe' /><h2>Appearance</h2></header>
              <div className='settings-option-row'><span><b>Dark Mode</b><small>Use a dark background</small></span><Toggle checked={theme} onChange={toggleTheme} label='Toggle dark mode' /></div>
              <label className='settings-select-label'>Language<select value={language} onChange={updateLanguage}><option>English</option><option>Filipino</option></select></label>
              <label className='settings-select-label'>Timezone<select value={timezone} onChange={updateTimezone}><option>Asia/Manila (GMT+8)</option><option>UTC (GMT+0)</option></select></label>
            </section>

            {isSuperAdmin && <section className='settings-card settings-backup-card'>
              <header className='settings-card-heading'><SettingIcon name='database' /><h2>Data &amp; Backup</h2></header>
              <div className='settings-backup-date'><span>Automatic backup schedule</span><b>Not configured</b></div>
              <div className='settings-backup-date'><span>Last partial export</span><b>{displaySystemTime(backupStatus?.lastBackupAt)}</b></div>
              {backupStatusError && <p role='alert'>{backupStatusError} <button type='button' className='settings-outline-button' onClick={refreshBackupStatus}>Retry backup status</button></p>}
              <p className='settings-backup-note'>Partial export: up to 500 records per category. Device registrations and nested records are excluded. Restore is unavailable.</p>
              <button type='button' className='settings-outline-button' onClick={downloadBackup}>Download Partial Backup</button>
            </section>}

            {isSuperAdmin && <section className='settings-card settings-system-card'>
              <header className='settings-card-heading'><SettingIcon name='shield' /><h2>System Status</h2></header>
              <div className='settings-system-list'><span>Version<b>LigTAS {systemStatus?.version || 'Unavailable'}</b></span><span>Last Updated<b>{displaySystemTime(systemStatus?.lastUpdated)}</b></span></div>
              {systemStatusError && <p role='alert'>{systemStatusError}</p>}
              <p data-testid='system-status-service' className={`settings-system-status is-${getSystemStatusTone(systemStatus?.api)}`}><b>Service: </b>{displaySystemValue(systemStatus?.api)}</p>
              <p data-testid='system-status-database' className={`settings-system-status is-${getSystemStatusTone(systemStatus?.database)}`}><b>Database: </b>{displaySystemValue(systemStatus?.database)}</p>
              <p data-testid='system-status-notifications' className={`settings-system-status is-${getSystemStatusTone(systemStatus?.notifications)}`}><b>Notifications: </b>{displaySystemValue(systemStatus?.notifications)}</p>
              <button type='button' className='settings-outline-button' onClick={refreshSystemStatus}>Refresh system status</button>
            </section>}
          </aside>
        </section>
      </main>
    </div>
  )
}

export default Settings
