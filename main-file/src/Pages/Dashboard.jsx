import ScanIcon from '../Components/ScanIcon';
import DataUpdateStatus from '../Components/DataUpdateStatus';
import RefreshButton from '../Components/RefreshButton';
import React, { useMemo, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import '../Components/Dashboard.css'
import '../Components/DashboardAccuracy.css'
import '../Components/FunctionalData.css'
import '../Components/DashboardOverview.css'
import { roadOverview } from '../data/dashboardOverview'
import { MapLegend, RoadOverview, CenterSummary } from '../Components/DashboardMonitoringPanels'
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
import help from '../Components/Assets/interrogation.png'
import settings from '../Components/Assets/settings.png'
import exit from '../Components/Assets/exit.png'
import warning from '../Components/Assets/warning.png'
import home from '../Components/Assets/home.png'
import marker from '../Components/Assets/marker.png'
import rain from '../Components/Assets/raindrops.png'
import { useDatabaseResource } from '../data/useDatabaseResource.js'
import { useEmergencyMode } from '../api/useEmergencyMode.js'

import LiveMap from '../Components/LiveMap.jsx'
import WaterChart from '../Components/WaterLevelChart.jsx'
import { monitoringRecords } from '../data/monitoring.js'
import { useMonitoringResource } from '../data/useMonitoringResource.js'
import { isPointInBalagtas } from '../data/balagtasBoundary.js'
const navItems = [[layout, 'Dashboard', '/Dashboard'], [map, 'Map Monitoring', '/Map_Monitoring'], [document, 'Reports Management', '/Reports_Management'], [stats, 'Reports & Analytics', '/Reports_Analytics'], [bell, 'Alerts Management', '/Alerts_Management'], [apartment, 'Evacuation Centers', '/Evacuation_Centers'], [users, 'User Management', '/User_Management'], [clipboard, 'Audit Logs', '/Audit_Logs']]
const barangays = [['San Juan', 'critical', 100, '45 fam.'], ['Wawa', 'high', 84, '38 fam.'], ['Longos', 'high', 71, '32 fam.'], ['Panginay', 'medium', 57, '26 fam.'], ['Pulong Gubat', 'medium', 46, '21 fam.'], ['Borol 1st', 'low', 31, '14 fam.'], ['Santol', 'low', 25, '11 fam.'], ['Dalig', 'low', 18, '8 fam.'], ['Borol 2nd', 'low', 14, '5 fam.']]

const emptyDashboard = {}
const formatDate = value => {
  const date = new Date(value?._seconds !== undefined ? value._seconds * 1000 : value?.seconds !== undefined ? value.seconds * 1000 : value)
  return value && Number.isFinite(date.getTime()) ? date.toLocaleString('en-PH', { timeZone: 'Asia/Manila' }) : 'Not recorded'
}

const alertTone = priority => ({ critical: 'critical', high: 'warning', warning: 'warning', normal: 'information', information: 'information', low: 'information' }[String(priority || '').toLowerCase()] || 'neutral')
const Dashboard = () => {
  const navigate = useNavigate()
  const [mapLegendOpen, setMapLegendOpen] = useState(() => window.innerWidth > 900)
  React.useEffect(() => {
    if (!window.matchMedia) return undefined
    const media = window.matchMedia('(min-width: 901px)')
    const update = () => setMapLegendOpen(media.matches)
    update(); media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  const [waterSeries,setWaterSeries] = useState('')
  const { isEmergencyActive, toggleEmergency: setIsEmergencyActive } = useEmergencyMode()
  const mapResource = useMonitoringResource()
  const mapRecords = useMemo(() => monitoringRecords(mapResource.data), [mapResource.data])
  const balagtasMapRecords = useMemo(() => mapRecords.filter(item => item.position && isPointInBalagtas({ latitude: item.position[0], longitude: item.position[1] })), [mapRecords])
  const resource = useDatabaseResource('dashboard', emptyDashboard)
  const weatherResource = useDatabaseResource('dashboard/weather', emptyDashboard)
  const weather = weatherResource.data
  const weatherReady = Boolean(weather?.observedAt) && Date.now() - Date.parse(weather.observedAt) <= 2 * 3600000 && Date.parse(weather.observedAt) <= Date.now() + 15 * 60000
  const weatherNumber = (value, unit) => weatherReady && typeof value === 'number' && Number.isFinite(value) ? value.toLocaleString('en-PH', { maximumFractionDigits: 1 }) + unit : '—'
  const data = resource.data
  const waterTrend = data.waterTrend?.series?.find(item=>item.id===(waterSeries || data.waterTrend.defaultSeries)) || data.waterTrend
  const ready = Boolean(data?.updatedAt)
  const roads = useMemo(() => roadOverview(mapResource.data, mapRecords), [mapResource.data, mapRecords])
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
      <GlobalSearch className="search-bar" />
      <div className="header-right"><button type="button" className={`emergency emergency-toggle${isEmergencyActive ? ' is-active' : ''}`} onClick={() => setIsEmergencyActive((current) => !current)}><img src={warning} alt="" /><span><b>{isEmergencyActive ? 'Deactivate Emergency' : 'Activate Emergency'}</b><small>Mobile App Mode</small></span></button><Notification><button type="button" className="notification" aria-label="2 unread notifications"><img src={bell} alt="" /><i>2</i></button></Notification><Profile_Overlay onLogout={() => navigate('/Login')}><img src={user} alt="Admin User" className="avatar" /><span className="admin"><b>Admin User</b><small>System Administrator</small></span></Profile_Overlay></div>
    </header>

    <main className="dashboard-main">
      <section className="situation-head"><div><h1>Situation Overview</h1><p>Flood and emergency monitoring in Balagtas.</p></div><div className="dashboard-update"><DataUpdateStatus resource={resource} /><RefreshButton label="Refresh dashboard" loading={resource.loading || weatherResource.loading} onClick={() => { resource.refresh(); weatherResource.refresh() }} /></div></section>
      {resource.error && <p className="data-error" role="alert">{resource.error.message}{ready ? ' Showing the last successfully loaded records.' : ''}</p>}
      <section className="stat-grid">{cards.map(([icon, title, value, note, tone]) => <article className={'stat-card ' + tone} key={title}><div className="stat-top"><i><img src={icon} alt="" /></i><em>{resource.error ? 'Update unavailable' : ready ? 'Recorded' : 'Unavailable'}</em></div><p>{title}</p><h2>{value}</h2><span className="stat-note">{note}</span></article>)}</section>
      <section className="panel bottom-map">
        <div className="recorded-map-heading"><div><h2>Flood and Emergency Situation Map</h2></div><button type="button" className="dashboard-map-action" onClick={() => navigate('/Map_Monitoring')}>Open full map ›</button></div>
        <div className="data-toolbar db-map-toolbar"><RefreshButton label="Refresh locations" loading={mapResource.loading} onClick={mapResource.refresh} /><span className="db-map-count">{balagtasMapRecords.length} Mapped Locations</span>{mapRecords.some(item => !item.position) && <span className="db-map-missing">{mapRecords.filter(item => !item.position).length} without coordinates</span>}<DataUpdateStatus resource={mapResource} showLocation={false} /></div>
        {mapResource.error && <p className="data-error" role="alert">{mapResource.error.message}</p>}
        <div className="db-map-layout"><div className="db-map-canvas"><LiveMap records={balagtasMapRecords} municipalityOnly fitBoundaryOnResize fitIcon={<ScanIcon />} /></div><details className="db-map-legend-panel" open={mapLegendOpen} onToggle={event => setMapLegendOpen(event.currentTarget.open)}><summary>Map legend</summary><MapLegend /></details></div>
      </section>
      <section className="db-section" aria-labelledby="db-flood-heading"><div className="db-section-heading"><h2 id="db-flood-heading">Flood Monitoring</h2><p>Reported conditions and barangay distribution</p></div><div className="db-two-column"><article className="panel barangay-panel"><div className="panel-head"><div><h2>Affected Barangays <span className="dashboard-sample">Sample data</span></h2></div><button type="button" onClick={() => navigate('/Map_Monitoring')}>Map view ›</button></div><div className="barangay-list">{barangays.map(([name, level, amount, people]) => <div key={name}><span><b>{name}</b><em className={level}>{level}</em></span><i><i className={level} style={{width: amount + '%'}} /></i><strong>{people}</strong></div>)}</div><div className="mini-bars">{barangays.map(([name,,amount]) => <span key={name} style={{height: amount + '%'}}><i>{name}</i></span>)}</div></article><article className="panel trend-panel"><div className="panel-head"><div><h2>Reported Water Levels — 24-Hour Trend</h2><p>Verified reports · Balagtas · Manila time</p></div><label className="db-trend-source"><span>Report source</span><span className="db-trend-select-wrap"><span className="db-trend-select-size" aria-hidden="true">{(waterSeries || data.waterTrend?.defaultSeries || "flood") === "road" ? "Road flooding categories" : "Flood report depths"}</span><select aria-label="Water trend source" value={waterSeries || data.waterTrend?.defaultSeries || "flood"} onChange={event=>setWaterSeries(event.target.value)}><option value="flood">Flood report depths</option><option value="road">Road flooding categories</option></select></span></label></div><div className="db-chart-scroll"><WaterChart trend={waterTrend} /></div></article></div></section>
      <section className="db-section" aria-labelledby="db-conditions-heading"><div className="db-section-heading"><h2 id="db-conditions-heading">Current Conditions</h2><p>Weather estimates and validated road updates</p></div><div className="db-two-column db-current-conditions"><article className="panel weather">
          <h2><span>☁</span>Weather Conditions <span className="dashboard-sample">{weatherResource.error ? "Update unavailable" : weather.status === "stale" ? "Cached estimate" : "Model estimate"}</span></h2>
          <div className="weather-current">
            <span aria-hidden="true" style={{ fontSize: 38, lineHeight: 1 }}>{weatherReady ? weather.icon : "☁️"}</span>
            <div className="weather-temperature"><small>Balagtas, Bulacan</small><strong>{weatherNumber(weather.temperatureC, "°C")}</strong><b>{weatherReady ? weather.condition : "Weather unavailable"}</b></div>
            <div className="weather-detail"><span><b>{weatherNumber(weather.rain24hMm, " mm")}</b>Rainfall (24h)</span><span><b>{weatherNumber(weather.windKmh, " km/h")}</b>Wind speed</span><span><b>{weatherNumber(weather.humidity, "%")}</b>Humidity</span></div>
          </div>
          <div className="weather-metrics">
            <span><i className="humidity-icon" aria-hidden="true" /><small>Humidity</small><b>{weatherNumber(weather.humidity, "%")}</b></span>
            <span><i className="wind-icon" aria-hidden="true" /><small>Wind</small><b>{weatherNumber(weather.windKmh, " km/h")}</b></span>
            <span><i className="rainfall-icon" aria-hidden="true" /><small>Rain (24h)</small><b>{weatherNumber(weather.rain24hMm, " mm")}</b></span>
            <span><i className="visibility-icon" aria-hidden="true" /><small>Visibility</small><b>{weatherNumber(weather.visibilityKm, " km")}</b></span>
          </div>
          <p className="dashboard-sample-note">{weatherResource.error ? weatherResource.error.message + (weatherReady ? " Showing a dated cached estimate. " : " ") : weather.error ? weather.error + " " : ""}{weatherReady ? `Model time: ${formatDate(weather.observedAt)} (Manila). ` : ""}<a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> · Balagtas model estimates, not local station measurements.</p>
        </article><RoadOverview overview={roads} resource={mapResource} formatDate={formatDate} onMap={() => navigate('/Map_Monitoring')} /></div></section>
      <section className="db-section" aria-labelledby="db-operations-heading"><div className="db-section-heading"><h2 id="db-operations-heading">Emergency Operations</h2><p>Evacuation centers and active alerts</p></div><div className="db-two-column db-emergency-operations"><article className="panel centers-panel"><div className="panel-head"><div><h2>Evacuation Centers</h2><p>{number(data.evacuationCenters?.totalOccupied)} recorded occupants / {number(data.evacuationCenters?.totalCapacity)} recorded capacity</p></div><button type="button" onClick={() => navigate('/Evacuation_Centers')}>Manage ›</button></div><CenterSummary centers={centers} ready={ready} /><div className="center-list">{!centers.length && <p className="dashboard-empty">{emptyText}</p>}{centers.map(center => { const percent = center.capacity > 0 ? Math.round(center.occupied / center.capacity * 100) : null; return <article key={center.id}><div><h3 data-no-translate>{center.name}</h3><span>{center.occupied} occupants / {center.capacity > 0 ? center.capacity + ' capacity' : 'capacity not recorded'}</span></div><em>{center.status}</em><small>{percent === null ? '—' : percent + '%'}</small>{percent !== null && <i><i style={{width: Math.min(percent, 100) + '%', background: '#3574c9'}} /></i>}</article> })}</div></article><article className="panel alerts-panel"><div className="panel-head"><h2>Recent Active Alerts</h2><button type="button" onClick={() => navigate('/Alerts_Management')}>View all ›</button></div><div className="recent-list">{!alerts.length && <p className="dashboard-empty">{emptyText}</p>}{alerts.map(alert => <article key={alert.id}><div><h3 data-no-translate>{alert.title}</h3><span className={`dashboard-alert-badge ${alertTone(alert.priority)}`}>{alert.priority || 'Not specified'}</span><p data-no-translate>{alert.message}</p><time>{formatDate(alert.publishedAt)} (Manila)</time></div></article>)}</div><button type="button" className="send-alert" onClick={() => navigate('/Alerts_Management')}>Create alert</button></article></div></section>
    </main>
  </div>
)
}

export default Dashboard
