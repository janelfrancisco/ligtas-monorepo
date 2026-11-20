import SettingsPasswordField from '../Components/SettingsPasswordField';
import { validPhone } from '../Components/PhoneInput';
import PhoneInput from '../Components/PhoneInput';
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import '../Components/Settings.css'
import ProfileOverlay from './Profile_Overlay.jsx'
import Notification from './Notification.jsx'

import shield from '../Components/Assets/ligtas-logo-on-dark.png'
import layout from '../Components/Assets/layoutfluid.png'
import map from '../Components/Assets/map.png'
import document from '../Components/Assets/document.png'
import stats from '../Components/Assets/stats.png'
import bell from '../Components/Assets/bell.png'
import apartment from '../Components/Assets/apartment.png'
import users from '../Components/Assets/users.png'
import clipboard from '../Components/Assets/clipboard.png'
import settings from '../Components/Assets/settings.png'
import exit from '../Components/Assets/exit.png'
import user from '../Components/Assets/user.png'
import { updateField } from '../Functions/Settings.js'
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

const notificationDefaults = { push: true, critical: true, reports: true }
const emptyProfile = {}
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

const Toggle = ({ checked, onChange, label, disabled=false }) => (
  <button type='button' className={`settings-toggle${checked ? ' is-on' : ''}`} onClick={onChange} aria-pressed={checked} aria-label={label} disabled={disabled}>
    <span />
  </button>
)

const Settings = () => {
  const navigate = useNavigate()
  const sessionUser = getSessionUser()
  const isSuperAdmin = sessionUser?.role === 'SUPER_ADMIN'
  const isMunicipalAdmin = ['SUPER_ADMIN','LGU_ADMIN'].includes(sessionUser?.role)
  const navItems = operationalNavItems
  const { data: accountProfile, loading: profileLoading, error: profileError, refresh: refreshProfile, request: profileRequest } = useDatabaseResource('profile', emptyProfile, loadProfile)
  const { preferences, updatePreferences, error: preferencesError, refresh: refreshPreferences } = usePreferences()
  const emergencyMode = useEmergencyMode()
  const { error: emergencyModeError, refresh: refreshEmergencyMode } = emergencyMode
  const [profile, setProfile] = useState({ name: '', role: '', email: '', phone: '', address: '', barangayId: '', photoURL: '' })
  const [password, setPassword] = useState({ current: '', next: '', confirm: '' })
  const [emailChange, setEmailChange] = useState({ newEmail: '', currentPassword: '' })
  const [emailSubmitting, setEmailSubmitting] = useState(false)
  const [emailSyncing, setEmailSyncing] = useState(false)
  const [theme, setTheme] = useState(preferences.theme)
  const [notifications, setNotifications] = useState(notificationDefaults)
  const [notificationsSaving,setNotificationsSaving]=useState(false)
  const [profileSaving,setProfileSaving]=useState(false)
  const [passwordSaving,setPasswordSaving]=useState(false)
  const [profileErrors,setProfileErrors]=useState({})
  const [passwordErrors,setPasswordErrors]=useState({})
  const [emailErrors,setEmailErrors]=useState({})
  const [statusLoading,setStatusLoading]=useState(false)
  const statusRequest=useRef(null)
  const [systemStatus, setSystemStatus] = useState(null)
  const [systemStatusError, setSystemStatusError] = useState('')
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
    const stored=objectValue(saved.notifications)
    setNotifications(Object.fromEntries(Object.keys(notificationDefaults).map(key=>[key,typeof stored[key]==='boolean'?stored[key]:true])))
  }, [preferences])

  const refreshSystemStatus = useCallback(async () => {
    statusRequest.current?.abort()
    const controller=new AbortController();statusRequest.current=controller;setStatusLoading(true)
    try {
      const status=await optionalDatabaseRequest(databasePaths.settings+'/system-status',{signal:controller.signal,timeoutMs:8000})
      if(controller.signal.aborted)return
      if(!status||status.api!=='online'||!['online','unavailable'].includes(status.database))throw new Error('System status could not be verified.')
      setSystemStatus(status);setSystemStatusError('')
    }catch(error){if(!controller.signal.aborted){setSystemStatus(null);setSystemStatusError(error.message||'System status is unavailable.')}}
    finally{if(!controller.signal.aborted)setStatusLoading(false)}
  },[])
  useEffect(()=>{
    if(!isMunicipalAdmin)return undefined
    const check=()=>{if(window.document.visibilityState==='visible')void refreshSystemStatus()}
    const offline=()=>{statusRequest.current?.abort();setSystemStatus(null);setStatusLoading(false);setSystemStatusError('Connection unavailable.')}
    void refreshSystemStatus()
    const timer=window.setInterval(check,30000)
    window.document.addEventListener('visibilitychange',check);window.addEventListener('online',check);window.addEventListener('offline',offline)
    return()=>{window.clearInterval(timer);statusRequest.current?.abort();window.document.removeEventListener('visibilitychange',check);window.removeEventListener('online',check);window.removeEventListener('offline',offline)}
  },[isMunicipalAdmin,refreshSystemStatus])

  const notify = (text, type = 'success') => {
    setMessage(text)
    setMessageType(type)
    window.setTimeout(() => setMessage(''), 2600)
  }

  const updateProfile = field => event => {setProfile(current=>updateField(current,field,event.target.value));setProfileErrors(current=>({...current,[field]:''}))}
  const updatePassword = field => event => {setPassword(current=>updateField(current,field,event.target.value));setPasswordErrors(current=>({...current,[field]:''}))}
  const persistPreference = async changes => {
    try{await updatePreferences(changes);return true}catch(error){
      notify(typeof changes.theme==='boolean'?'Dark mode is saved on this device. Account sync failed.':error.message||'Unable to save settings.','error');return false
    }
  }
  const toggleTheme=()=>{const next=!theme;setTheme(next);void persistPreference({theme:next})}
  const toggleNotification=async name=>{
    if(notificationsSaving)return
    const previous=notifications,next={...previous,[name]:!previous[name]};setNotifications(next);setNotificationsSaving(true)
    try{if(!await persistPreference({notifications:next}))setNotifications(previous)}finally{setNotificationsSaving(false)}
  }

  const saveProfile = async () => {
    if(profileSaving)return
    const errors={}
    if(!profile.name.trim())errors.name='Enter your full name.'
    if(!validPhone(profile.phone))errors.phone='Enter an 11-digit phone number.'
    setProfileErrors(errors);if(Object.keys(errors).length)return
    setProfileSaving(true)
    try {
      const body = { name: profile.name.trim(), ...(!isMunicipalAdmin?{barangayId:profile.barangayId||null}:{}) }
      if (profile.phone.trim()) body.phone = profile.phone.trim()
      if (profile.address.trim()) body.address = profile.address.trim()
      if (photoChanged) body.photoURL = profile.photoURL || null
      const updated = await profileRequest('', { method: 'PATCH', body })
      if(!updated||typeof updated.name!=='string')throw new Error('Profile changes were not confirmed. Please refresh and try again.')
      setProfile(current => ({ ...current, ...updated }))
      setPhotoChanged(false)
      const sessionUser = getSessionUser()
      if (sessionUser) setSessionUser({ ...sessionUser, ...updated })
      publishProfileUpdate(updated)
      notify('Profile changes saved.')
    } catch (error) { notify(error.message || 'Unable to save profile changes.', 'error') } finally{setProfileSaving(false)}
  }
  const updatePasswordHandler = async () => {
    if(passwordSaving)return
    const errors={}
    if(!password.current)errors.current='Enter your current password.'
    if(password.next.length<12||!password.next.trim())errors.next='Use at least 12 characters with visible text.'
    else if(password.next===password.current)errors.next='Choose a different new password.'
    if(!password.confirm)errors.confirm='Confirm your new password.'
    else if(password.next!==password.confirm)errors.confirm='New passwords do not match.'
    setPasswordErrors(errors);if(Object.keys(errors).length)return
    setPasswordSaving(true)
    try {
      const result = await optionalDatabaseRequest(databasePaths.profile + '/password', { method: 'PATCH', body: { currentPassword: password.current, newPassword: password.next } })
      if(result?.updated!==true||typeof result.token!=='string'||!result.token)throw new Error('Password update was not confirmed. Please try again.')
      setAccessToken(result.token)
      setPassword({ current: '', next: '', confirm: '' })
      notify('Password updated successfully.')
    } catch (error) { if(/current password/i.test(error.message||''))setPasswordErrors({current:error.message});else notify(error.message||'Unable to update password.','error') } finally{setPasswordSaving(false)}
  }
  const requestEmailChange = async (event) => {
    event.preventDefault()
    if (emailSubmitting) return
    const errors={},newEmail=emailChange.newEmail.trim()
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)||newEmail.length>320)errors.newEmail='Enter a valid email address.'
    else if(newEmail.toLowerCase()===profile.email.toLowerCase())errors.newEmail='Enter a different email address.'
    if(!emailChange.currentPassword)errors.currentPassword='Enter your current password.'
    setEmailErrors(errors);if(Object.keys(errors).length)return
    setEmailSubmitting(true)
    try {
      const result = await optionalDatabaseRequest(databasePaths.profile + '/email/change', {
        method: 'POST', body: { newEmail: emailChange.newEmail.trim(), currentPassword: emailChange.currentPassword },
      })
      if(result?.pending!==true||typeof result.pendingEmail!=='string'||!result.pendingEmail)throw new Error('Email verification request was not confirmed. Please try again.')
      setProfile(current => ({ ...current, pendingEmail: result.pendingEmail || emailChange.newEmail.trim() }))
      setEmailChange({ newEmail: '', currentPassword: '' })
      notify(`Verification link sent to ${result.pendingEmail || 'the new address'}. Your email changes after verification.`)
    } catch (error) { if(/current password/i.test(error.message||''))setEmailErrors({currentPassword:error.message});else if(/email.*(use|valid|different)/i.test(error.message||''))setEmailErrors({newEmail:error.message});else notify(error.message||'Unable to request an email change.','error') }
    finally { setEmailSubmitting(false) }
  }
  const syncVerifiedEmail = async () => {
    if (emailSyncing) return
    setEmailSyncing(true)
    try {
      const updated = await optionalDatabaseRequest(databasePaths.profile + '/email/sync', { method: 'POST' })
      if(typeof updated?.email!=='string'||!updated.email||updated.email.toLowerCase()!==profile.pendingEmail.toLowerCase())throw new Error('The email change has not been confirmed yet.')
      setProfile(current => ({ ...current, ...updated, pendingEmail: '' }))
      const sessionUser = getSessionUser()
      if (sessionUser) setSessionUser({ ...sessionUser, ...updated })
      publishProfileUpdate(updated)
      notify('Verified email address updated.')
    } catch (error) { notify(error.message || 'The email has not been verified yet.', 'error') }
    finally { setEmailSyncing(false) }
  }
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
          <NavLink className='settings-brand' to='/Dashboard' aria-label='LigTAS Admin Panel home'><img className="app-brand-logo" src={shield} alt="LigTAS" /></NavLink>
          <nav className='settings-nav' aria-label='Main navigation'><ul>{navItems.map(([icon, label, href]) => <li key={label}><NavLink to={href} aria-label={label}><img src={icon} alt='' /><span>{label}</span></NavLink></li>)}</ul></nav>
        </div>
        <div className='settings-sidebar-footer'>

          <NavLink to="/Settings" aria-label="Settings"><img src={settings} alt='' />Settings</NavLink>
          <button type="button" aria-label="Logout" onClick={() => navigate('/Login')}><img src={exit} alt='' />Logout</button>
        </div>
      </aside>

      <header className='settings-header'><h1 className="module-header-title">Settings</h1>

        <div className='settings-header-actions'>
          <EmergencyModeToggle className="settings-emergency emergency-toggle" mode={emergencyMode} />
          <Notification><button type='button' className='settings-notification' aria-label='2 unread notifications'><img src={bell} alt='' /><i>2</i></button></Notification>
          <ProfileOverlay onLogout={() => navigate('/Login')}><img src={user} alt='' className='settings-avatar' /><span className='settings-admin'><b>{profile.name || 'Account'}</b><small>{isSuperAdmin ? 'Super Admin' : 'Profile'}</small></span></ProfileOverlay>
        </div>
      </header>

      <main className='settings-main'>

        {message && <div className={`settings-feedback${messageType === 'error' ? ' is-error' : ''}`} role={messageType === 'error' ? 'alert' : 'status'}>{message}</div>}
        {emergencyModeError && <div className='settings-feedback is-error' role='alert'><span>Unable to load emergency mode status. {emergencyModeError.message || ''}</span><button type='button' onClick={refreshEmergencyMode}>Retry status</button></div>}
        {preferencesError && <div className='settings-feedback is-error' role='alert'><span>{preferencesError.message || 'Unable to load saved preferences.'}</span><button type='button' onClick={refreshPreferences}>Retry preferences</button></div>}

        <section className='settings-layout'>
          <div className='settings-primary-column'>
            <section className='settings-card settings-profile-card'>
              <header className='settings-card-heading'><SettingIcon name='profile' /><h2>Profile Settings</h2></header>
              <div className='settings-form-grid'>
                {profileError && <p className='settings-wide' role='alert'><span>Unable to load your account profile. {profileError.message || 'Check your connection and retry.'}</span> <button type='button' className='settings-outline-button' onClick={refreshProfile}>Retry profile</button></p>}
                <label>Full Name<input aria-label="Full Name" value={profile.name} onChange={updateProfile('name')} maxLength={200} aria-invalid={Boolean(profileErrors.name)} aria-describedby={profileErrors.name?'settings-name-error':undefined} placeholder={profileLoading?'Loading profile...':'Your name'} />{profileErrors.name&&<small className='settings-field-error' id='settings-name-error' role='alert'>{profileErrors.name}</small>}</label>
                <label>Role<input value={profile.role.replaceAll('_', ' ')} readOnly /></label>
                <label className='settings-wide'>Email Address<input type='email' aria-label='Email Address' value={profile.email} readOnly aria-describedby='settings-email-help' placeholder='Your email address' /><small id='settings-email-help'>Use Change Email Address below.</small></label>
                <label className='settings-wide'>Phone Number<PhoneInput aria-label='Phone Number' type='tel' value={profile.phone} onChange={updateProfile('phone')} placeholder="09XXXXXXXXX" aria-invalid={Boolean(profileErrors.phone)} aria-describedby={profileErrors.phone?'settings-phone-error':undefined}/>{profileErrors.phone&&<small className='settings-field-error' id='settings-phone-error' role='alert'>{profileErrors.phone}</small>}</label>
                {!isMunicipalAdmin&&<label>Barangay<select value={profile.barangayId} onChange={event => setProfile(current => ({ ...current, barangayId: event.target.value }))} required={profile.role === 'BARANGAY_OFFICIAL'} disabled={profile.role === 'BARANGAY_OFFICIAL'}><option value=''>No barangay assignment</option>{barangayOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>}
                <div className='settings-profile-picture'><img src={profile.photoURL || user} alt={profile.name ? `${profile.name} profile` : 'Profile'} /><input ref={photoInput} type='file' accept='image/*' onChange={choosePhoto} /><button type='button' className='settings-outline-button' onClick={() => photoInput.current?.click()}>Change profile picture</button></div>
              </div>
              <div className='settings-card-action'><button type='button' className='settings-primary-button' onClick={saveProfile} disabled={profileLoading||profileSaving||Boolean(profileError)}>Save Changes</button></div>
            </section>

            <section className='settings-card settings-email-card'>
              <header className='settings-card-heading'><SettingIcon name='mail' /><h2>Change Email Address</h2></header>
              <p className='settings-account-note'>Verify the link sent to your new address to complete the email change.</p>
              <form className='settings-form-grid' onSubmit={requestEmailChange} noValidate>
                <label className='settings-wide'>New Email Address<input aria-label='New Email Address' type='email' autoComplete='email' value={emailChange.newEmail} onChange={event=>{setEmailChange(current=>({...current,newEmail:event.target.value}));setEmailErrors(current=>({...current,newEmail:''}))}} maxLength={320} aria-invalid={Boolean(emailErrors.newEmail)} aria-describedby={emailErrors.newEmail?'settings-new-email-error':undefined} required />{emailErrors.newEmail&&<small className='settings-field-error' id='settings-new-email-error' role='alert'>{emailErrors.newEmail}</small>}</label>
                <SettingsPasswordField id='settings-email-password' label='Current Password' controlLabel='email verification password' wide value={emailChange.currentPassword} onChange={event=>{setEmailChange(current=>({...current,currentPassword:event.target.value}));setEmailErrors(current=>({...current,currentPassword:''}))}} error={emailErrors.currentPassword}/>
                <div className='settings-card-action settings-wide'><button type='submit' className='settings-primary-button' disabled={emailSubmitting}>{emailSubmitting ? 'Sending…' : 'Send Verification Link'}</button></div>
              </form>
              {profile.pendingEmail && <div className='settings-email-pending' role='status'><span>Verification pending for <b data-no-translate>{profile.pendingEmail}</b>.</span><button type='button' className='settings-outline-button' onClick={syncVerifiedEmail} disabled={emailSyncing}>{emailSyncing ? 'Checking…' : 'I verified my new email'}</button></div>}
            </section>

            <section className='settings-card settings-security-card'>
              <header className='settings-card-heading'><SettingIcon name='lock' /><h2>Security Settings</h2></header>
              <form noValidate onSubmit={event=>{event.preventDefault();void updatePasswordHandler()}}>
              <div className='settings-form-grid'>
                <SettingsPasswordField id='settings-current-password' label='Current Password' wide value={password.current} onChange={updatePassword('current')} error={passwordErrors.current}/>
                <SettingsPasswordField id='settings-new-password' label='New Password' autoComplete='new-password' value={password.next} onChange={updatePassword('next')} error={passwordErrors.next}/>
                <SettingsPasswordField id='settings-confirm-password' label='Confirm Password' autoComplete='new-password' value={password.confirm} onChange={updatePassword('confirm')} error={passwordErrors.confirm}/>
              </div>
              <div className='settings-password-note'><SettingIcon name='info' /><span><b>Password Requirements</b><small>At least 12 characters. Current password required.</small></span></div>
              <div className='settings-card-action'><button type='submit' className='settings-primary-button' disabled={passwordSaving}>Update Password</button></div>
              </form>
            </section>

            <section className='settings-card settings-notifications-card'>
              <header className='settings-card-heading'><SettingIcon name='bell' /><h2>Notification Preferences</h2></header>
              <div className='settings-preference-list'>
                <div><span><b>In-app Notifications</b></span><Toggle disabled={notificationsSaving} checked={notifications.push} onChange={() => toggleNotification('push')} label='Toggle in-app notifications' /></div>
                <div><span><b>Critical Alerts</b></span><Toggle disabled={notificationsSaving} checked={notifications.critical} onChange={() => toggleNotification('critical')} label='Toggle critical alerts' /></div>
                <div><span><b>Report Updates</b></span><Toggle disabled={notificationsSaving} checked={notifications.reports} onChange={() => toggleNotification('reports')} label='Toggle report updates' /></div>
              </div>
            </section>
          </div>

          <aside className='settings-secondary-column'>
            <section className='settings-card settings-appearance-card'>
              <header className='settings-card-heading'><SettingIcon name='globe' /><h2>Appearance</h2></header>
              <div className='settings-option-row'><span><b>Dark Mode</b></span><Toggle checked={theme} onChange={toggleTheme} label='Toggle dark mode' /></div>
            </section>

            {isMunicipalAdmin && <section className='settings-card settings-system-card'>
              <header className='settings-card-heading'><SettingIcon name='shield' /><h2>System Information</h2></header>
              <div className='settings-system-list'><span>Version<b>{systemStatus?.version?'LigTAS '+systemStatus.version:'Not verified'}</b></span></div>
              {systemStatusError&&<p role='alert'>{systemStatusError}</p>}
              <p data-testid='system-status-service' className={'settings-system-status is-'+getSystemStatusTone(statusLoading?null:systemStatus?.api)}><b>Backend: </b>{statusLoading?'Checking...':systemStatus?.api==='online'?'Online':systemStatusError?'Unavailable':'Not verified'}</p>
              <p data-testid='system-status-database' className={'settings-system-status is-'+getSystemStatusTone(statusLoading?null:systemStatus?.database)}><b>Database: </b>{statusLoading?'Checking...':systemStatus?.database==='online'?'Online':systemStatus?.database==='unavailable'?'Unavailable':'Not verified'}</p>
              <button type='button' className='settings-outline-button' onClick={refreshSystemStatus} disabled={statusLoading} title={systemStatus?.checkedAt?'Last checked: '+formatPhilippineTimestamp(systemStatus.checkedAt):undefined}>Refresh system status</button>
            </section>}

          </aside>
        </section>
      </main>
    </div>
  )
}

export default Settings
