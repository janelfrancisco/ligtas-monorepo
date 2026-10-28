import { useMemo } from 'react'
import LiveMap from '../Components/LiveMap.jsx'
import { alertTargetRecords } from '../data/alertTargets.js'
import React, { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import '../Components/Alerts_Management.css'
import '../Components/Dashboard.css'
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
import user from '../Components/Assets/user.png'
import clipboard from '../Components/Assets/clipboard.png'
import help from '../Components/Assets/interrogation.png'
import settings from '../Components/Assets/settings.png'
import exit from '../Components/Assets/exit.png'
import search from '../Components/Assets/search.png'
import warning from '../Components/Assets/warning.png'
import marker from '../Components/Assets/marker.png'
import { createBlankAlert, toggleAlertTarget, updateAlertField } from '../Functions/Alerts_Management.js'
import { useDatabaseResource } from '../data/useDatabaseResource.js'
import { useEmergencyMode } from '../api/useEmergencyMode.js'
import { timestamp } from '../data/monitoring.js'

const navItems = [[layout, 'Dashboard', '/Dashboard'], [map, 'Map Monitoring', '/Map_Monitoring'], [document, 'Reports Management', '/Reports_Management'], [stats, 'Reports & Analytics', '/Reports_Analytics'], [bell, 'Alerts Management', '/Alerts_Management'], [apartment, 'Evacuation Centers', '/Evacuation_Centers'], [users, 'User Management', '/User_Management'], [clipboard, 'Audit Logs', '/Audit_Logs']]
const alertTypes = ['Flood Warning', 'Evacuation Order', 'Road Closure', 'Weather Update', 'All Clear', 'Shelter Availability', 'Emergency Services', 'Custom Alert']
const barangays = ['Barangay Borol 1st', 'Barangay Borol 2nd', 'Barangay Dalig', 'Barangay Longos', 'Barangay Panginay', 'Barangay Pulong Gubat', 'Barangay San Juan', 'Barangay Santol', 'Barangay Wawa']
const protocol = ['Verify current water level and weather conditions', 'Assess severity and impact area', 'Prepare alert message following standard format', 'Review and approve alert content', 'Select target areas and recipients', 'Send alert and monitor delivery status']
const emptyHistory = []
const emptyAutomation = {}
const blankForm = { alertType: '', title: '', severity: 'Information', message: '', targets: [] }


const Alerts_Management = () => {
  const navigate = useNavigate()
  const { isEmergencyActive, toggleEmergency: setIsEmergencyActive } = useEmergencyMode()
  const [form, setForm] = useState(createBlankAlert)
  const severityFromPriority = { Critical: 'Critical', High: 'Warning', Normal: 'Information' }
const formatAlertMeta = (value) => {
  return timestamp(value)
}
const transformAlert = (item) => {
  if (item.severity) return item
  return {
    id: item.id,
    title: item.title || 'Untitled Alert',
    type: item.category || item.alertType || 'Custom Alert',
    severity: severityFromPriority[item.priority] || 'Information',
    message: item.message || item.description || '',
    meta: formatAlertMeta(item.publishedAt || item.createdAt) + ' · ' + (Array.isArray(item.affectedAreas) && item.affectedAreas.length ? item.affectedAreas.join(', ') : 'Area not recorded') + ' · ' + (item.automatic ? 'Automatic' : 'Manual') + ' · ' + (item.status || 'Unknown'),
  }
}
const { data: historyBackendData, request: saveAlert, refresh: refreshAlerts, loading, error } = useDatabaseResource('alerts', emptyHistory)
const history = (Array.isArray(historyBackendData) ? historyBackendData : emptyHistory).map(transformAlert)
  const automation = useDatabaseResource('alerts/automation', emptyAutomation)
  const [formNotice, setFormNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const targetRecords = useMemo(() => alertTargetRecords(form.targets), [form.targets])
  const updateField = (field, value) => { setForm((current) => updateAlertField(current, field, value)); setFormNotice('') }
  const toggleTarget = (target) => {
    updateField('targets', toggleAlertTarget(form.targets, target, barangays))
  }
  const clearForm = () => { setForm(blankForm); setFormNotice('') }
   const sendAlert = async (event) => {
    event.preventDefault()
    if (submitting) return
    if (!form.alertType || !form.title.trim() || !form.message.trim() || !form.targets.length) { setFormNotice('Complete all required fields and select at least one target area.'); return }
    const priorityFromSeverity = { Critical: 'Critical', Warning: 'High', Information: 'Normal' }
    const barangayIdMap = {
      'Barangay Borol 1st': 'barangay_borol_1st', 'Barangay Borol 2nd': 'barangay_borol_2nd', 'Barangay Dalig': 'barangay_dalig',
      'Barangay Longos': 'barangay_longos', 'Barangay Panginay': 'barangay_panginay', 'Barangay Pulong Gubat': 'barangay_pulong_gubat',
      'Barangay San Juan': 'barangay_san_juan', 'Barangay Santol': 'barangay_santol', 'Barangay Wawa': 'barangay_wawa',
    }
    const barangayIds = form.targets.length === barangays.length ? [] : form.targets.map((name) => barangayIdMap[name]).filter(Boolean)
    setSubmitting(true)
    try {
    await saveAlert('', {
      method: 'POST',
      body: { category: form.alertType, priority: priorityFromSeverity[form.severity] || 'Normal', title: form.title, message: form.message, barangayIds, publish: true },
    })
    await refreshAlerts()
    setForm(blankForm); setFormNotice('Alert sent successfully and added to outgoing alert history.')
    } catch (error) { setFormNotice(error.message || 'Unable to send this alert. Please try again.') }
    finally { setSubmitting(false) }
  }

  return <div className="alerts-page">
    {error && <div role="alert" className="app-status-banner">{error.message} <button type="button" onClick={refreshAlerts}>Retry loading alerts</button></div>}
    {loading && <div role="status" className="app-status-banner">Loading alert history…</div>}
    <aside className="sidebar">
      <div>
        <NavLink className="brand" to="/Dashboard" aria-label="LigTAS Admin Panel home"><span><img src={shield} alt="" /></span><div><h2>LigTAS</h2><p>Admin Panel</p></div></NavLink>
        <nav className="nav-menu" aria-label="Main navigation"><ul>{navItems.map(([icon, label, href]) => <li key={label}><NavLink to={href}><img src={icon} alt="" /><span>{label}</span></NavLink></li>)}</ul></nav>
      </div>
      <div className="sidebar-footer"><NavLink to="/Support"><img src={help} alt="" />Support</NavLink><NavLink to="/Settings"><img src={settings} alt="" />Settings</NavLink><button type="button" onClick={() => navigate('/Login')}><img src={exit} alt="" />Logout</button></div>
    </aside>

    <header className="header">
      <label className="search-bar"><img src={search} alt="" /><input type="search" placeholder="Search reports, alerts, users, locations..." /></label>
      <div className="header-right"><button type="button" className={`emergency emergency-toggle${isEmergencyActive ? ' is-active' : ''}`} onClick={() => setIsEmergencyActive((current) => !current)}><img src={warning} alt="" /><span><b>{isEmergencyActive ? 'Deactivate Emergency' : 'Activate Emergency'}</b><small>Mobile App Mode</small></span></button><Notification><button type="button" className="notification" aria-label="2 unread notifications"><img src={bell} alt="" /><i>2</i></button></Notification><Profile_Overlay onLogout={() => navigate('/Login')}><img src={user} alt="Admin User" className="avatar" /><span className="admin"><b>Admin User</b><small>System Administrator</small></span></Profile_Overlay></div>
    </header>

    <main className="alerts-main">
      <section className="alerts-title"><h1>Alerts Management</h1><p>Monitor automatic resident advisories and send additional alerts when needed</p></section>
      <section className="alerts-layout">
        <div className="alerts-left-column">
          <section className="alert-form-card" aria-label="Automatic alert status">
            <h2>Automatic Resident Alerts</h2>
            {automation.loading ? <p role="status">Checking automatic alerts…</p> : automation.error ? <p role="alert">{automation.error.message}</p> : <>
              <p><strong>{automation.data.enabled ? automation.data.started && automation.data.reportsReady ? 'Automatic monitoring is running' : 'Automatic monitoring is starting' : 'Automatic monitoring is disabled'}</strong></p>
              <p>Recent verified flooding and closed or limited roads generate alerts for the affected barangay. Severe weather model conditions generate Balagtas-wide advisories. Repeated checks do not send the same alert again.</p>
              <p>{automation.data.pushDeliveryEnabled ? 'Phone push delivery is enabled for registered devices.' : 'Phone push delivery is disabled on the backend. Published alerts remain available in the mobile alert feed.'} Android Expo Go supports the feed; phone push notifications require an installed LigTAS build and notification permission.</p>
              {!automation.data.enabled && <p>Enable ENABLE_AUTOMATIC_ALERTS in the backend environment and restart it. Enable ENABLE_NOTIFICATION_WORKERS for phone push delivery.</p>}
              {automation.data.lastReportCheck && <small>Report check: {timestamp(automation.data.lastReportCheck)}. </small>}
              {automation.data.lastWeatherCheck && <small>Weather check: {timestamp(automation.data.lastWeatherCheck)}.</small>}
              {automation.data.error && <p role="alert">{automation.data.error}</p>}
            </>}
          </section>
          <form className="alert-form-card" onSubmit={sendAlert}>
            <h2><span aria-hidden="true">➤</span>Additional Manual Alert</h2>
            <label className="alert-field"><span>Alert Type <b>*</b></span><select value={form.alertType} onChange={(event) => updateField('alertType', event.target.value)}><option value="">Select alert type...</option>{alertTypes.map((type) => <option value={type} key={type}>{type}</option>)}</select></label>
            <label className="alert-field"><span>Alert Title <b>*</b></span><input value={form.title} onChange={(event) => updateField('title', event.target.value)} placeholder="Enter alert title" /></label>
            <label className="alert-field"><span>Severity Level <b>*</b></span><select value={form.severity} onChange={(event) => updateField('severity', event.target.value)}><option>Information</option><option>Warning</option><option>Critical</option></select></label>
            <label className="alert-field alert-message-field"><span>Alert Message <b>*</b></span><textarea value={form.message} onChange={(event) => updateField('message', event.target.value)} placeholder="Enter detailed alert message" /></label>
            <fieldset className="target-field"><legend>Target Areas <b>*</b></legend><div className="target-grid">{barangays.map((barangay) => <label className="target-option" key={barangay}><input type="checkbox" checked={form.targets.includes(barangay)} onChange={() => toggleTarget(barangay)} /><span>{barangay}</span></label>)}<label className="target-option target-all"><input type="checkbox" checked={form.targets.length === barangays.length} onChange={() => toggleTarget('all')} /><span>All Barangays</span></label></div></fieldset>
            <div className="alert-form-actions"><button type="submit" className="send-alert-button" disabled={submitting} aria-busy={submitting}><span aria-hidden="true">➤</span>{submitting ? 'Sending…' : 'Send Alert'}</button><button type="button" className="clear-alert-button" disabled={submitting} onClick={clearForm}>Clear Form</button>{formNotice && <p className={formNotice.startsWith('Alert sent') ? 'form-notice success' : 'form-notice'} role="status">{formNotice}</p>}</div>
          </form>
          <section className="alert-history-card"><h2><span aria-hidden="true">↻</span>Alert History</h2><div className="alert-history-list">{history.map((alert, index) => <article className={'history-alert ' + alert.severity.toLowerCase()} key={alert.id || alert.title + index}><div className="history-heading"><h3>{alert.title}</h3><em>{alert.type}</em><strong>{alert.severity === 'Information' ? 'INFO' : alert.severity.toUpperCase()}</strong></div><p>{alert.message}</p><small>{alert.meta}</small></article>)}</div></section>
        </div>
        <aside className="alerts-right-column">
          <section className="alerts-side-card map-card"><h2><img src={marker} alt="" />Balagtas Map</h2><div style={{height: 380}}><LiveMap records={targetRecords} onSelect={toggleTarget} /></div><p className="data-status">{form.targets.length} of {barangays.length} target areas selected. Click a marker or checkbox to select an area.</p><small>Markers show approximate barangay locations from the mobile app, not boundaries or flood conditions. Blue markers are selected.</small></section>
          <section className="alerts-side-card protocol-card"><h2><img src={warning} alt="" />Protocol Requirements</h2><ol>{protocol.map((item) => <li key={item}>{item}</li>)}</ol><div className="protocol-reminder"><span aria-hidden="true">ⓘ</span><div><b>Important Reminder</b><p>Always verify information before sending alerts. False alarms may reduce trust in the system.</p></div></div></section>
        </aside>
      </section>
    </main>
  </div>
}

export default Alerts_Management
