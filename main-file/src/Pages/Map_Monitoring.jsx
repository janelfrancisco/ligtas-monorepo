import React, { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import '../Components/Map_Monitoring.css'
import Profile_Overlay from './Profile_Overlay.jsx'
import Notification from './Notification.jsx'
import car from '../Components/Assets/car.png'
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
import search from '../Components/Assets/search.png'
import warning from '../Components/Assets/warning.png'
import user from '../Components/Assets/user.png'
import { getMarkerDetails } from '../Functions/Map_Monitoring.js'
import { useDatabaseResource } from '../data/useDatabaseResource.js'
import { useEmergencyMode } from '../api/useEmergencyMode.js'

const navItems = [[layout, 'Dashboard', '/Dashboard'], [map, 'Map Monitoring', '/Map_Monitoring'], [document, 'Reports Management', '/Reports_Management'], [stats, 'Reports & Analytics', '/Reports_Analytics'], [bell, 'Alerts Management', '/Alerts_Management'], [apartment, 'Evacuation Centers', '/Evacuation_Centers'], [users, 'User Management', '/User_Management'], [clipboard, 'Audit Logs', '/Audit_Logs']]

const placeholderFloodAlerts = [
  ['Barangay San Juan', 'Flooded - 1.4m depth', 'CRITICAL', '14.8139, 120.9135'],
  ['Barangay Wawa', 'Flooded - 1.2m depth', 'HIGH', '14.8181, 120.9047'],
  ['Barangay Longos', 'Flooded - 1.1m depth', 'HIGH', '14.8067, 120.9320'],
]

const placeholderRoadClosures = [
  ['Balagtas-Guiguinto Road (San Juan)', 'Deep flooding (1.5m) - NO VEHICLES', 'Closed: 2 hours ago'],
  ['San Juan Bridge', 'Water overflow (1.2m) - NO VEHICLES', 'Closed: 1 hour ago'],
  ['Longos Main Road', 'Severe flooding (1.1m) - Trucks only', 'Closed: 1 hour ago'],
  ['Panginay-Wawa Road', 'Moderate flooding (0.7m) - SUVs/Trucks only', 'Closed: 45 minutes ago'],
]

const placeholderVehicleGuidelines = [
  ['0 - 0.3m depth', 'All vehicles with caution', 'low'],
  ['0.3 - 0.6m depth', 'SUVs & trucks only', 'medium'],
  ['0.6 - 1.0m depth', 'Heavy trucks only', 'high'],
  ['1.0m+ depth', 'NO VEHICLES - ROAD CLOSED', 'critical'],
]

const mapPlaceholders = { floodAlerts: placeholderFloodAlerts, roadClosures: placeholderRoadClosures, vehicleGuidelines: placeholderVehicleGuidelines }

const MapArtwork = ({ selectedMarker, onSelectMarker, floodAlerts, roadClosures, vehicleGuidelines }) => (
  <div className="mm-map-artwork" role="img" aria-label="Flood monitoring map of Balagtas, Bulacan">
    <svg className="mm-map-lines" viewBox="0 0 1000 760" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <pattern id="mm-blocks" width="52" height="43" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)">
          <path d="M4 3h21v13H4zM30 2h16v19H30zM7 25h13v12H7zM28 27h20v11H28z" fill="none" stroke="#d5dfce" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="1000" height="760" fill="url(#mm-blocks)" opacity=".65" />
      <path className="mm-water" d="M-40 678C108 620 159 704 263 643c89-52 131-12 208-66 90-63 151-22 241-97 76-63 154-37 337-100v430H-40Z" />
      <path className="mm-river" d="M40 790C106 670 201 714 250 625c51-93-21-149 59-241 74-84 170-22 206-130 27-81-47-134 22-245" />
      <path className="mm-route major" d="M-55 466C125 424 160 382 284 417S495 458 579 369 794 271 1039 241" />
      <path className="mm-route major" d="M137 771C180 602 294 569 427 564s174-125 276-220C790 254 880 272 1045 170" />
      <path className="mm-route primary" d="M-31 300C130 324 175 250 285 294c86 34 90 126 216 90 111-32 155-166 292-96 77 39 119 7 223-72" />
      <path className="mm-route primary" d="M81 98c79 80 152 115 237 112 100-4 150 55 228 114 104 77 214 35 390 101" />
      <path className="mm-route secondary" d="M-10 583c117-67 213-33 296-127 63-72 148-95 228-34 96 73 163 38 248-20 76-51 153-11 250-57" />
      <path className="mm-route secondary" d="M95 704c48-81 102-128 182-126 121 3 129-75 193-120 58-41 158 7 242-45 79-49 116-117 252-87" />
      <path className="mm-route local" d="M25 203c112 39 152 28 210-16 76-57 150-20 189 31 50 65 109 60 186 17 88-50 146-33 258 30" />
      <path className="mm-route local" d="M-14 381c84-31 142-18 195 38 53 57 112 44 177-2 91-64 162-36 204 35 39 66 127 73 218 26 82-42 138-27 232 31" />
      <path className="mm-route local" d="M305 7c19 67 67 104 126 113 68 10 97 68 102 134 5 71 47 103 120 134 68 29 103 87 82 164" />
      <path className="mm-map-boundary" d="M59 147c121-91 256-95 343-29 80 61 205 63 288 15 90-53 192-15 257 63" />
      <path className="mm-map-boundary" d="M54 590c130-75 242-74 325-11 89 67 210 33 286-31 88-75 180-69 291-14" />
    </svg>

    <div className="mm-place mm-place-one">Balagtas</div><div className="mm-place mm-place-two">San Juan</div>
    <div className="mm-place mm-place-three">Wawa</div><div className="mm-place mm-place-four">Longos</div>
    <div className="mm-place mm-place-five">Panginay</div><div className="mm-place mm-place-six">Guiguinto</div>
    <div className="mm-place mm-place-seven">Bocaue</div><div className="mm-place mm-place-eight">Bulihan</div>

    <span className="mm-road-name road-name-one">MacArthur Highway</span><span className="mm-road-name road-name-two">Balagtas-Guiguinto Road</span>
    <span className="mm-road-name road-name-three">Manila North Road</span><span className="mm-river-name">Angat River</span>

    <button type="button" className={`mm-marker alert critical ${selectedMarker === 'San Juan' ? 'selected' : ''}`} style={{ left: '50%', top: '82%' }} onClick={() => onSelectMarker('San Juan')} aria-label="Critical flooding in Barangay San Juan"><span>!</span></button>
    <button type="button" className={`mm-marker alert warning ${selectedMarker === 'Wawa' ? 'selected' : ''}`} style={{ left: '48%', top: '78%' }} onClick={() => onSelectMarker('Wawa')} aria-label="High flood alert in Barangay Wawa"><span>!</span></button>
    <button type="button" className={`mm-marker alert warning ${selectedMarker === 'Longos' ? 'selected' : ''}`} style={{ left: '44%', top: '74%' }} onClick={() => onSelectMarker('Longos')} aria-label="High flood alert in Barangay Longos"><span>!</span></button>
    <button type="button" className="mm-marker caution" style={{ left: '39%', top: '68%' }} onClick={() => onSelectMarker('Panginay')} aria-label="Warning marker at Panginay"><span>!</span></button>
    <button type="button" className="mm-marker caution" style={{ left: '51%', top: '57%' }} onClick={() => onSelectMarker('Pulungan')} aria-label="Warning marker at Pulungan"><span>!</span></button>
    <button type="button" className="mm-marker info" style={{ left: '53%', top: '65%' }} onClick={() => onSelectMarker('Evacuation center')} aria-label="Evacuation center"><span>⌂</span></button>
    <button type="button" className="mm-marker info" style={{ left: '48%', top: '67%' }} onClick={() => onSelectMarker('Evacuation center')} aria-label="Evacuation center"><span>⌂</span></button>
    <button type="button" className="mm-marker info" style={{ left: '50%', top: '60%' }} onClick={() => onSelectMarker('Evacuation center')} aria-label="Evacuation center"><span>⌂</span></button>

    <div className="mm-zoom" aria-label="Map zoom controls"><button type="button" aria-label="Zoom in">+</button><button type="button" aria-label="Zoom out">−</button></div>
    <span className="mm-map-attribution">Leaflet | © OpenStreetMap contributors</span>
    {selectedMarker && <div className="mm-marker-tooltip"><strong>{selectedMarker}</strong><span>{getMarkerDetails(selectedMarker)}</span></div>}
  </div>
)

const Map_Monitoring = () => {
  const [selectedMarker, setSelectedMarker] = useState(null)
  const navigate = useNavigate()
  const { isEmergencyActive, toggleEmergency: setIsEmergencyActive } = useEmergencyMode()
  const { data: mapBackendData } = useDatabaseResource('map/monitoring', mapPlaceholders)
const mapData = { ...mapPlaceholders, ...mapBackendData }
const { floodAlerts, roadClosures, vehicleGuidelines } = mapData

  return (
    <div className="mm-shell">
      <aside className="mm-sidebar"><div><NavLink className="mm-brand" to="/Dashboard" aria-label="LigTAS Admin Panel home"><span><img src={shield} alt="" /></span><div><h1>LigTAS</h1><p>Admin Panel</p></div></NavLink><nav className="mm-nav" aria-label="Main navigation"><ul>{navItems.map(([icon, label, href]) => <li key={label}><NavLink to={href}><img src={icon} alt="" /><span>{label}</span></NavLink></li>)}</ul></nav></div><div className="mm-side-footer"><NavLink to="/Support"><img src={help} alt="" />Support</NavLink><NavLink to="/Settings"><img src={settings} alt="" />Settings</NavLink><button type="button" onClick={() => navigate('/Login')}><img src={exit} alt="" />Logout</button></div></aside>
      <header className="mm-header"><label className="mm-search"><img src={search} alt="" /><input type="search" placeholder="Search reports, alerts, users, locations..." /></label><div className="mm-header-actions"><button type="button" className={`mm-emergency emergency-toggle${isEmergencyActive ? ' is-active' : ''}`} onClick={() => setIsEmergencyActive((current) => !current)}><img src={warning} alt="" /><span><strong>{isEmergencyActive ? 'Deactivate Emergency' : 'Activate Emergency'}</strong><small>Mobile App Mode</small></span></button><Notification><button type="button" className="mm-notification" aria-label="2 unread notifications"><img src={bell} alt="" /><b>2</b></button></Notification><Profile_Overlay onLogout={() => navigate('/Login')}><img src={user} className="mm-avatar" alt="Admin User" /><span className="mm-user"><strong>Admin User</strong><small>System Administrator</small></span></Profile_Overlay></div></header>
      <main className="mm-workspace">
        <section className="mm-page-intro"><h1>Map Monitoring</h1><p>Real-time monitoring of flooded areas and road closures</p></section>
        <section className="mm-map-panel"><div className="mm-map-card"><header className="mm-map-card-heading"><h2>Balagtas, Bulacan - Interactive Map</h2></header><MapArtwork selectedMarker={selectedMarker} onSelectMarker={setSelectedMarker} {...mapData} /><footer className="mm-map-footer"><b>Severity Levels:</b><span><i className="low" />Low</span><span><i className="medium" />Medium</span><span><i className="high" />High</span><span><i className="critical" />Critical</span></footer></div></section>
        <aside className="mm-feed" aria-label="Active incident information"><section className="mm-feed-card flood-feed"><div className="mm-feed-heading"><span className="mm-section-icon water-icon">≈</span><div><h2>Flood Alerts</h2><p>3 active locations</p></div><span className="mm-live-dot">Live</span></div><div className="mm-flood-list" tabIndex="0" role="region" aria-label="Flood alerts">{floodAlerts.map(([place, detail, level, coordinates]) => <article className="mm-flood-alert" key={place}><div><h3>{place}</h3><p>{detail}</p><small>⌖ &nbsp;{coordinates}</small></div><em className={level.toLowerCase()}>{level}</em></article>)}</div></section><section className="mm-feed-card road-feed"><div className="mm-feed-heading"><span className="mm-section-icon road-icon">×</span><div><h2>Road Closures</h2><p>4 affected routes</p></div></div>{roadClosures.map(([name, detail, time]) => <article className="mm-road-alert" key={name}><h3>{name}</h3><strong>{detail}</strong><small>{time}</small></article>)}</section><section className="mm-feed-card mm-vehicle-guide"><h2><img src={car} alt="" />Vehicle Safety Guide</h2><div className="mm-vehicle-list">{vehicleGuidelines.map(([range, advice, level]) => <article className={level} key={range}><img src={car} alt="" /><div><b>{range}</b><span>{advice}</span></div></article>)}</div><p className="mm-vehicle-note">△ &nbsp;Never drive through flowing water. Just 0.6m of moving water can sweep away most vehicles.</p></section></aside>
      </main>
    </div>
  )
}

export default Map_Monitoring
