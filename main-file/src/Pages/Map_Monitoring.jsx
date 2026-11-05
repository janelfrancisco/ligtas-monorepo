import React, { useMemo, useState } from 'react'
import { NavLink, useNavigate, useSearchParams } from 'react-router-dom'
import '../Components/Map_Monitoring.css'
import Profile_Overlay from './Profile_Overlay.jsx'
import Notification from './Notification.jsx'
import GlobalSearch from '../Components/GlobalSearch.jsx'
import LiveMap from '../Components/LiveMap.jsx'
import { monitoringRecords, timestamp } from '../data/monitoring.js'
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
import warning from '../Components/Assets/warning.png'
import user from '../Components/Assets/user.png'

import { useMonitoringResource } from '../data/useMonitoringResource.js'
import { useEmergencyMode } from '../api/useEmergencyMode.js'
import { isPointInBalagtas } from '../data/balagtasBoundary.js'

const navItems = [[layout, 'Dashboard', '/Dashboard'], [map, 'Map Monitoring', '/Map_Monitoring'], [document, 'Reports Management', '/Reports_Management'], [stats, 'Reports & Analytics', '/Reports_Analytics'], [bell, 'Alerts Management', '/Alerts_Management'], [apartment, 'Evacuation Centers', '/Evacuation_Centers'], [users, 'User Management', '/User_Management'], [clipboard, 'Audit Logs', '/Audit_Logs']]


const Map_Monitoring = () => {
  const [selectedMarker, setSelectedMarker] = useState(null)
  const navigate = useNavigate()
  const { isEmergencyActive, toggleEmergency: setIsEmergencyActive } = useEmergencyMode()
  const { data, loading, error, refresh } = useMonitoringResource()
  const [query, setQuery] = useState('')
  const [searchParams] = useSearchParams()
  const incomingSearch = searchParams.get('search') || ''
  const [kind, setKind] = useState('all')
  const [review, setReview] = useState('all')
  const records = useMemo(() => monitoringRecords(data), [data])
  const balagtasRecords = useMemo(() => records.filter(item => {
    if (!item.position) return true
    return isPointInBalagtas({ latitude: item.position[0], longitude: item.position[1] })
  }), [records])
  React.useEffect(() => { if (incomingSearch) setQuery(incomingSearch) }, [incomingSearch])
  const visible = useMemo(() => balagtasRecords.filter(item => (kind === 'all' || kind === item.kind) && (review === 'all' || item.review.toLowerCase() === review || item.kind === 'center') && (item.title + ' ' + item.description).toLowerCase().includes(query.toLowerCase().trim())), [balagtasRecords, kind, review, query])

  return (
    <div className="mm-shell">
      <aside className="mm-sidebar"><div><NavLink className="mm-brand" to="/Dashboard" aria-label="LigTAS Admin Panel home"><span><img src={shield} alt="" /></span><div><h1>LigTAS</h1><p>Admin Panel</p></div></NavLink><nav className="mm-nav" aria-label="Main navigation"><ul>{navItems.map(([icon, label, href]) => <li key={label}><NavLink to={href}><img src={icon} alt="" /><span>{label}</span></NavLink></li>)}</ul></nav></div><div className="mm-side-footer"><NavLink to="/Support"><img src={help} alt="" />Support</NavLink><NavLink to="/Settings"><img src={settings} alt="" />Settings</NavLink><button type="button" onClick={() => navigate('/Login')}><img src={exit} alt="" />Logout</button></div></aside>
      <header className="mm-header"><GlobalSearch className="mm-search" /><div className="mm-header-actions"><button type="button" className={`mm-emergency emergency-toggle${isEmergencyActive ? ' is-active' : ''}`} onClick={() => setIsEmergencyActive((current) => !current)}><img src={warning} alt="" /><span><strong>{isEmergencyActive ? 'Deactivate Emergency' : 'Activate Emergency'}</strong><small>Mobile App Mode</small></span></button><Notification><button type="button" className="mm-notification" aria-label="2 unread notifications"><img src={bell} alt="" /><b>2</b></button></Notification><Profile_Overlay onLogout={() => navigate('/Login')}><img src={user} className="mm-avatar" alt="Admin User" /><span className="mm-user"><strong>Admin User</strong><small>System Administrator</small></span></Profile_Overlay></div></header>
      <main className="mm-workspace functional-map">
        <section className="mm-page-intro"><h1>Map Monitoring</h1><p>Reports and centers refresh every 15 seconds while this page is visible. Pins use the submitted location; approved issues highlight the nearby road.</p>
          <div className="data-toolbar"><input aria-label="Search locations" placeholder="Search location or description" value={query} onChange={e => setQuery(e.target.value)} />
          <select aria-label="Map layer" value={kind} onChange={e => setKind(e.target.value)}><option value="all">All layers</option><option value="flood">Flood reports (F)</option><option value="road">Roads (R)</option><option value="center">Centers (C)</option></select>
          <select aria-label="Verification" value={review} onChange={e => setReview(e.target.value)}><option value="all">All review statuses</option><option value="verified">Verified</option><option value="pending">Pending</option></select>
          <button disabled={loading} onClick={refresh}>{loading ? 'Loading…' : 'Refresh'}</button></div>
          {error && <p className="data-error" role="alert">{error.message} Previously loaded records may be out of date.</p>}
          <p className="data-status">{visible.length} matching Balagtas records · {visible.filter(item => item.position).length} mapped · {visible.filter(item => !item.position).length} without coordinates</p>
          {data.syncedAt && <p className="data-status">Last synchronized: {timestamp(data.syncedAt)}{error ? ' · Showing the last complete update' : ''}</p>}
        </section>
        <section className="mm-map-panel"><div className="mm-map-card"><LiveMap records={visible} selectedId={selectedMarker} onSelect={setSelectedMarker} municipalityOnly /></div></section>
        <aside className="mm-feed" aria-label="Location records"><h2>Locations</h2><p>F: flood report · R: road · C: center</p><p>Blue: flooding · Red: not passable · Orange: limited · Green: passable · Gray: no active approval</p><div className="map-records">
          {!visible.length && !loading && <p>No locations match the filters.</p>}
          {visible.map(item => <button className="map-record" key={item.id} aria-pressed={selectedMarker === item.id} onClick={() => setSelectedMarker(current => current === item.id ? null : item.id)}><strong>{item.title}</strong><span>{item.kind.toUpperCase()} · {item.status}</span><small>{item.review || 'Evacuation center'}</small><span>{item.description}</span><small>{item.locationSource}</small><small>{item.position ? item.position.map(value => value.toFixed(6)).join(', ') : 'Cannot place on map'}</small></button>)}
        </div></aside>
      </main>
    </div>
  )
}

export default Map_Monitoring
