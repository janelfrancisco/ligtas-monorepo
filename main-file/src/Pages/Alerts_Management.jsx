import React, { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import '../Components/Alerts_Management.css'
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

const navItems = [[layout, 'Dashboard', '/Dashboard'], [map, 'Map Monitoring', '/Map_Monitoring'], [document, 'Reports Management', '/Reports_Management'], [stats, 'Reports & Analytics', '/Reports_Analytics'], [bell, 'Alerts Management', '/Alerts_Management'], [apartment, 'Evacuation Centers', '/Evacuation_Centers'], [users, 'User Management', '/User_Management'], [clipboard, 'Audit Logs', '/Audit_Logs']]
const alertTypes = ['Flood Warning', 'Evacuation Order', 'Road Closure', 'Weather Update', 'All Clear', 'Shelter Availability', 'Emergency Services', 'Custom Alert']
const barangays = ['Barangay Borol 1st', 'Barangay Borol 2nd', 'Barangay Dalig', 'Barangay Longos', 'Barangay Panginay', 'Barangay Pulong Gubat', 'Barangay San Juan', 'Barangay Santol', 'Barangay Wawa']
const protocol = ['Verify current water level and weather conditions', 'Assess severity and impact area', 'Prepare alert message following standard format', 'Review and approve alert content', 'Select target areas and recipients', 'Send alert and monitor delivery status']
const initialHistory = [
  { title: 'Critical Flood Warning', type: 'Evacuation Order', severity: 'Critical', message: 'Severe flooding expected in the next 2 hours. Evacuate immediately.', meta: 'June 2, 2026 • 12:00 PM • 1240 recipients • Barangay San Juan, Barangay Wawa, Barangay Longos' },
  { title: 'Road Closure Alert', type: 'Road Closure', severity: 'Warning', message: 'Balagtas-Guiguinto Road is now closed due to flooding.', meta: 'June 2, 2026 • 10:30 AM • 550 recipients • All Barangays' },
  { title: 'Weather Advisory', type: 'Weather Update', severity: 'Information', message: 'Heavy rain expected in the next 6 hours.', meta: 'June 2, 2026 • 08:00 AM • 350 recipients • All Barangays' },
]
const blankForm = { alertType: '', title: '', severity: 'Information', message: '', targets: [] }

const Alerts_Management = () => {
  const navigate = useNavigate()
  const [form, setForm] = useState(blankForm)
  const [history, setHistory] = useState(initialHistory)
  const [formNotice, setFormNotice] = useState('')
  const updateField = (field, value) => { setForm((current) => ({ ...current, [field]: value })); setFormNotice('') }
  const toggleTarget = (target) => {
    if (target === 'all') { updateField('targets', form.targets.length === barangays.length ? [] : barangays); return }
    updateField('targets', form.targets.includes(target) ? form.targets.filter((item) => item !== target) : [...form.targets, target])
  }
  const clearForm = () => { setForm(blankForm); setFormNotice('') }
  const sendAlert = (event) => {
    event.preventDefault()
    if (!form.alertType || !form.title || !form.message || !form.targets.length) { setFormNotice('Complete all required fields and select at least one target area.'); return }
    const recipients = form.targets.length === barangays.length ? 'All Barangays' : form.targets.join(', ')
    const timestamp = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date())
    setHistory((current) => [{ title: form.title, type: form.alertType, severity: form.severity, message: form.message, meta: timestamp + ' • ' + (form.targets.length === barangays.length ? 'All' : form.targets.length) + ' target area' + (form.targets.length === 1 ? '' : 's') + ' • ' + recipients }, ...current])
    setForm(blankForm); setFormNotice('Alert sent successfully and added to outgoing alert history.')
  }

  return <div className="alerts-page">
    <aside className="alerts-sidebar">
      <div>
        <NavLink className="alerts-brand" to="/Dashboard" aria-label="LigTAS Admin Panel home"><span><img src={shield} alt="" /></span><div><h2>LigTAS</h2><p>Admin Panel</p></div></NavLink>
        <nav className="alerts-nav" aria-label="Main navigation"><ul>{navItems.map(([icon, label, href]) => <li key={label}><NavLink to={href}><img src={icon} alt="" /><span>{label}</span></NavLink></li>)}</ul></nav>
      </div>
      <div className="alerts-sidebar-footer"><NavLink to="/Support"><img src={help} alt="" />Support</NavLink><NavLink to="/Settings"><img src={settings} alt="" />Settings</NavLink><button type="button" onClick={() => navigate('/Login')}><img src={exit} alt="" />Logout</button></div>
    </aside>

    <header className="alerts-header">
      <label className="alerts-search"><img src={search} alt="" /><input type="search" placeholder="Search reports, alerts, users, locations..." /></label>
      <div className="alerts-header-actions"><button type="button" className="alerts-emergency"><img src={warning} alt="" /><span><b>Activate Emergency</b><small>Mobile App Mode</small></span></button><button type="button" className="alerts-notification" aria-label="2 unread notifications"><img src={bell} alt="" /><i>2</i></button><img src={user} alt="Admin User" className="alerts-avatar" /><div className="alerts-admin"><b>Admin User</b><small>System Administrator</small></div></div>
    </header>

    <main className="alerts-main">
      <section className="alerts-title"><h1>Alerts Management</h1><p>Create, manage, and send emergency alerts to residents</p></section>
      <section className="alerts-layout">
        <div className="alerts-left-column">
          <form className="alert-form-card" onSubmit={sendAlert}>
            <h2><span aria-hidden="true">➤</span>Create New Alert</h2>
            <label className="alert-field"><span>Alert Type <b>*</b></span><select value={form.alertType} onChange={(event) => updateField('alertType', event.target.value)}><option value="">Select alert type...</option>{alertTypes.map((type) => <option value={type} key={type}>{type}</option>)}</select></label>
            <label className="alert-field"><span>Alert Title <b>*</b></span><input value={form.title} onChange={(event) => updateField('title', event.target.value)} placeholder="Enter alert title" /></label>
            <label className="alert-field"><span>Severity Level <b>*</b></span><select value={form.severity} onChange={(event) => updateField('severity', event.target.value)}><option>Information</option><option>Warning</option><option>Critical</option></select></label>
            <label className="alert-field alert-message-field"><span>Alert Message <b>*</b></span><textarea value={form.message} onChange={(event) => updateField('message', event.target.value)} placeholder="Enter detailed alert message" /></label>
            <fieldset className="target-field"><legend>Target Areas <b>*</b></legend><div className="target-grid">{barangays.map((barangay) => <label className="target-option" key={barangay}><input type="checkbox" checked={form.targets.includes(barangay)} onChange={() => toggleTarget(barangay)} /><span>{barangay}</span></label>)}<label className="target-option target-all"><input type="checkbox" checked={form.targets.length === barangays.length} onChange={() => toggleTarget('all')} /><span>All Barangays</span></label></div></fieldset>
            <div className="alert-form-actions"><button type="submit" className="send-alert-button"><span aria-hidden="true">➤</span>Send Alert</button><button type="button" className="clear-alert-button" onClick={clearForm}>Clear Form</button>{formNotice && <p className={formNotice.startsWith('Alert sent') ? 'form-notice success' : 'form-notice'} role="status">{formNotice}</p>}</div>
          </form>
          <section className="alert-history-card"><h2><span aria-hidden="true">↻</span>Outgoing Alert History</h2><div className="alert-history-list">{history.map((alert, index) => <article className={'history-alert ' + alert.severity.toLowerCase()} key={alert.title + index}><div className="history-heading"><h3>{alert.title}</h3><em>{alert.type}</em><strong>{alert.severity === 'Information' ? 'INFO' : alert.severity.toUpperCase()}</strong></div><p>{alert.message}</p><small>{alert.meta}</small></article>)}</div></section>
        </div>
        <aside className="alerts-right-column">
          <section className="alerts-side-card map-card"><h2><img src={marker} alt="" />Balagtas Map</h2><div className="balagtas-map" role="img" aria-label="Map of Balagtas with active alert locations"><div className="map-controls"><button type="button">+</button><button type="button">−</button></div><i className="map-pin pin-one" /><i className="map-pin pin-two" /><i className="map-pin pin-three" /><i className="map-pin pin-four" /><i className="map-pin pin-five" /><i className="map-pin pin-six" /><i className="map-pin pin-seven" /><i className="map-pin pin-eight" /><small>Leaflet | © OpenStreetMap contributors</small></div></section>
          <section className="alerts-side-card protocol-card"><h2><img src={warning} alt="" />Protocol Requirements</h2><ol>{protocol.map((item) => <li key={item}>{item}</li>)}</ol><div className="protocol-reminder"><span aria-hidden="true">ⓘ</span><div><b>Important Reminder</b><p>Always verify information before sending alerts. False alarms may reduce trust in the system.</p></div></div></section>
        </aside>
      </section>
    </main>
  </div>
}

export default Alerts_Management
