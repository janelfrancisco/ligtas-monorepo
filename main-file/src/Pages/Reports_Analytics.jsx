import React, { useMemo, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import '../Components/Reports_Analytics.css'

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

const navItems = [
  [layout, 'Dashboard', '/Dashboard'],
  [map, 'Map Monitoring', '/Map_Monitoring'],
  [document, 'Reports Management', '/Reports_Management'],
  [stats, 'Reports & Analytics', '/Reports_Analytics'],
  [bell, 'Alerts Management', '/Alerts_Management'],
  [apartment, 'Evacuation Centers', '/Evacuation_Centers'],
  [users, 'User Management', '/User_Management'],
  [clipboard, 'Audit Logs', '/Audit_Logs'],
]

const periodData = {
  '7 Days': {
    total: '247', verified: '189', response: '18', resolved: '72%', totalChange: '+12.5%', verifiedChange: '+8.2%', responseChange: '2 min faster', resolvedChange: '+5.1%',
    trend: [42, 58, 48, 76, 67, 96, 88],
  },
  '30 Days': {
    total: '1,248', verified: '932', response: '18', resolved: '71%', totalChange: '+18.2%', verifiedChange: '+14.6%', responseChange: '4 min faster', resolvedChange: '+6.4%',
    trend: [126, 154, 140, 190, 175, 225, 238, 205, 256, 241, 280, 270],
  },
  '3 Months': {
    total: '3,764', verified: '2,841', response: '21', resolved: '69%', totalChange: '+22.8%', verifiedChange: '+16.9%', responseChange: '6 min faster', resolvedChange: '+8.5%',
    trend: [230, 255, 291, 324, 306, 358, 376, 420, 394, 448, 470, 516],
  },
}

const typeMetrics = [
  { name: 'Flood Reports', count: 632, color: '#2563eb', icon: 'drop' },
  { name: 'Road Conditions', count: 328, color: '#11a861', icon: 'road' },
  { name: 'Evacuation', count: 187, color: '#f59e0b', icon: 'home' },
  { name: 'Announcements', count: 101, color: '#8b5cf6', icon: 'speaker' },
]

const barangays = [
  ['San Juan', 246, 'critical'], ['Wawa', 211, 'high'], ['Longos', 180, 'high'], ['Panginay', 151, 'medium'], ['Pulong Gubat', 124, 'medium'],
]

const activities = [
  { id: 'RPT-2026-001', type: 'Flood Report', location: 'Barangay San Juan', time: '10 minutes ago', level: 'critical', status: 'Pending' },
  { id: 'RPT-2026-002', type: 'Road Condition', location: 'Barangay Wawa', time: '25 minutes ago', level: 'high', status: 'Verified' },
  { id: 'RPT-2026-003', type: 'Evacuation', location: 'Barangay Longos', time: '42 minutes ago', level: 'medium', status: 'Resolved' },
  { id: 'RPT-2026-004', type: 'Flood Report', location: 'Barangay Dalig', time: '1 hour ago', level: 'low', status: 'Verified' },
]

const iconPaths = {
  reports: <><path d="M7.5 3.5h7l3 3v13.2a1.3 1.3 0 0 1-1.3 1.3H7.8a1.3 1.3 0 0 1-1.3-1.3V4.8a1.3 1.3 0 0 1 1-1.3Z" /><path d="M14.5 3.5v3h3M9.5 11h5m-5 3.5h5m-5 3.5h3" /></>,
  check: <><circle cx="12" cy="12" r="8.5" /><path d="m8.2 12.1 2.4 2.4 5.3-5.4" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.3V12l3.1 2" /></>,
  resolve: <><path d="M4.5 12a7.5 7.5 0 0 1 13.7-4.2" /><path d="M18.2 4.5v3.7h-3.7M19.5 12a7.5 7.5 0 0 1-13.7 4.2" /><path d="M5.8 19.5v-3.7h3.7" /></>,
  drop: <path d="M12 3.3S6.7 9.1 6.7 13.4a5.3 5.3 0 0 0 10.6 0C17.3 9.1 12 3.3 12 3.3Z" />,
  road: <><path d="M9.2 3 5.7 21M14.8 3l3.5 18M10.8 7h2.4m-3.2 5h4m-4.8 5h5.6" /></>,
  home: <><path d="m3.7 11.2 8.3-7 8.3 7v8.2a1.5 1.5 0 0 1-1.5 1.5H5.2a1.5 1.5 0 0 1-1.5-1.5v-8.2Z" /><path d="M9.2 20.9v-5.5h5.6v5.5" /></>,
  speaker: <><path d="M4 10h3.3l4.7-3.8v11.6L7.3 14H4v-4Z" /><path d="M15 9.1a4.3 4.3 0 0 1 0 5.8m2.5-8.3a7.8 7.8 0 0 1 0 10.8" /></>,
  export: <><path d="M12 3v11m0 0 3.7-3.7M12 14l-3.7-3.7M4.5 16.2v3.3a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-3.3" /></>,
  calendar: <><rect x="4" y="5.5" width="16" height="14" rx="2" /><path d="M7.5 3.5v4m9-4v4M4 10h16" /></>,
  arrow: <path d="M5 12h13m-5-5 5 5-5 5" />,
  pin: <><path d="M12 21s6-5.1 6-11a6 6 0 1 0-12 0c0 5.9 6 11 6 11Z" /><circle cx="12" cy="10" r="2" /></>,
  dots: <><circle cx="5" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1" fill="currentColor" stroke="none" /></>,
}

const Icon = ({ name, className = '' }) => <svg className={`ra-icon ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{iconPaths[name]}</svg>

const TrendChart = ({ values }) => {
  const max = Math.max(...values) * 1.12
  const coords = values.map((value, index) => {
    const x = 42 + (index * 650) / (values.length - 1)
    const y = 167 - (value / max) * 132
    return [x, y]
  })
  const line = coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const area = `42,184 ${line} 692,184`
  const last = coords[coords.length - 1]

  return <svg className="ra-trend-chart" viewBox="0 0 734 212" preserveAspectRatio="none" role="img" aria-label="Reports received trend chart">
    <defs><linearGradient id="ra-area" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#3475ee" stopOpacity=".24" /><stop offset="1" stopColor="#3475ee" stopOpacity="0" /></linearGradient></defs>
    <g className="ra-chart-grid"><path d="M42 24H708M42 71H708M42 118H708M42 165H708" /><path d="M42 24V184M175 24V184M308 24V184M441 24V184M574 24V184M708 24V184" /></g>
    <path d={`M${area}Z`} className="ra-trend-area" />
    <polyline points={line} className="ra-trend-line" />
    <line x1={last[0]} y1="24" x2={last[0]} y2="184" className="ra-trend-cursor" />
    <circle cx={last[0]} cy={last[1]} r="4.3" className="ra-trend-point" />
    <g className="ra-chart-labels"><text x="11" y="169">0</text><text x="5" y="122">100</text><text x="5" y="75">200</text><text x="5" y="28">300</text><text x="38" y="204">May 1</text><text x="166" y="204">May 7</text><text x="299" y="204">May 14</text><text x="432" y="204">May 21</text><text x="565" y="204">May 28</text><text x="681" y="204">Jun 2</text></g>
  </svg>
}

const MetricCard = ({ icon, color, label, value, suffix, change, foot, tone = 'positive' }) => <article className="ra-metric-card">
  <div className="ra-metric-top"><span className={`ra-metric-icon ${color}`}><Icon name={icon} /></span><button type="button" aria-label={`More options for ${label}`}><Icon name="dots" /></button></div>
  <p>{label}</p><h2>{value}{suffix && <small>{suffix}</small>}</h2>
  <footer><span className={tone}><b>{tone === 'positive' ? '↗' : '↓'} {change}</b></span><small>{foot}</small></footer>
</article>

const Reports_Analytics = () => {
  const [period, setPeriod] = useState('30 Days')
  const [activeLegend, setActiveLegend] = useState('All Reports')
  const navigate = useNavigate()
  const metrics = periodData[period]
  const totalByType = useMemo(() => typeMetrics.reduce((total, item) => total + item.count, 0), [])

  return <div className="ra-page">
    <aside className="ra-sidebar">
      <div>
        <NavLink className="ra-brand" to="/Dashboard" aria-label="LigTAS Admin Panel home"><span><img src={shield} alt="" /></span><div><h1>LigTAS</h1><p>Admin Panel</p></div></NavLink>
        <nav className="ra-nav" aria-label="Main navigation"><ul>{navItems.map(([icon, label, href]) => <li key={label}><NavLink to={href}><img src={icon} alt="" /><span>{label}</span></NavLink></li>)}</ul></nav>
      </div>
      <div className="ra-sidebar-footer"><NavLink to="/Support"><img src={help} alt="" /><span>Support</span></NavLink><NavLink to="/Settings"><img src={settings} alt="" /><span>Settings</span></NavLink><button type="button" onClick={() => navigate('/Login')}><img src={exit} alt="" /><span>Logout</span></button></div>
    </aside>

    <header className="ra-header">
      <label className="ra-global-search"><img src={search} alt="" /><input type="search" placeholder="Search reports, alerts, users, locations..." /></label>
      <div className="ra-header-actions"><button type="button" className="ra-emergency"><img src={warning} alt="" /><span><b>Activate Emergency</b><small>Mobile App Mode</small></span></button><button type="button" className="ra-notification" aria-label="2 unread notifications"><img src={bell} alt="" /><i>2</i></button><img src={user} alt="Admin User" className="ra-avatar" /><div className="ra-user"><b>Admin User</b><small>System Administrator</small></div></div>
    </header>

    <main className="ra-main">
      <section className="ra-page-heading">
        <div><div className="ra-eyebrow"><span />ANALYTICS OVERVIEW</div><h1>Reports &amp; Analytics</h1><p>Track report activity, response performance, and emerging incidents.</p></div>
        <div className="ra-heading-actions"><label className="ra-period-picker"><Icon name="calendar" /><select value={period} onChange={(event) => setPeriod(event.target.value)} aria-label="Select report period">{Object.keys(periodData).map((option) => <option key={option}>{option}</option>)}</select></label><button type="button" className="ra-export"><Icon name="export" />Export Report</button></div>
      </section>

      <section className="ra-metrics" aria-label="Report overview metrics">
        <MetricCard icon="reports" color="blue" label="Total Reports" value={metrics.total} change={metrics.totalChange} foot="vs. previous period" />
        <MetricCard icon="check" color="green" label="Verified Reports" value={metrics.verified} change={metrics.verifiedChange} foot="verification rate: 74.7%" />
        <MetricCard icon="clock" color="amber" label="Avg. Response Time" value={metrics.response} suffix=" min" change={metrics.responseChange} foot="from report submission" />
        <MetricCard icon="resolve" color="violet" label="Resolved Incidents" value={metrics.resolved} change={metrics.resolvedChange} foot="of all verified reports" />
      </section>

      <section className="ra-primary-grid">
        <article className="ra-panel ra-trend-panel">
          <header className="ra-panel-header"><div><h2>Reports Received</h2><p>Daily reports submitted by residents</p></div><div className="ra-panel-actions"><button type="button" className={activeLegend === 'All Reports' ? 'active' : ''} onClick={() => setActiveLegend('All Reports')}><i />All Reports</button><button type="button" className={activeLegend === 'Verified' ? 'active verified' : 'verified'} onClick={() => setActiveLegend('Verified')}><i />Verified</button></div></header>
          <div className="ra-trend-callout"><span><small>Total received</small><strong>{metrics.total}</strong></span><p><b>↗ 18.2%</b> increase compared to the previous period</p></div>
          <TrendChart values={metrics.trend} />
        </article>

        <article className="ra-panel ra-status-panel">
          <header className="ra-panel-header"><div><h2>Report Status</h2><p>Current processing status</p></div><button type="button" className="ra-view-link">View details <Icon name="arrow" /></button></header>
          <div className="ra-donut-wrap"><div className="ra-donut" role="img" aria-label="74 percent verified, 18 percent pending, 8 percent rejected"><svg viewBox="0 0 42 42"><circle className="ra-donut-track" cx="21" cy="21" r="15.9155" /><circle className="ra-donut-verified" cx="21" cy="21" r="15.9155" /><circle className="ra-donut-pending" cx="21" cy="21" r="15.9155" /><circle className="ra-donut-rejected" cx="21" cy="21" r="15.9155" /></svg><div><strong>1,248</strong><span>Total reports</span></div></div><div className="ra-status-list"><span><i className="verified" /><b>Verified</b><small>932</small><em>74.7%</em></span><span><i className="pending" /><b>Pending</b><small>224</small><em>17.9%</em></span><span><i className="rejected" /><b>Rejected</b><small>92</small><em>7.4%</em></span></div></div>
          <footer className="ra-status-footer"><Icon name="clock" /><span><b>18 min</b> average verification time</span></footer>
        </article>
      </section>

      <section className="ra-secondary-grid">
        <article className="ra-panel ra-type-panel">
          <header className="ra-panel-header"><div><h2>Reports by Category</h2><p>Distribution of submitted reports</p></div><button type="button" className="ra-view-link">View all <Icon name="arrow" /></button></header>
          <div className="ra-category-chart">{typeMetrics.map((item) => <div className="ra-category-row" key={item.name}><span className="ra-category-icon" style={{ color: item.color, background: `${item.color}16` }}><Icon name={item.icon} /></span><div><div><b>{item.name}</b><strong>{item.count}</strong></div><i><i style={{ width: `${(item.count / typeMetrics[0].count) * 100}%`, background: item.color }} /></i></div><em>{Math.round((item.count / totalByType) * 100)}%</em></div>)}</div>
        </article>

        <article className="ra-panel ra-barangay-panel">
          <header className="ra-panel-header"><div><h2>Reports by Barangay</h2><p>Locations with the highest activity</p></div><button type="button" className="ra-view-link">Map view <Icon name="arrow" /></button></header>
          <div className="ra-barangay-list">{barangays.map(([name, count, level]) => <div key={name}><span><b>{name}</b><em className={level}>{level}</em></span><strong>{count}</strong><i><i className={level} style={{ width: `${(count / barangays[0][1]) * 100}%` }} /></i></div>)}</div>
        </article>
      </section>

      <section className="ra-panel ra-activity-panel">
        <header className="ra-panel-header"><div><h2>Recent Report Activity</h2><p>Latest submissions and processing updates</p></div><button type="button" className="ra-view-link">View all reports <Icon name="arrow" /></button></header>
        <div className="ra-table-scroll"><table><thead><tr><th>Report ID</th><th>Category</th><th>Location</th><th>Severity</th><th>Status</th><th>Submitted</th><th aria-label="Actions" /></tr></thead><tbody>{activities.map((activity) => <tr key={activity.id}><td><b>{activity.id}</b></td><td>{activity.type}</td><td><span className="ra-location"><Icon name="pin" />{activity.location}</span></td><td><em className={`ra-severity ${activity.level}`}>{activity.level}</em></td><td><span className={`ra-table-status ${activity.status.toLowerCase()}`}>{activity.status}</span></td><td>{activity.time}</td><td><button type="button" className="ra-row-action" aria-label={`View ${activity.id}`}><Icon name="arrow" /></button></td></tr>)}</tbody></table></div>
      </section>
    </main>
  </div>
}

export default Reports_Analytics
