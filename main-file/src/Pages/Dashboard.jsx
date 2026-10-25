import React, { useMemo } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import '../Components/Dashboard.css'
import '../Components/DashboardAccuracy.css'
import '../Components/FunctionalData.css'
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
import car from '../Components/Assets/car.png'
import home from '../Components/Assets/home.png'
import marker from '../Components/Assets/marker.png'
import rain from '../Components/Assets/raindrops.png'
import { useDatabaseResource } from '../data/useDatabaseResource.js'
import { useEmergencyMode } from '../api/useEmergencyMode.js'

import LiveMap from '../Components/LiveMap.jsx'
import { monitoringRecords } from '../data/monitoring.js'
import { useMonitoringResource } from '../data/useMonitoringResource.js'
const navItems = [[layout, 'Dashboard', '/Dashboard'], [map, 'Map Monitoring', '/Map_Monitoring'], [document, 'Reports Management', '/Reports_Management'], [stats, 'Reports & Analytics', '/Reports_Analytics'], [bell, 'Alerts Management', '/Alerts_Management'], [apartment, 'Evacuation Centers', '/Evacuation_Centers'], [users, 'User Management', '/User_Management'], [clipboard, 'Audit Logs', '/Audit_Logs']]
const barangays = [['San Juan', 'critical', 100, '45 fam.'], ['Wawa', 'high', 84, '38 fam.'], ['Longos', 'high', 71, '32 fam.'], ['Panginay', 'medium', 57, '26 fam.'], ['Pulong Gubat', 'medium', 46, '21 fam.'], ['Borol 1st', 'low', 31, '14 fam.'], ['Santol', 'low', 25, '11 fam.'], ['Dalig', 'low', 18, '8 fam.'], ['Borol 2nd', 'low', 14, '5 fam.']]

const WaterChart = () => (
  <svg className="water-chart" viewBox="0 0 920 235" preserveAspectRatio="none" aria-label="Water level chart">
    <defs><linearGradient id="water-area" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#4c88ed" stopOpacity=".2"/><stop offset="1" stopColor="#4c88ed" stopOpacity="0"/></linearGradient></defs>
    <g className="chart-grid"><path d="M40 18H900M40 76H900M40 134H900M40 192H900"/><path d="M40 18V192M162 18V192M284 18V192M406 18V192M528 18V192M650 18V192M772 18V192M900 18V192"/></g>
    <path className="area" d="M40 128C92 127 126 128 162 123S245 108 284 102S367 85 406 77S485 61 528 60S608 69 650 72S732 83 772 90S858 96 900 100V192H40Z"/>
    <path className="line" d="M40 128C92 127 126 128 162 123S245 108 284 102S367 85 406 77S485 61 528 60S608 69 650 72S732 83 772 90S858 96 900 100"/>
    <path className="axis" d="M40 18V192H900"/><path className="cursor" d="M772 18V192"/><circle cx="772" cy="90" r="4"/>
    <g className="chart-labels"><text x="29" y="195">0</text><text x="29" y="137">2</text><text x="29" y="79">4</text><text x="29" y="21">6</text><text x="40" y="211">00:00</text><text x="150" y="211">03:00</text><text x="272" y="211">06:00</text><text x="394" y="211">09:00</text><text x="516" y="211">12:00</text><text x="638" y="211">15:00</text><text x="760" y="211">18:00</text><text x="882" y="211">21:00</text></g>
    <g className="tooltip"><rect x="781" y="70" width="102" height="51" rx="6"/><text x="790" y="91">18:00</text><text x="790" y="108">Water Level: 3.5 m</text></g>
  </svg>
)


const emptyDashboard = {}
const formatDate = value => {
  const date = new Date(value?._seconds !== undefined ? value._seconds * 1000 : value?.seconds !== undefined ? value.seconds * 1000 : value)
  return value && Number.isFinite(date.getTime()) ? date.toLocaleString('en-PH', { timeZone: 'Asia/Manila' }) : 'Not recorded'
}

const Dashboard = () => {
  const navigate = useNavigate()
  const { isEmergencyActive, toggleEmergency: setIsEmergencyActive } = useEmergencyMode()
  const mapResource = useMonitoringResource()
  const mapRecords = useMemo(() => monitoringRecords(mapResource.data), [mapResource.data])
  const resource = useDatabaseResource('dashboard', emptyDashboard)
  const data = resource.data
  const ready = Boolean(data?.updatedAt)
  const number = value => ready && typeof value === 'number' ? value.toLocaleString() : '—'
  const centers = data?.evacuationCenters?.centers || []
  const alerts = data?.recentAlerts || []
  const cards = [
    [rain, 'Pending Reports', number(data.pendingReports), 'Awaiting review', 'water'],
    [marker, 'Total Reports', number(data.totalReports), 'Saved flood and road reports', 'families'],
    [home, 'Recorded Evacuees', number(data.evacuationCenters?.totalOccupied), 'Reported center occupancy', 'evacuees'],
    [bell, 'Active Alerts', number(data.activeAlerts), 'Published and not expired', 'sent'],
  ]
  const emptyText = resource.loading ? 'Loading saved records…' : resource.error ? 'Records are unavailable. Please retry.' : 'No records available.'

  return (
  <div className="dashboard">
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

    <main className="dashboard-main">
      <section className="situation-head"><div><h1>Situation Overview</h1><p>Balagtas, Bulacan — Emergency Management System</p></div><div className="live-status"><span>{resource.loading ? 'Loading…' : resource.error ? 'Update unavailable' : 'Saved records'}</span><b>{ready ? 'Retrieved ' + formatDate(data.updatedAt) + ' (Manila)' : 'No update available'}</b></div></section>
      <div className="data-toolbar"><button onClick={resource.refresh} disabled={resource.loading}>{resource.loading ? 'Loading…' : 'Refresh dashboard'}</button></div>
      {resource.error && <p className="data-error" role="alert">{resource.error.message}{ready ? ' Showing the last successfully loaded records.' : ''}</p>}
      <p className="data-status">Reports, alerts, centers and map locations use saved records. Charts and weather labeled Sample are layout previews, not current conditions.</p>
      <section className="stat-grid">{cards.map(([icon, title, value, note, tone]) => <article className={'stat-card ' + tone} key={title}><div className="stat-top"><i><img src={icon} alt="" /></i><em>{resource.error ? 'Update unavailable' : ready ? 'Recorded' : 'Unavailable'}</em></div><p>{title}</p><h2>{value}</h2><span className="stat-note">{note}</span></article>)}</section>
      <section className="overview-grid">
        <article className="panel trend-panel"><div className="panel-head"><div><h2>Water Level — 24-Hour Trend</h2><p>Monitoring preview</p></div><span className="dashboard-sample">Sample chart</span></div><WaterChart /><p className="dashboard-sample-note">Illustrative readings only. No live water-level source is connected.</p></article>
        <article className="panel alerts-panel"><div className="panel-head"><h2>Recent Active Alerts</h2><button type="button" onClick={() => navigate('/Alerts_Management')}>View all ›</button></div><div className="recent-list">{!alerts.length && <p className="dashboard-empty">{emptyText}</p>}{alerts.map(alert => <article key={alert.id}><div><h3>{alert.title}</h3><span>{alert.priority}</span><p>{alert.message}</p><time>{formatDate(alert.publishedAt)} (Manila)</time></div></article>)}</div><button type="button" className="send-alert" onClick={() => navigate('/Alerts_Management')}>Create alert</button></article>
      </section>
      <section className="lower-grid">
        <article className="panel barangay-panel"><div className="panel-head"><div><h2>Affected Barangays</h2><p className="dashboard-sample-note">Sample distribution — verified family totals are not available.</p></div><button type="button" onClick={() => navigate('/Map_Monitoring')}>Map view ›</button></div><div className="barangay-list">{barangays.map(([name, level, amount, people]) => <div key={name}><span><b>{name}</b><em className={level}>{level}</em></span><i><i className={level} style={{width: amount + '%'}} /></i><strong>{people}</strong></div>)}</div><div className="mini-bars">{barangays.map(([name,,amount]) => <span key={name} style={{height: amount + '%'}}><i>{name}</i></span>)}</div></article>
        <article className="panel centers-panel"><div className="panel-head"><div><h2>Evacuation Centers</h2><p>{number(data.evacuationCenters?.totalOccupied)} recorded occupants / {number(data.evacuationCenters?.totalCapacity)} recorded capacity</p></div><button type="button" onClick={() => navigate('/Evacuation_Centers')}>Manage ›</button></div><div className="center-list">{!centers.length && <p className="dashboard-empty">{emptyText}</p>}{centers.map(center => { const percent = center.capacity > 0 ? Math.round(center.occupied / center.capacity * 100) : null; return <article key={center.id}><div><h3>{center.name}</h3><span>{center.occupied} occupants / {center.capacity > 0 ? center.capacity + ' capacity' : 'capacity not recorded'}</span></div><em>{center.status}</em><small>{percent === null ? '—' : percent + '%'}</small>{percent !== null && <i><i style={{width: Math.min(percent, 100) + '%', background: '#3574c9'}} /></i>}</article> })}</div></article>
      </section>
      <section className="bottom-grid">
        <article className="panel weather">
          <h2><span>☁</span>Weather Conditions <span className="dashboard-sample">Sample</span></h2>
          <div className="weather-current">
            <img src={rain} alt="Heavy rain" />
            <div className="weather-temperature"><small>Balagtas, Bulacan</small><strong>28°C</strong><b>Heavy Rain</b></div>
            <div className="weather-detail"><span><b>112 mm</b>Rainfall (24h)</span><span><b>28 km/h</b>Wind speed</span><span><b>92%</b>Humidity</span></div>
          </div>
          <div className="weather-metrics">
            <span><i className="humidity-icon" aria-hidden="true" /><small>Humidity</small><b>85%</b></span>
            <span><i className="wind-icon" aria-hidden="true" /><small>Wind</small><b>12 km/h</b></span>
            <span><i className="rainfall-icon" aria-hidden="true" /><small>Rainfall</small><b>45 mm</b></span>
            <span><i className="visibility-icon" aria-hidden="true" /><small>Visibility</small><b>3 km</b></span>
          </div>
          <p className="dashboard-sample-note">Illustrative weather display only. No live weather source is connected.</p>
        </article>
        <article className="panel road-guide"><h2><img src={car} alt="" />Recorded Road Conditions</h2><div className="dashboard-unavailable"><strong>Check individual road reports</strong><p>The map shows saved reports and their review status. Missing reports do not establish that a road is safe or passable.</p><button type="button" onClick={() => navigate('/Map_Monitoring')}>Open road map ›</button></div></article>
      </section>

      <section className="panel bottom-map">
        <div className="recorded-map-heading"><div><h2>Municipality of Balagtas Map</h2><p>Recorded flood reports, roads and evacuation centers</p></div><button type="button" onClick={() => navigate('/Map_Monitoring')}>Open full map ›</button></div>
        <div className="data-toolbar"><button disabled={mapResource.loading} onClick={mapResource.refresh}>{mapResource.loading ? 'Loading…' : 'Refresh locations'}</button><span>{mapRecords.filter(item => item.position).length} mapped · {mapRecords.filter(item => !item.position).length} without coordinates</span></div>
        {mapResource.error && <p className="data-error" role="alert">{mapResource.error.message}</p>}
        {mapResource.data.syncedAt && <p className="data-status">Map last synchronized: {formatDate(mapResource.data.syncedAt)}</p>}
        <div style={{height:460}}><LiveMap records={mapRecords} /></div>
      </section>
    </main>
  </div>
)
}

export default Dashboard
