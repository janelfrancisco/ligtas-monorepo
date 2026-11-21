import DeactivateAlertDialog from '../Components/DeactivateAlertDialog';
import {alertState,useAlertClock,manilaInput,validityPayload} from '../data/alertLifecycle';
import useConfirmation from '../hooks/useConfirmation';
import { prioritizeRecords } from '../data/prioritization';
import Pagination from "../Components/Pagination";
import { getSessionUser } from '../api/client.js'
import AlertHistoryDetails from '../Components/AlertHistoryDetails';
import LiveMap from '../Components/LiveMap.jsx'
import { alertTargetRecords } from '../data/alertTargets.js'
import marker from '../Components/Assets/marker.png'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, useNavigate, useSearchParams } from 'react-router-dom'
import '../Components/Alerts_Management.css'
import '../Components/Dashboard.css'
import Profile_Overlay from './Profile_Overlay.jsx'
import Notification from './Notification.jsx'
import shield from '../Components/Assets/ligtas-logo-on-dark.png'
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
// Compare saved IDs and human-readable area names without depending on their format.
const normalizeHistoryArea = value => String(value ?? '').toLowerCase()
  .replace(/^barangay[_\s-]*/, '').replace(/[_\s-]+/g, '')
  .replace(/1st/g, 'first').replace(/2nd/g, 'second')
const matchesHistoryBarangay = (alert, barangay) => {
  if (!barangay) return true
  if (alert.coverageArea === 'municipality' || alert.locationScope?.type === 'municipality') return true
  const areas = [
    ...(Array.isArray(alert.locationScope?.barangayIds) ? alert.locationScope.barangayIds : []),
    ...(Array.isArray(alert.barangayIds) ? alert.barangayIds : []),
    ...(Array.isArray(alert.affectedAreas) ? alert.affectedAreas : []),
    alert.barangayId,
  ]
  return areas.some(area => ['allbarangaysinbalagtas', 'allbarangays'].includes(normalizeHistoryArea(area))
    || normalizeHistoryArea(area) === normalizeHistoryArea(barangay))
}
const HistoryActionIcon = ({action}) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{({Edit:<><path d="m16 3 5 5L9 20l-6 1 1-6Z"/><path d="m14 5 5 5"/></>,Publish:<><path d="M12 16V3m-5 5 5-5 5 5"/><path d="M4 14v6h16v-6"/></>,Delete:<><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></>,Expire:<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,Deactivate:<><path d="M12 3v9"/><path d="M6 5a9 9 0 1 0 12 0"/></>})[action]}</svg>;
const blankForm = createBlankAlert()


const Alerts_Management = () => {
  const [confirm, confirmationDialog] = useConfirmation()
  const canManage = ['LGU_ADMIN', 'SUPER_ADMIN'].includes(getSessionUser()?.role)
  const [draftId, setDraftId] = useState(null)
  const pageTopRef = useRef(null)
  const alertFormRef = useRef(null)
  const alertTitleRef = useRef(null)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const incomingSearch = searchParams.get('search') || ''
  const createRequested = searchParams.get('create') === '1'
  useEffect(() => {
    if (!createRequested) return
    const frame = requestAnimationFrame(() => {
      pageTopRef.current?.scrollIntoView?.({ block: 'start', behavior: 'instant' })
      pageTopRef.current?.scrollTo?.({ top: 0, behavior: 'instant' })
      alertTitleRef.current?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [createRequested])
  const [historyQuery, setHistoryQuery] = useState('')
  const [historyStatus, setHistoryStatus] = useState('')
  const [historySeverity, setHistorySeverity] = useState('')
  const [historyBarangay, setHistoryBarangay] = useState('')
  const hasHistoryFilters = Boolean(historyQuery.trim() || historyStatus || historySeverity || historyBarangay)
  const resetHistoryFilters = () => {
    setHistoryQuery(''); setHistoryStatus(''); setHistorySeverity(''); setHistoryBarangay(''); setHistoryPage(1)
  }
  const [historyPage, setHistoryPage] = useState(1)
  const [historyPageSize, setHistoryPageSize] = useState(10)
  const [selectedHistoryId, setSelectedHistoryId] = useState(null)
  const closeHistory = useCallback(() => setSelectedHistoryId(null), [])
  useEffect(() => setHistoryPage(1), [historyQuery, historyStatus, historySeverity, historyBarangay, historyPageSize])
  useEffect(() => { if (incomingSearch) setHistoryQuery(incomingSearch) }, [incomingSearch])
  const emergencyMode = useEmergencyMode()
  const [form, setForm] = useState(createBlankAlert)
  const severityFromPriority = { Critical: 'Critical', High: 'Warning', Normal: 'Information', Low:'Low' }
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
  const now=useAlertClock(history)
  const editingRecord=history.find(alert=>alert.id===draftId)
  const editingPublished=Boolean(draftId && editingRecord && alertState(editingRecord,now)!=='draft')
  const editingReadOnly=Boolean(draftId && (!editingRecord || !['draft','published'].includes(alertState(editingRecord,now))))
  const [deactivating,setDeactivating]=useState(null)
  const closeDeactivation=useCallback(()=>setDeactivating(null),[])
  const deactivateAlert=async reason=>{if(!deactivating||!canManage)return;await saveAlert('/'+deactivating.id+'/'+(deactivating.lifecycleAction || 'deactivate'),{method:'PATCH',body:{reason}});if(draftId===deactivating.id){setDraftId(null);setForm(blankForm);}await refreshAlerts();setDeactivating(null);setFormNotice(deactivating.lifecycleAction === 'expire' ? 'Alert expired successfully.' : 'Alert deactivated successfully.');}

  const visibleHistory = useMemo(() => {
    const query = historyQuery.trim().toLowerCase()
    return prioritizeRecords(history).filter(alert => {
      const status = alertState(alert,now)
      // Older published alerts use active/monitoring; keep them in Published results.
      const statusMatches = !historyStatus || status === historyStatus
      return String(alert.title ?? '').toLowerCase().includes(query)
        && statusMatches
        && (!historySeverity || String(alert.severity).toLowerCase() === historySeverity.toLowerCase())
        && matchesHistoryBarangay(alert, historyBarangay)
    })
  }, [history, historyQuery, historyStatus, historySeverity, historyBarangay, now])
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
  const clearForm = () => { setForm(blankForm); setDraftId(null); setFormNotice('') }
   const sendAlert = async (event, publish = true) => {
    event.preventDefault()
    if (submitting || !canManage || editingReadOnly) return
    let validity;try{validity=validityPayload(form,editingRecord);}catch(error){setFormNotice(error.message);return}
    if (!form.alertType || !form.title.trim() || !form.message.trim() || !form.targets.length) { setFormNotice('Complete all required fields and select at least one target area.'); return }
    const priorityFromSeverity = { Critical: 'Critical', Warning: 'High', Information: 'Normal', Low:'Low' }
    const barangayIdMap = {
      'Barangay Borol 1st': 'barangay_borol_1st', 'Barangay Borol 2nd': 'barangay_borol_2nd', 'Barangay Dalig': 'barangay_dalig',
      'Barangay Longos': 'barangay_longos', 'Barangay Panginay': 'barangay_panginay', 'Barangay Pulong Gubat': 'barangay_pulong_gubat',
      'Barangay San Juan': 'barangay_san_juan', 'Barangay Santol': 'barangay_santol', 'Barangay Wawa': 'barangay_wawa',
    }
    const barangayIds = form.targets.length === barangays.length ? [] : form.targets.map((name) => barangayIdMap[name]).filter(Boolean)
    if (publish && !editingPublished && !await confirm({ title: 'Publish alert?', message: 'Publish this alert and notify the selected recipients?', confirmLabel: 'Publish alert' })) return
    setSubmitting(true)
    try {
    await saveAlert(draftId ? '/' + draftId : '', {
      method: draftId ? 'PATCH' : 'POST',
      body: { ...validity, ...(draftId?{expectedRevision:editingRecord?.revision || 0}:{}), category: form.alertType, priority: priorityFromSeverity[form.severity] || 'Normal', title: form.title, message: form.message, barangayIds, publish },
    })
    if (draftId && publish && !editingPublished) await saveAlert('/' + draftId + '/publish', { method: 'PATCH' })
    await refreshAlerts()
    setDraftId(null); setForm(blankForm); setFormNotice(editingPublished ? 'Alert updated successfully.' : publish ? 'Alert published successfully.' : 'Draft saved successfully.')
    } catch (error) { setFormNotice(error.message || 'Unable to send this alert. Please try again.') }
    finally { setSubmitting(false) }
  }

  const manageDraft = async (alert, action) => {
    if (submitting || !canManage) return
    if (action === 'Edit') {
      if(!['draft','published'].includes(alertState(alert,now)))return;
      const ids = alert.locationScope?.barangayIds || []
      setDraftId(alert.id)
      setForm({ alertType: alert.type, title: alert.title, message: alert.message, severity: alert.severity, validityMode:alert.validityMode || (alert.expiresAt?'scheduled':'manual'),expiration:manilaInput(alert.expiresAt), targets: ids.length ? barangays.filter(name => ids.includes('barangay_' + name.replace('Barangay ', '').toLowerCase().replaceAll(' ', '_'))) : [...barangays] })
      setFormNotice(alertState(alert,now)==='draft'?'Editing draft. Save changes or publish when ready.':'Editing published alert. Changes are recorded in Audit Logs.')
      alertTitleRef.current?.focus({ preventScroll: true })
      alertFormRef.current?.scrollIntoView?.({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
      return
    }
    if (!await confirm({ title: action + ' draft?', message: action === 'Delete' ? 'Permanently delete this draft?' : 'Publish this alert and notify the selected recipients?', confirmLabel: action + ' draft' })) return
    setSubmitting(true)
    try {
      await saveAlert('/' + alert.id + (action === 'Publish' ? '/publish' : ''), { method: action === 'Publish' ? 'PATCH' : 'DELETE' })
      if (draftId === alert.id) clearForm()
      await refreshAlerts()
      setFormNotice(action === 'Publish' ? 'Alert published successfully.' : 'Draft deleted successfully.')
    } catch (error) { setFormNotice(error.message || 'Unable to update draft.') }
    finally { setSubmitting(false) }
  }
  return <div className="alerts-page">{confirmationDialog}
    {error && <div role="alert" className="app-status-banner">{error.message} <button type="button" onClick={refreshAlerts}>Retry loading alerts</button></div>}
    {loading && <div role="status" className="app-status-banner">Loading alert history…</div>}
    <aside className="sidebar">
      <div>
        <NavLink className="brand" to="/Dashboard" aria-label="LigTAS Admin Panel home"><img className="app-brand-logo" src={shield} alt="LigTAS" /></NavLink>
        <nav className="nav-menu" aria-label="Main navigation"><ul>{navItems.map(([icon, label, href]) => <li key={label}><NavLink to={href} aria-label={label}><img src={icon} alt="" /><span>{label}</span></NavLink></li>)}</ul></nav>
      </div>
      <div className="sidebar-footer"><NavLink to="/Settings" aria-label="Settings"><img src={settings} alt="" />Settings</NavLink><button type="button" aria-label="Logout" onClick={() => navigate('/Login')}><img src={exit} alt="" />Logout</button></div>
    </aside>

    <header className="header"><h1 className="module-header-title">Alerts Management</h1>

      <div className="header-right"><EmergencyModeToggle className="emergency emergency-toggle" mode={emergencyMode} /><Notification><button type="button" className="notification" aria-label="2 unread notifications"><img src={bell} alt="" /><i>2</i></button></Notification><Profile_Overlay onLogout={() => navigate('/Login')}><img src={user} alt="Admin User" className="avatar" /><span className="admin"><b>Admin User</b><small>System Administrator</small></span></Profile_Overlay></div>
    </header>

    <main ref={pageTopRef} className="alerts-main">

      <section className="alerts-layout">
        <div className="alerts-left-column">
          <form ref={alertFormRef} className="alert-form-card" onSubmit={event => sendAlert(event)}>
            <h2><span aria-hidden="true">➤</span>{draftId ? editingPublished?'Edit Active Alert':'Edit Draft Alert' : 'Create Resident Alert'}</h2>
            <label className="alert-field"><span>Alert Type <b>*</b></span><select disabled={editingPublished || editingReadOnly} value={form.alertType} onChange={(event) => updateField('alertType', event.target.value)}><option value="">Select alert type...</option>{alertTypes.map((type) => <option value={type} key={type}>{type}</option>)}</select></label>
            <label className="alert-field"><span>Alert Title <b>*</b></span><input ref={alertTitleRef} disabled={editingReadOnly} value={form.title} onChange={(event) => updateField('title', event.target.value)} placeholder="Enter alert title" /></label>
            <label className="alert-field"><span>Severity Level <b>*</b></span><select disabled={editingReadOnly} value={form.severity} onChange={(event) => updateField('severity', event.target.value)}><option>Information</option><option>Warning</option><option>Critical</option><option>Low</option></select></label>
            <label className="alert-field alert-message-field"><span>Alert Message <b>*</b></span><textarea disabled={editingReadOnly} value={form.message} onChange={(event) => updateField('message', event.target.value)} placeholder="Enter detailed alert message" /></label>
            <label className="alert-field"><span>Alert Validity <b>*</b></span><select aria-label="Alert Validity" required value={form.validityMode} disabled={editingReadOnly} onChange={event=>updateField('validityMode',event.target.value)}><option value="">Select alert validity</option><option value="scheduled">Set Expiration Date &amp; Time</option><option value="manual">Until Manually Expired</option></select></label>
            {form.validityMode==='scheduled'&&<label className="alert-field"><span>Expiration (Asia/Manila) <b>*</b></span><input aria-label="Expiration (Asia/Manila)" type="datetime-local" required disabled={editingReadOnly} value={form.expiration} min={manilaInput(now)} onChange={event=>updateField('expiration',event.target.value)}/></label>}
            {editingReadOnly&&<p role="status" className="form-notice">This alert is read-only. Create a new alert to publish another warning.</p>}
            <fieldset className="target-field"><legend>Target Areas <b>*</b></legend><div className="target-grid">{barangays.map((barangay) => <label className="target-option" key={barangay}><input type="checkbox" disabled={editingReadOnly} checked={form.targets.includes(barangay)} onChange={() => toggleTarget(barangay)} /><span>{barangay}</span></label>)}<label className="target-option target-all"><input type="checkbox" checked={form.targets.length === barangays.length} onChange={() => toggleTarget('all')} /><span>All Barangays</span></label></div></fieldset>
            <div className="alert-form-actions"><button type="submit" className="send-alert-button" disabled={submitting || !canManage || editingReadOnly} aria-busy={submitting}><span aria-hidden="true">➤</span>{submitting ? 'Saving...' : editingPublished?'Save Changes':'Publish Alert'}</button>{!editingPublished && <button type="button" className="clear-alert-button" disabled={submitting || !canManage || editingReadOnly} onClick={event => sendAlert(event, false)}>Save as Draft</button>}<button type="button" className="clear-alert-button" disabled={submitting} onClick={clearForm}>Clear Form</button>{formNotice && <p className={formNotice.includes('successfully') ? 'form-notice success' : 'form-notice'} role="status">{formNotice}</p>}</div>
          </form>
        </div>
        <aside className="alerts-right-column">
          <section className="alerts-side-card map-card"><h2><img src={marker} alt="" />Balagtas Map</h2><div style={{height: 380}}><LiveMap records={targetRecords} onSelect={toggleTarget} municipalityOnly /></div><p className="data-status">{form.targets.length} of {barangays.length} target areas selected.</p></section>
          <section className="alerts-side-card protocol-card"><h2><img src={warning} alt="" />Protocol Requirements</h2><ol>{protocol.map((item) => <li key={item}>{item}</li>)}</ol><div className="protocol-reminder"><span aria-hidden="true">ⓘ</span><div><b>Important Reminder</b><p>Verify information before publishing. False alarms reduce public trust.</p></div></div></section>
        </aside>
          <section className="alert-history-card" aria-labelledby="alert-history-heading">
            <div className="alert-history-top"><h2 id="alert-history-heading"><svg className="alert-history-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 2.7-6.4L3 8M3 3v5h5M12 7v5l3 2" /></svg>Alert History</h2><label>Alerts per page<select aria-label="Alerts per page" value={historyPageSize} onChange={event => setHistoryPageSize(Number(event.target.value))}><option>10</option><option>25</option><option>50</option></select></label></div>
            <div className="alert-history-filters" role="group" aria-label="Alert history filters">
              <label className="history-title-search">Search by title<input type="search" value={historyQuery} onChange={event => setHistoryQuery(event.target.value)} placeholder="Search alert titles..." /></label>
              <label>Status<select value={historyStatus} onChange={event => setHistoryStatus(event.target.value)}><option value="">All</option><option value="draft">Draft</option><option value="published">Published</option><option value="expired">Expired</option><option value="deactivated">Deactivated</option></select></label>
              <label>Severity<select value={historySeverity} onChange={event => setHistorySeverity(event.target.value)}><option value="">All</option>{['Information', 'Warning', 'Critical'].map(severity => <option key={severity}>{severity}</option>)}</select></label>
              <label>Barangay<select value={historyBarangay} onChange={event => setHistoryBarangay(event.target.value)}><option value="">All Barangays</option>{barangays.map(barangay => <option key={barangay}>{barangay}</option>)}</select></label>
              <button type="button" className="clear-alert-button" onClick={resetHistoryFilters}>Reset Filters</button>
            </div>
            <div className="history-table-scroll"><table className="history-table" aria-label="Alert history"><thead><tr><th scope="col">Alert</th><th scope="col">Priority</th><th scope="col">Status</th><th scope="col">Published / Created</th><th scope="col">Actions</th></tr></thead><tbody>
              {pageHistory.map(alert => <tr key={alert.id} className="history-clickable-row" tabIndex={0} aria-label={'View alert details: '+alert.title} onClick={event=>{if(!event.target.closest('button'))setSelectedHistoryId(alert.id)}} onKeyDown={event=>{if(event.target===event.currentTarget&&['Enter',' '].includes(event.key)){event.preventDefault();setSelectedHistoryId(alert.id)}}}>
                <td><button type="button" className="history-alert-button history-table-preview" aria-label={'View alert: '+alert.title} onClick={()=>setSelectedHistoryId(alert.id)}><span className="history-title" data-no-translate>{alert.title}</span><span className="history-table-type">{alert.type}</span><span className="history-preview" data-no-translate>{alert.message.length>160?alert.message.slice(0,160).trimEnd()+'\u2026':alert.message}</span></button></td>
                <td><span className={'history-priority '+alert.severity.toLowerCase()}>{alert.severity==='Information'?'Information':alert.severity}</span></td>
                <td><span className={'history-status '+alertState(alert,now)}>{(alertState(alert,now)||'Unrecorded').replace(/^./,letter=>letter.toUpperCase())}</span></td>
                <td><time className="history-table-time">{(alert.publishedAt||alert.createdAt)?timestamp(alert.publishedAt||alert.createdAt):'Not recorded'}</time></td>
                <td>{['draft','published'].includes(alertState(alert,now))&&canManage?<div className="draft-history-actions" role="group" aria-label={'Actions for '+alert.title}>{(alertState(alert,now)==='draft'?['Publish','Edit','Delete']:['Edit','Expire','Deactivate']).map(action=><button type="button" className={'history-action-icon '+action.toLowerCase()} aria-label={action} title={action} key={action} disabled={submitting} onClick={()=>['Expire','Deactivate'].includes(action)?setDeactivating({...alert,lifecycleAction:action.toLowerCase()}):manageDraft(alert,action)}><HistoryActionIcon action={action}/></button>)}</div>:<span className="history-read-only">Read only</span>}</td>
              </tr>)}
            </tbody></table>{!pageHistory.length&&<p className="data-status">{hasHistoryFilters?'No alerts match your filters.':loading?'Loading alert history...':error?'Alert history is unavailable.':'No alerts recorded.'}</p>}</div>
            {visibleHistory.length > 0 && <Pagination total={visibleHistory.length} page={currentHistoryPage} pageSize={historyPageSize} onPageChange={setHistoryPage} noun="alerts" />}
          </section>
      </section>
    </main>
    {deactivating && <DeactivateAlertDialog alert={deactivating} action={deactivating.lifecycleAction} onClose={closeDeactivation} onConfirm={deactivateAlert}/>}
    {selectedHistoryId !== null && <AlertHistoryDetails alert={selectedHistory?{...selectedHistory,status:alertState(selectedHistory,now)}:null} onClose={closeHistory} />}
  </div>
}

export default Alerts_Management
