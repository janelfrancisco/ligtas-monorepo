import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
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
import car from '../Components/Assets/car.png'
import home from '../Components/Assets/home.png'
import marker from '../Components/Assets/marker.png'
import rain from '../Components/Assets/raindrops.png'

const navItems = [[layout, 'Dashboard', '/Dashboard'], [map, 'Map Monitoring', '/Map_Monitoring'], [document, 'Reports Management', '/Reports_Management'], [stats, 'Reports & Analytics', '/Reports_Analytics'], [bell, 'Alerts Management', '/Alerts_Management'], [apartment, 'Evacuation Centers', '/Evacuation_Centers'], [users, 'User Management', '/User_Management'], [clipboard, 'Audit Logs', '/Audit_Logs']]
const statCards = [
  [rain, 'Water Level', '4.2', 'm', '+0.8 m from yesterday', 'Above warning threshold (3.5m)', 'Rising', 'water'],
  [marker, 'Affected Families', '158', '', '+23 since this morning', '2 areas at critical severity', '5 barangays', 'families'],
  [home, 'Total Evacuees', '811', '', 'of 1,150 total capacity', '1 center(s) near capacity', '4 open', 'evacuees'],
  [bell, 'Alerts Sent Today', '12', '', '38 total this month', 'Last sent: 30 minutes ago', 'Live', 'sent'],
]
const recentAlerts = [
  ['Flood Warning', 'Brgy. San Juan', 'Water level critically high. Immediate evacuation required.', '14:30', 'critical'],
  ['Road Closure', 'National Road, Wawa', 'Road impassable. All vehicles prohibited from crossing.', '13:45', 'high'],
  ['Evacuation Order', 'Brgy. Longos', 'Residents within 100m of river must evacuate immediately.', '12:20', 'high'],
  ['Weather Advisory', 'Balagtas, Bulacan', 'Heavy rainfall expected for next 6 hours. Stay alert.', '11:00', 'medium'],
]
const barangays = [['San Juan', 'critical', 100, '45 fam.'], ['Wawa', 'high', 84, '38 fam.'], ['Longos', 'high', 71, '32 fam.'], ['Panginay', 'medium', 57, '26 fam.'], ['Pulong Gubat', 'medium', 46, '21 fam.'], ['Borol 1st', 'low', 31, '14 fam.'], ['Santol', 'low', 25, '11 fam.'], ['Dalig', 'low', 18, '8 fam.'], ['Borol 2nd', 'low', 14, '5 fam.']]
const centers = [['Balagtas Elementary School', '214 / 300 persons', 71, 'Open', 'warning'], ['Municipal Covered Court', '387 / 500 persons', 77, 'Open', 'warning'], ['San Juan Barangay Hall', '142 / 150 persons', 95, 'Near Full', 'critical'], ["St. Joseph's Parish Hall", '68 / 200 persons', 34, 'Open', 'open']]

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

const Dashboard = () => {
  const navigate = useNavigate()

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
      <div className="header-right"><button type="button" className="emergency"><img src={warning} alt="" /><span><b>Activate Emergency</b><small>Mobile App Mode</small></span></button><Notification><button type="button" className="notification" aria-label="2 unread notifications"><img src={bell} alt="" /><i>2</i></button></Notification><Profile_Overlay onLogout={() => navigate('/Login')}><img src={user} alt="Admin User" className="avatar" /><span className="admin"><b>Admin User</b><small>System Administrator</small></span></Profile_Overlay></div>
    </header>

    <main className="dashboard-main">
      <section className="situation-head"><div><h1>Situation Overview</h1><p>Balagtas, Bulacan — Emergency Management System</p></div><div className="live-status"><span>⌁ Live</span><b>July 1, 2026 — 14:30</b></div></section>
      <section className="warning-banner"><b>WARNING</b><div><strong>Flood Alert Level: WARNING</strong><p>Flooding is occurring or imminent. Evacuate if directed.</p></div><div className="banner-metrics"><span>Water Level<strong>4.2 m</strong></span><span>Rainfall (24h)<strong>112 mm</strong></span><span>Active Incidents<strong>6</strong></span></div></section>
      <section className="stat-grid">{statCards.map(([icon, title, value, unit, note, bar, tag, tone]) => <article className={`stat-card ${tone}`} key={title}><div className="stat-top"><i><img src={icon} alt="" /></i><em>{tag}</em></div><p>{title}</p><h2>{value}<small>{unit}</small></h2><span className="stat-note">{note}</span><b className="stat-message">{bar}</b></article>)}</section>

      <section className="overview-grid">
        <article className="panel trend-panel"><div className="panel-head"><div><h2>Water Level — 24-Hour Trend</h2><p>Paguiruan River monitoring station</p></div><div className="legend"><span>━ Level (m)</span><span>┅ Warning (3.5m)</span></div></div><div className="trend-summary"><span><small>Current</small><b>4.2 m</b><em>↑ Above warning</em></span><span><small>Peak Today</small><b>4.2 m</b><em>at 12:00</em></span><span><small>Trend</small><b>↓ Falling</b><em>−0.3m since peak</em></span></div><WaterChart /><p className="threshold-note">Warning threshold: 3.5 m &nbsp;|&nbsp; Critical threshold: 5.0 m</p></article>
        <article className="panel alerts-panel"><div className="panel-head"><h2>Recent Alerts</h2><button type="button">View all ›</button></div><div className="recent-list">{recentAlerts.map(([title, location, message, time, tone]) => <article key={title}><i className={tone} /><div><h3>{title}</h3><a href="#alerts">{location}</a><p>{message}</p></div><time>◷ {time}</time></article>)}</div><button type="button" className="send-alert">♧ &nbsp; Send New Alert</button></article>
      </section>

      <section className="lower-grid">
        <article className="panel barangay-panel"><div className="panel-head"><div><h2>Affected Barangays</h2><p>158 families affected across 5 areas</p></div><button type="button">Map view ›</button></div><div className="barangay-list">{barangays.map(([name, level, amount, people]) => <div key={name}><span><b>{name}</b><em className={level}>{level}</em></span><i><i className={level} style={{ width: `${amount}%` }} /></i><strong>{people}</strong></div>)}</div><div className="mini-bars">{barangays.map(([name, , amount]) => <span key={name} style={{ height: `${amount}%` }}><i>{name}</i></span>)}</div></article>
        <article className="panel centers-panel"><div className="panel-head"><div><h2>Evacuation Centers</h2><p>811 evacuees / 1150 total capacity</p></div><button type="button">Manage ›</button></div><div className="center-summary"><span><b>3</b>Available</span><span><b>1</b>Near Full</span><span><b>71%</b>Occupied</span></div><div className="center-list">{centers.map(([name, occupancy, amount, state, tone]) => <article key={name}><div><h3>{name}</h3><span>{occupancy}</span></div><em className={tone}>{state === 'Open' ? '◉' : '△'} {state}</em><small>{amount}%</small><i><i className={tone} style={{ width: `${amount}%` }} /></i></article>)}</div></article>
      </section>

      <section className="bottom-grid">
        <article className="panel weather">
          <h2><span>☁</span>Weather Conditions</h2>
          <div className="weather-card">
            <img src={rain} alt="Heavy rain" />
            <div className="weather-temperature"><small>Balagtas, Bulacan</small><strong>28°C</strong><b>Heavy Rain</b></div>
            <div className="weather-detail"><span><b>112 mm</b>Rainfall (24h)</span><span><b>28 km/h</b>Wind speed</span><span><b>92%</b>Humidity</span></div>
          </div>
        </article>
        <article className="panel road-guide">
          <h2><img src={car} alt="" />Road &amp; Vehicle Safety Guide</h2>
          <div className="road-rows">
            <div className="road-row passable"><img src={car} alt="" /><div><b>0 – 0.3 m</b><span>Passable</span><p>All vehicles with extreme caution</p></div></div>
            <div className="road-row limited"><img src={car} alt="" /><div><b>0.3 – 0.6 m</b><span>SUV/Truck Only</span><p>Light vehicles should avoid the area</p></div></div>
            <div className="road-row closed"><img src={warning} alt="" /><div><b>Above 0.6 m</b><span>Road Closed</span><p>No vehicle passage is permitted</p></div></div>
          </div>
        </article>
      </section>

      <section className="panel bottom-map">
        <div className="panel-head"><div><h2>Flood Monitoring Map</h2><p>Active water level and evacuation monitoring points</p></div><button type="button">Open full map ›</button></div>
        <div className="map-container">
          <span className="district district-one">San Juan</span><span className="district district-two">Wawa</span><span className="district district-three">Longos</span><span className="district district-four">Panginay</span>
          <i className="map-road map-road-one" /><i className="map-road map-road-two" /><i className="map-road map-road-three" /><i className="map-river" />
          <span className="map-pin pin-critical"><img src={warning} alt="Flood warning" /></span><span className="map-pin pin-center"><img src={apartment} alt="Evacuation center" /></span><span className="map-pin pin-team"><img src={car} alt="Response vehicle" /></span>
          <div className="map-key"><span><i className="key-critical" />Critical alert</span><span><i className="key-center" />Evacuation center</span><span><i className="key-team" />Response team</span></div>
        </div>
      </section>
    </main>
  </div>
)
}

export default Dashboard
