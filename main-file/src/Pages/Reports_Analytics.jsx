import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import '../Components/Reports_Analytics.css'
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
import clipboard from '../Components/Assets/clipboard.png'
import help from '../Components/Assets/interrogation.png'
import settings from '../Components/Assets/settings.png'
import exit from '../Components/Assets/exit.png'
import search from '../Components/Assets/search.png'
import warning from '../Components/Assets/warning.png'
import user from '../Components/Assets/user.png'
import { getPercentage } from '../Functions/Reports_Analytics.js'
import { useDatabaseResource } from '../data/useDatabaseResource.js'
import { useEmergencyMode } from '../api/useEmergencyMode.js'

const navItems = [
  [layout, 'Dashboard', '/Dashboard'], [map, 'Map Monitoring', '/Map_Monitoring'],
  [document, 'Reports Management', '/Reports_Management'], [stats, 'Reports & Analytics', '/Reports_Analytics'],
  [bell, 'Alerts Management', '/Alerts_Management'], [apartment, 'Evacuation Centers', '/Evacuation_Centers'],
  [users, 'User Management', '/User_Management'], [clipboard, 'Audit Logs', '/Audit_Logs'],
]

const Icon = ({ children, className = '' }) => <svg className={`ra-icon ${className}`} viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>{children}</svg>
const Download = () => <Icon><path d='M12 3v11m0 0 4-4m-4 4-4-4M5 18v2h14v-2' /></Icon>
const Pin = () => <Icon><path d='M12 21s6-5 6-11a6 6 0 1 0-12 0c0 6 6 11 6 11Z' /><circle cx='12' cy='10' r='2' /></Icon>
const Clock = () => <Icon><circle cx='12' cy='12' r='8' /><path d='M12 7v5l3 2' /></Icon>
const Alert = () => <Icon><path d='m12 4 8 15H4L12 4Z' /><path d='M12 9v4m0 3h.01' /></Icon>

const placeholderMetrics = [
  ['bars', 'TOTAL REPORTS', '247', '+28% vs last month', 'blue'],
  ['stopwatch', 'AVG VERIFICATION TIME', '1h 24m', 'From submission to review', 'purple'],
  ['clock', 'AVG RESOLUTION TIME', '3h 51m', 'From review to resolved', 'teal'],
  ['trend', 'PEAK REPORTING HOUR', '9:00 AM', '42 reports at peak', 'orange'],
  ['check', 'APPROVAL RATE', '58.7%', '145 of 247 approved', 'green'],
]
const placeholderBarangays = [
  ['San Juan', 58], ['Wawa', 42], ['Longos', 39], ['Panginay', 31], ['Pulong Gubat', 28],
  ['Borol 1st', 22], ['Santol', 18], ['Dalig', 15], ['Borol 2nd', 11],
]
const placeholderRoads = [
  ['Balagtas-Guiguinto Rd', 'Brgy. San Juan', 34], ['San Juan Bridge', 'Brgy. San Juan', 27],
  ['Wawa Main Road', 'Brgy. Wawa', 22], ['Panginay-Wawa Road', 'Brgy. Panginay', 18],
  ['Longos Main Road', 'Brgy. Longos', 15], ['Pulong Gubat St.', 'Brgy. Pulong Gubat', 11],
  ['Santol-Borol Road', 'Brgy. Santol', 8],
]
const placeholderVerification = [['Critical', '0h 22m', 16, 'critical'], ['High', '0h 51m', 38, 'high'], ['Medium', '1h 38m', 73, 'medium'], ['Low', '2h 45m', 100, 'low']]
const placeholderResolution = [['Flood Report', '4h 12m', 100, 'flood'], ['Road Condition', '3h 30m', 83, 'road'], ['Evacuation', '2h 48m', 67, 'evac'], ['Alert History', '0h 15m', 6, 'history']]

const analyticsPlaceholders = { metrics: placeholderMetrics, barangays: placeholderBarangays, roads: placeholderRoads, verification: placeholderVerification, resolution: placeholderResolution }

const MetricIcon = ({ name }) => {
  if (name === 'bars') return <Icon><path d='M6 19v-5m6 5V5m6 14v-9' /></Icon>
  if (name === 'stopwatch') return <Icon><circle cx='12' cy='13' r='7' /><path d='M9 3h6m-3 3v2m0 5 3-2' /></Icon>
  if (name === 'clock') return <Clock />
  if (name === 'trend') return <Icon><path d='m5 15 5-5 3 3 6-7M14 6h5v5' /></Icon>
  return <Icon><circle cx='12' cy='12' r='8' /><path d='m8.5 12 2.3 2.3 4.8-5' /></Icon>
}

const PeakChart = () => <svg className='ra-peak-chart' viewBox='0 0 1200 160' preserveAspectRatio='none' aria-label='Hourly reporting distribution chart'>
  <defs><linearGradient id='peakFill' x1='0' x2='0' y1='0' y2='1'><stop stopColor='#2b6cff' stopOpacity='.12' /><stop offset='1' stopColor='#2b6cff' stopOpacity='0' /></linearGradient></defs>
  {[16, 52, 88, 124].map(y => <path key={y} d={`M30 ${y}H1180`} className='ra-gridline' />)}
  <path d='M30 140 C110 151 180 151 255 146 S360 116 430 63 S500 35 565 77 S650 80 700 102 S780 56 830 70 S900 111 960 124 S1080 133 1180 139 L1180 148H30Z' fill='url(#peakFill)' />
  <path d='M30 140 C110 151 180 151 255 146 S360 116 430 63 S500 35 565 77 S650 80 700 102 S780 56 830 70 S900 111 960 124 S1080 133 1180 139' className='ra-line ra-peak-line' />
  {['12AM','2AM','4AM','6AM','8AM','10AM','12PM','2PM','4PM','6PM','8PM','10PM'].map((label, i) => <text key={label} x={30 + i * 104} y='158'>{label}</text>)}
</svg>

const TrendChart = () => <svg className='ra-month-chart' viewBox='0 0 760 190' preserveAspectRatio='none' aria-label='Monthly report trends chart'>
  {[20, 60, 100, 140].map(y => <path key={y} d={`M32 ${y}H745`} className='ra-gridline' />)}
  <path d='M35 156 C140 147 215 138 320 130 S500 121 570 99 S690 38 745 18' className='ra-line ra-total-line' />
  <path d='M35 162 C150 153 235 147 335 139 S510 119 575 102 S680 83 745 70' className='ra-line ra-approved-line' />
  <path d='M35 174 C260 171 480 170 600 166 S700 142 745 119' className='ra-line ra-pending-line' />
  <path d='M35 175 C280 173 525 172 620 168 S704 155 745 146' className='ra-line ra-denied-line' />
  {['Jan','Feb','Mar','Apr','May','Jun'].map((label, i) => <text key={label} x={35 + i * 142} y='187'>{label}</text>)}
</svg>

const ProgressRow = ({ row }) => <div className='ra-progress-row'><span>{row[0]}</span><i><b className={row[3]} style={{ width: `${row[2]}%` }} /></i><strong>{row[1]}</strong></div>

const Reports_Analytics = () => {
  const navigate = useNavigate()
  const { isEmergencyActive, toggleEmergency: setIsEmergencyActive } = useEmergencyMode()
  const { data: analyticsBackend } = useDatabaseResource('analytics/reports', analyticsPlaceholders)
const analyticsData = { ...analyticsPlaceholders, ...analyticsBackend }
const { metrics, barangays, roads, verification, resolution } = analyticsData
  return <div className='ra-page' style={{ backgroundColor: '#DBEAFE' }}>
    <aside className='ra-sidebar'>
      <div>
        <NavLink className='ra-brand' to='/Dashboard' aria-label='LigTAS Admin Panel home'><span><img src={shield} alt='' /></span><div><h1>LigTAS</h1><p>Admin Panel</p></div></NavLink>
        <nav className='ra-nav' aria-label='Main navigation'><ul>{navItems.map(([icon, label, href]) => <li key={label}><NavLink to={href}><img src={icon} alt='' /><span>{label}</span></NavLink></li>)}</ul></nav>
      </div>
      <div className='ra-sidebar-footer'>
        <NavLink to='/Support'><img src={help} alt='' /><span>Support</span></NavLink>
        <NavLink to='/Settings'><img src={settings} alt='' /><span>Settings</span></NavLink>
        <button type='button' onClick={() => navigate('/Login')}><img src={exit} alt='' /><span>Logout</span></button>
      </div>
    </aside>
    <header className='ra-header'>
      <label className='ra-global-search'><img src={search} alt='' /><input type='search' placeholder='Search reports, alerts, users, locations...' /></label>
      <div className='ra-header-actions'>
        <button type='button' className={`ra-emergency emergency-toggle${isEmergencyActive ? ' is-active' : ''}`} onClick={() => setIsEmergencyActive((current) => !current)}><img src={warning} alt='' /><span><b>{isEmergencyActive ? 'Deactivate Emergency' : 'Activate Emergency'}</b><small>Mobile App Mode</small></span></button>
        <Notification><button type='button' className='ra-notification' aria-label='2 unread notifications'><img src={bell} alt='' /><i>2</i></button></Notification>
        <Profile_Overlay onLogout={() => navigate('/Login')}><img src={user} alt='Admin User' className='ra-avatar' /><span className='ra-user'><b>Admin User</b><small>System Administrator</small></span></Profile_Overlay>
      </div>
    </header>
    <main className='ra-main'><p className='data-status'>This restored analytics layout contains sample charts and response times; they are not live measurements.</p>
      <section className='ra-titlebar'>
        <div><h1>Reports &amp; Analytics</h1><p>Balagtas, Bulacan — June 2026</p></div>
        <div className='ra-title-actions'><button type='button' className='ra-csv'><Download />Export CSV</button><button type='button' className='ra-pdf'><Download />Export PDF</button></div>
      </section>
      <section className='ra-metrics' aria-label='Summary metrics'>
        {metrics.map(([icon, label, value, note, color]) => <article className='ra-metric-card' key={label}><span className={`ra-metric-icon ${color}`}><MetricIcon name={icon} /></span><p>{label}</p><h2>{value}</h2><small className={label === 'TOTAL REPORTS' ? 'ra-positive' : ''}>{note}</small></article>)}
      </section>
      <section className='ra-ranking-grid'>
        <article className='ra-panel ra-barangay-panel'>
          <header className='ra-panel-heading'><div><h2><Pin />Most Reported Barangays</h2><p>Total flood reports filed per barangay, June 2026</p></div></header>
          <div className='ra-barangay-list'>{barangays.map(([name, count], index) => <div className='ra-rank-row' key={name}><span className={index === 0 ? 'active' : ''}>{index + 1}</span><b>{name}</b><i><em style={{ width: `${getPercentage(count, 58)}%` }} /></i><strong>{count}</strong></div>)}</div>
          <footer className='ra-rank-footer'><span>Total: <b>264 reports</b> across 9 barangays</span><b>San Juan leads at 58</b></footer>
        </article>
        <article className='ra-panel ra-roads-panel'>
          <header className='ra-panel-heading'><div><h2><Alert />Most Affected Roads</h2><p>Roads with most flood and closure reports, June 2026</p></div></header>
          <div className='ra-road-list'>{roads.map(([name, barangay, count], index) => <div className='ra-road-row' key={name}><span>{index + 1}</span><div><b>{name}</b><small>{barangay}</small><i><em style={{ width: `${getPercentage(count, 34)}%` }} /></i></div><strong>{count}</strong></div>)}</div>
          <footer className='ra-road-note'><b>Balagtas-Guiguinto Road</b> has the highest closure frequency this month — 34 reports, mostly critical-severity flooding.</footer>
        </article>
      </section>
      <section className='ra-panel ra-peak-panel'>
        <header className='ra-panel-heading'><div><h2><Clock />Peak Reporting Time</h2><p>Hourly distribution of report submissions — June 2026</p></div><div className='ra-peak-badges'><span>Morning peak<b>9:00 AM (42)</b></span><span>Afternoon peak<b>3:00 PM (35)</b></span><span>Quiet period<b>2AM – 5AM</b></span></div></header>
        <PeakChart />
        <p className='ra-chart-caption'>Two daily peaks align with morning waking hours (6–10 AM) and afternoon school/commute periods (2–5 PM). Overnight submissions remain low but non-zero due to rising floodwater alerts.</p>
      </section>
      <section className='ra-time-grid'>
        <article className='ra-panel ra-verify-panel'>
          <header className='ra-panel-heading'><div><h2><span className='ra-purple'><MetricIcon name='stopwatch' /></span>Average Verification Time</h2><p>Time from submission to admin review decision, by severity</p></div></header>
          <div className='ra-time-total'><b>1h 24m</b><span className='ra-faster'>↓ 18 min faster than last month</span></div>
          <div className='ra-progress-list'>{verification.map(row => <ProgressRow key={row[0]} row={row} />)}</div>
          <p className='ra-time-caption'>Critical reports are prioritized and verified within 30 minutes on average. Low-severity reports may take up to 3 hours.</p>
        </article>
        <article className='ra-panel ra-resolution-panel'>
          <header className='ra-panel-heading'><div><h2><span className='ra-teal'><Clock /></span>Average Resolution Time</h2><p>Time from admin review to full field resolution, by type</p></div></header>
          <div className='ra-time-total'><b>3h 51m</b><span className='ra-slower'>↑ 24 min slower than last month</span></div>
          <div className='ra-progress-list'>{resolution.map(row => <ProgressRow key={row[0]} row={row} />)}</div>
          <div className='ra-resolution-notes'><div><small>Fastest resolved</small><b>Evacuation Reports</b><span>avg 2h 48m</span></div><div><small>Slowest resolved</small><b>Flood Reports</b><span>avg 4h 12m</span></div></div>
        </article>
      </section>
      <section className='ra-bottom-grid'>
        <article className='ra-panel ra-status-panel'>
          <header className='ra-panel-heading'><div><h2>Report Status Distribution</h2><p>All 247 reports — June 2026</p></div></header>
          <div className='ra-status-donut' aria-label='145 approved, 70 pending, 32 denied'><div /></div>
          <div className='ra-status-legend'><div><span className='approved' />Approved<b>145</b><small>59%</small></div><div><span className='pending' />Pending<b>70</b><small>28%</small></div><div><span className='denied' />Denied<b>32</b><small>13%</small></div></div>
        </article>
        <article className='ra-panel ra-trends-panel'>
          <header className='ra-panel-heading'><div><h2>Monthly Report Trends</h2><p>Jan - Jun 2026 cumulative breakdown</p></div></header>
          <TrendChart />
          <div className='ra-trend-legend'><span className='total'>Total</span><span className='approved'>Approved</span><span className='pending'>Pending</span><span className='denied'>Denied</span></div>
        </article>
      </section>
    </main>
  </div>
}

export default Reports_Analytics
