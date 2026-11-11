import AlertHistoryDetails from '../Components/AlertHistoryDetails';
import LiveMap from '../Components/LiveMap.jsx'
import { alertTargetRecords } from '../data/alertTargets.js'
import marker from '../Components/Assets/marker.png'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { NavLink, useNavigate, useSearchParams } from 'react-router-dom'
import '../Components/Alerts_Management.css'
import '../Components/Dashboard.css'
import Profile_Overlay from './Profile_Overlay.jsx'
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
import user from '../Components/Assets/user.png'
import clipboard from '../Components/Assets/clipboard.png'
import settings from '../Components/Assets/settings.png'
import exit from '../Components/Assets/exit.png'
import warning from '../Components/Assets/warning.png'
import { createBlankAlert, toggleAlertTarget, updateAlertField } from '../Functions/Alerts_Management.js'
import { useDatabaseResource } from '../data/useDatabaseResource.js'
import { useEmergencyMode } from '../api/useEmergencyMode.js'
import EmergencyModeToggle from '../Components/EmergencyModeToggle.jsx'
import { timestamp } from '../data/monitoring.js'

const navItems = [[layout, 'Dashboard', '/Dashboard'], [map, 'Map Monitoring', '/Map_Monitoring'], [document, 'Reports Management', '/Reports_Management'], [stats, 'Reports & Analytics', '/Reports_Analytics'], [bell, 'Alerts Management', '/Alerts_Management'], [apartment, 'Evacuation Centers', '/Evacuation_Centers'], [users, 'User Management', '/User_Management'], [clipboard, 'Audit Logs', '/Audit_Logs']]
const alertTypes = ['Flood Warning', 'Evacuation Order', 'Road Closure', 'Weather Update', 'All Clear', 'Shelter Availability', 'Emergency Services', 'Custom Alert']
const barangays = ['Barangay Borol 1st', 'Barangay Borol 2nd', 'Barangay Dalig', 'Barangay Longos', 'Barangay Panginay', 'Barangay Pulong Gubat', 'Barangay San Juan', 'Barangay Santol', 'Barangay Wawa']
const protocol = ['Verify current water level and weather conditions', 'Assess severity and impact area', 'Prepare alert message following standard format', 'Review and approve alert content', 'Select target areas and recipients', 'Send alert and monitor delivery status']
const emptyHistory = []
const blankForm = { alertType: '', title: '', severity: 'Information', message: '', targets: [] }


const Alerts_Management = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const incomingSearch = searchParams.get('search') || ''
  const [historyQuery, setHistoryQuery] = useState('')
  const [historyPage, setHistoryPage] = useState(1)
  const [historyPageSize, setHistoryPageSize] = useState(10)
  const [selectedHistoryId, setSelectedHistoryId] = useState(null)
  const closeHistory = useCallback(() => setSelectedHistoryId(null), [])
  useEffect(() => setHistoryPage(1), [historyQuery, historyPageSize])
  useEffect(() => { if (incomingSearch) setHistoryQuery(incomingSearch) }, [incomingSearch])
  const emergencyMode = useEmergencyMode()
  const [form, setForm] = useState(createBlankAlert)
  const severityFromPriority = { Critical: 'Critical', High: 'Warning', Normal: 'Information' }
const formatAlertMeta = (value) => {
  return timestamp(value)
}
const transformAlert = (item) => {
  if (item.severity) return { ...item, message: item.message || item.description || '', type: item.type || item.category || item.alertType || 'Custom Alert', displayId: item.displayId || item.id }
  return {
    ...item,
    id: item.id,
    displayId: typeof item.displayId === 'string' && item.displayId ? item.displayId : item.id,
    title: item.title || 'Untitled Alert',
    type: item.category || item.alertType || 'Custom Alert',
    severity: severityFromPriority[item.priority] || 'Information',
    message: item.message || item.description || '',
    meta: formatAlertMeta(item.publishedAt || item.createdAt) + ' · ' + (Array.isArray(item.affectedAreas) && item.affectedAreas.length ? item.affectedAreas.join(', ') : 'Area not recorded') + ' · ' + (item.automatic ? 'Automatic' : 'Manual') + ' · ' + (item.status || 'Unknown'),
  }
}
const { data: historyBackendData, request: saveAlert, refresh: refreshAlerts, loading, error } = useDatabaseResource('alerts', emptyHistory)
const history = (Array.isArray(historyBackendData) ? historyBackendData : emptyHistory).map(transformAlert)
  const visibleHistory = useMemo(() => {
    const query = historyQuery.trim().toLowerCase()
    return history.filter(alert => `${alert.displayId || ''} ${alert.id || ''} ${alert.title} ${alert.type} ${alert.severity} ${alert.message} ${alert.meta}`.toLowerCase().includes(query))
  }, [history, historyQuery])
  const historyPages = Math.max(1, Math.ceil(visibleHistory.length / historyPageSize))
  const currentHistoryPage = Math.min(historyPage, historyPages)
  const historyStart = (currentHistoryPage - 1) * historyPageSize
  const pageHistory = visibleHistory.slice(historyStart, historyStart + historyPageSize)
  const selectedHistory = history.find(alert => alert.id === selectedHistoryId) || null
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
      <div className="sidebar-footer"><NavLink to="/Settings"><img src={settings} alt="" />Settings</NavLink><button type="button" onClick={() => navigate('/Login')}><img src={exit} alt="" />Logout</button></div>
    </aside>

    <header className="header">
      <GlobalSearch className="search-bar" />
      <div className="header-right"><EmergencyModeToggle className="emergency emergency-toggle" mode={emergencyMode} /><Notification><button type="button" className="notification" aria-label="2 unread notifications"><img src={bell} alt="" /><i>2</i></button></Notification><Profile_Overlay onLogout={() => navigate('/Login')}><img src={user} alt="Admin User" className="avatar" /><span className="admin"><b>Admin User</b><small>System Administrator</small></span></Profile_Overlay></div>
    </header>

    <main className="alerts-main">
      <section className="alerts-title"><h1>Alerts Management</h1><p>Create and review public safety alerts.</p></section>
      <section className="alerts-layout">
        <div className="alerts-left-column">
          <form className="alert-form-card" onSubmit={sendAlert}>
            <h2><span aria-hidden="true">➤</span>Create Resident Alert</h2>
            <label className="alert-field"><span>Alert Type <b>*</b></span><select value={form.alertType} onChange={(event) => updateField('alertType', event.target.value)}><option value="">Select alert type...</option>{alertTypes.map((type) => <option value={type} key={type}>{type}</option>)}</select></label>
            <label className="alert-field"><span>Alert Title <b>*</b></span><input value={form.title} onChange={(event) => updateField('title', event.target.value)} placeholder="Enter alert title" /></label>
            <label className="alert-field"><span>Severity Level <b>*</b></span><select value={form.severity} onChange={(event) => updateField('severity', event.target.value)}><option>Information</option><option>Warning</option><option>Critical</option></select></label>
            <label className="alert-field alert-message-field"><span>Alert Message <b>*</b></span><textarea value={form.message} onChange={(event) => updateField('message', event.target.value)} placeholder="Enter detailed alert message" /></label>
            <fieldset className="target-field"><legend>Target Areas <b>*</b></legend><div className="target-grid">{barangays.map((barangay) => <label className="target-option" key={barangay}><input type="checkbox" checked={form.targets.includes(barangay)} onChange={() => toggleTarget(barangay)} /><span>{barangay}</span></label>)}<label className="target-option target-all"><input type="checkbox" checked={form.targets.length === barangays.length} onChange={() => toggleTarget('all')} /><span>All Barangays</span></label></div></fieldset>
            <div className="alert-form-actions"><button type="submit" className="send-alert-button" disabled={submitting} aria-busy={submitting}><span aria-hidden="true">➤</span>{submitting ? 'Sending…' : 'Send Alert'}</button><button type="button" className="clear-alert-button" disabled={submitting} onClick={clearForm}>Clear Form</button>{formNotice && <p className={formNotice.startsWith('Alert sent') ? 'form-notice success' : 'form-notice'} role="status">{formNotice}</p>}</div>
          </form>
        </div>
        <aside className="alerts-right-column">
          <section className="alerts-side-card map-card"><h2><img src={marker} alt="" />Balagtas Map</h2><div style={{height: 380}}><LiveMap records={targetRecords} onSelect={toggleTarget} municipalityOnly /></div><p className="data-status">{form.targets.length} of {barangays.length} target areas selected.</p><small title="B1: Borol 1st; B2: Borol 2nd; D: Dalig; L: Longos; P: Panginay; PG: Pulong Gubat; SJ: San Juan; S: Santol; W: Wawa. Select a marker or checkbox to choose an area." tabIndex={0}>Barangay reference points, not incident locations. Blue markers are selected.</small></section>
          <section className="alerts-side-card protocol-card"><h2><img src={warning} alt="" />Protocol Requirements</h2><ol>{protocol.map((item) => <li key={item}>{item}</li>)}</ol><div className="protocol-reminder"><span aria-hidden="true">ⓘ</span><div><b>Important Reminder</b><p>Verify information before publishing. False alarms reduce public trust.</p></div></div></section>
        </aside>
          <section className="alert-history-card" aria-labelledby="alert-history-heading">
            <div className="alert-history-top"><h2 id="alert-history-heading"><svg className="alert-history-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 2.7-6.4L3 8M3 3v5h5M12 7v5l3 2" /></svg>Alert History</h2><label>Alerts per page<select aria-label="Alerts per page" value={historyPageSize} onChange={event => setHistoryPageSize(Number(event.target.value))}><option>10</option><option>25</option><option>50</option></select></label></div>
            <div className="alert-history-list">{pageHistory.length ? pageHistory.map(alert => <button type="button" className={'history-alert history-alert-button ' + alert.severity.toLowerCase()} key={alert.id} aria-label={'View alert: ' + alert.title} onClick={() => setSelectedHistoryId(alert.id)}>
              <span className="history-heading"><span className="history-title" data-no-translate>{alert.title}</span><strong>{alert.severity === 'Information' ? 'INFO' : alert.severity.toUpperCase()}</strong></span>
              <span className="history-brief-meta" data-no-translate><span>{alert.type}</span>{(alert.publishedAt || alert.createdAt) && <span>{timestamp(alert.publishedAt || alert.createdAt)}</span>}</span>
              <span className="history-preview" data-no-translate>{alert.message.length > 160 ? alert.message.slice(0,160).trimEnd() + '…' : alert.message}</span>
            </button>) : <p className="data-status">{historyQuery ? 'No alerts match your search.' : loading ? 'Loading alert history...' : error ? 'Alert history is unavailable.' : 'No alerts recorded.'}</p>}</div>
            {visibleHistory.length > 0 && <div className="alert-history-pagination"><span>Showing {historyStart + 1}–{Math.min(historyStart + historyPageSize,visibleHistory.length)} of {visibleHistory.length} alerts</span><div><button type="button" disabled={currentHistoryPage===1} onClick={() => setHistoryPage(currentHistoryPage - 1)}>Previous</button><span>Page {currentHistoryPage} of {historyPages}</span><button type="button" disabled={currentHistoryPage===historyPages} onClick={() => setHistoryPage(currentHistoryPage + 1)}>Next</button></div></div>}
          </section>
      </section>
    </main>
    {selectedHistoryId !== null && <AlertHistoryDetails alert={selectedHistory} onClose={closeHistory} />}
  </div>
}

export default Alerts_Management
