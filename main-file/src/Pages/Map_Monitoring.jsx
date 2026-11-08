import RefreshButton from '../Components/RefreshButton';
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
import MapMonitoringLegend from '../Components/MapMonitoringLegend.jsx'
import { mapIssueColor } from '../data/mapIssueColor.js'
import '../Components/MapMonitoringPolish.css'

const navItems = [[layout, 'Dashboard', '/Dashboard'], [map, 'Map Monitoring', '/Map_Monitoring'], [document, 'Reports Management', '/Reports_Management'], [stats, 'Reports & Analytics', '/Reports_Analytics'], [bell, 'Alerts Management', '/Alerts_Management'], [apartment, 'Evacuation Centers', '/Evacuation_Centers'], [users, 'User Management', '/User_Management'], [clipboard, 'Audit Logs', '/Audit_Logs']]


const readableMapLabel = value => {
  const text = String(value || 'Unknown').replace(/_/g, ' ').toLowerCase();
  return text === 'limited' ? 'Limited access' : text.charAt(0).toUpperCase() + text.slice(1);
}
const displayPlaceName = value => String(value || '').replace(/\s*\(\s*([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)\s*\)\s*$/, (match, latitude, longitude) => Math.abs(Number(latitude)) <= 90 && Math.abs(Number(longitude)) <= 180 ? '' : match).trim() || 'Location not recorded'
const mapBadgeTone = item => ({ '#0284c7':'information', '#16a34a':'success', '#147d58':'success', '#f59e0b':'warning', '#dc2626':'danger' })[mapIssueColor(item)] || 'neutral'
const reviewBadgeTone = value => ({ verified:'success', approved:'success', pending:'warning', rejected:'danger', denied:'danger', resolved:'information' })[String(value || '').toLowerCase()] || 'neutral'
const layerLabel = { flood: 'Flood report', road: 'Road report', center: 'Evacuation center' }
const layerSymbol = { flood: 'F', road: 'R', center: 'C' }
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
          <div className="data-toolbar mm-filter-toolbar"><input aria-label="Search locations" placeholder="Search location or description" value={query} onChange={e => setQuery(e.target.value)} />
          <select aria-label="Map layer" value={kind} onChange={e => setKind(e.target.value)}><option value="all">All layers</option><option value="flood">Flood reports (F)</option><option value="road">Roads (R)</option><option value="center">Centers (C)</option></select>
          <select aria-label="Verification" value={review} onChange={e => setReview(e.target.value)}><option value="all">All review statuses</option><option value="verified">Verified</option><option value="pending">Pending</option></select>
          <RefreshButton label="Refresh" loading={loading} onClick={refresh} /></div>
          {error && <p className="data-error" role="alert">{error.message} Previously loaded records may be out of date.</p>}
          <div className="mm-sync-row"><p className="data-status">{visible.length} matching Balagtas records · {visible.filter(item => item.position).length} mapped · {visible.filter(item => !item.position).length} without coordinates</p>{data.syncedAt && <p className="data-status">Last synchronized: {timestamp(data.syncedAt)}{error ? ' · Showing the last complete update' : ''}</p>}</div>
        </section>
        <section className="mm-map-panel"><div className="mm-map-card">
          <div className="mm-map-heading"><h2>Balagtas situation map</h2><span>Flood reports, roads and evacuation centers</span></div>
          <div className="mm-live-canvas"><LiveMap records={visible} selectedId={selectedMarker} onSelect={setSelectedMarker} municipalityOnly /></div>
          <MapMonitoringLegend />
        </div></section>
        <aside className="mm-feed mm-record-panel" aria-label="Location records">
          <div className="mm-record-panel-heading"><h2>Locations <span>{visible.length}</span></h2><p>Select a record to view its location on the map.</p></div>
          <div className="map-records">
            {!visible.length && !loading && <p className="mm-record-empty">No locations match the filters.</p>}
            {loading && !visible.length && <p className="mm-record-empty" role="status">Loading location records...</p>}
            {visible.map(item => <button type="button" className="map-record" key={item.id} aria-pressed={selectedMarker === item.id} onClick={() => setSelectedMarker(current => current === item.id ? null : item.id)}>
              <span className="mm-record-title"><span className="mm-record-symbol" aria-hidden="true">{layerSymbol[item.kind]}</span><strong>{displayPlaceName(item.title)}</strong></span>
              <span className={'mm-record-status mm-status-' + mapBadgeTone(item)}><i style={{background:mapIssueColor(item)}} aria-hidden="true" />{readableMapLabel(item.status)}</span>
              <span className="mm-record-meta"><span>{layerLabel[item.kind] || item.kind}</span>{item.review && <span className={'mm-record-review mm-status-' + reviewBadgeTone(item.review)} title="Review status">{readableMapLabel(item.review)}</span>}</span>
              {item.description && <span className="mm-record-description">{item.description}</span>}
              {item.locationSource && item.locationSource !== 'Recorded incident pin' && <span className="mm-record-location"><small>{item.locationSource}</small></span>}

            </button>)}
          </div>
        </aside>
      </main>
    </div>
  )
}

export default Map_Monitoring
