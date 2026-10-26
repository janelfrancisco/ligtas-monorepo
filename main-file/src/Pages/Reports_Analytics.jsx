import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import '../Components/Reports_Analytics.css'
import '../Components/Reports_Analytics.print.css'
import { loadReportAnalytics } from '../data/reportAnalytics.js'
import { downloadCsv } from '../data/table.js'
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

const emptyMetrics = [
  ['bars', 'TOTAL REPORTS', '—', 'Waiting for backend', 'blue'],
  ['stopwatch', 'AVG VERIFICATION TIME', '—', 'Waiting for backend', 'purple'],
  ['clock', 'AVG RESOLUTION TIME', '—', 'Waiting for backend', 'teal'],
  ['trend', 'PEAK REPORTING HOUR', '—', 'Waiting for backend', 'orange'],
  ['check', 'APPROVAL RATE', '—', 'Waiting for backend', 'green'],
]

const MetricIcon = ({ name }) => {
  if (name === 'bars') return <Icon><path d='M6 19v-5m6 5V5m6 14v-9' /></Icon>
  if (name === 'stopwatch') return <Icon><circle cx='12' cy='13' r='7' /><path d='M9 3h6m-3 3v2m0 5 3-2' /></Icon>
  if (name === 'clock') return <Clock />
  if (name === 'trend') return <Icon><path d='m5 15 5-5 3 3 6-7M14 6h5v5' /></Icon>
  return <Icon><circle cx='12' cy='12' r='8' /><path d='m8.5 12 2.3 2.3 4.8-5' /></Icon>
}

const PeakChart = ({ chart }) => <svg className='ra-peak-chart' viewBox='0 0 1200 160' preserveAspectRatio='none' aria-label={chart?.description || 'Hourly reporting distribution chart'}>
  <defs><linearGradient id='peakFill' x1='0' x2='0' y1='0' y2='1'><stop stopColor='#2b6cff' stopOpacity='.12' /><stop offset='1' stopColor='#2b6cff' stopOpacity='0' /></linearGradient></defs>
  {[16, 52, 88, 124].map(y => <path key={y} d={`M30 ${y}H1180`} className='ra-gridline' />)}
  <path d={chart?.area || ''} fill='url(#peakFill)' />
  <path d={chart?.line || ''} className='ra-line ra-peak-line' />
  {(chart?.labels || []).map(({ label, x }) => <text key={label} x={x} y='158'>{label}</text>)}
</svg>

const TrendChart = ({ chart }) => <svg className='ra-month-chart' viewBox='0 0 760 190' preserveAspectRatio='none' aria-label='Monthly report trends chart'>
  {[20, 60, 100, 140].map(y => <path key={y} d={`M32 ${y}H745`} className='ra-gridline' />)}
  <path d={chart?.total || ''} className='ra-line ra-total-line' />
  <path d={chart?.approved || ''} className='ra-line ra-approved-line' />
  <path d={chart?.pending || ''} className='ra-line ra-pending-line' />
  <path d={chart?.denied || ''} className='ra-line ra-denied-line' />
  {(chart?.labels || []).map((label, i) => <text key={`${label}-${i}`} x={35 + i * 142} y='187'>{label}</text>)}
</svg>

const ProgressRow = ({ row }) => <div className='ra-progress-row'><span>{row[0]}</span><i><b className={row[3]} style={{ width: `${row[2]}%` }} /></i><strong>{row[1]}</strong></div>

const Reports_Analytics = () => {
  const navigate = useNavigate()
  const { isEmergencyActive, toggleEmergency: setIsEmergencyActive } = useEmergencyMode()
  const resource = useDatabaseResource('analytics/reports', null, loadReportAnalytics)
  const view = resource.data?.presentation
  const metrics = view?.metrics || emptyMetrics
  const barangays = view?.barangays || []
  const roads = view?.roads || []
  const verification = view?.verification || []
  const resolution = view?.resolution || []
  const period = view?.periodLabel || 'Waiting for backend'
  const exportEnabled = Boolean(view) && !resource.loading && !resource.error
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
    <main className='ra-main'><p className='data-status' role={resource.error ? 'alert' : 'status'}>{resource.error ? `${resource.error.message}${view ? ' Showing the last successfully loaded records.' : ''}` : resource.loading ? 'Loading report analytics…' : view ? `Updated ${view.retrievedLabel} (Manila). Data refreshes every 15 seconds.` : 'Waiting for backend records.'}</p>
      <section className='ra-titlebar'>
        <div><h1>Reports &amp; Analytics</h1><p>{view?.scopeLabel || 'Balagtas, Bulacan'} — {period}</p></div>
        <div className='ra-title-actions'><button type='button' className='ra-csv' disabled={!exportEnabled} onClick={() => downloadCsv('ligtas-analytics.csv', view.csvRows)}><Download />Export CSV</button><button type='button' className='ra-pdf' disabled={!exportEnabled} onClick={() => window.print()}><Download />Export PDF</button></div>
      </section>
      <section className='ra-metrics' aria-label='Summary metrics'>
        {metrics.map(([icon, label, value, note, color]) => <article className='ra-metric-card' key={label}><span className={`ra-metric-icon ${color}`}><MetricIcon name={icon} /></span><p>{label}</p><h2>{value}</h2><small className={label === 'TOTAL REPORTS' ? 'ra-positive' : ''}>{note}</small></article>)}
      </section>
      <section className='ra-ranking-grid'>
        <article className='ra-panel ra-barangay-panel'>
          <header className='ra-panel-heading'><div><h2><Pin />Most Reported Barangays</h2><p>Total report submissions per barangay, {period}</p></div></header>
          <div className='ra-barangay-list'>{barangays.map(([name, count], index) => <div className='ra-rank-row' key={`${name}-${index}`}><span className={index === 0 ? 'active' : ''}>{index + 1}</span><b>{name}</b><i><em style={{ width: `${getPercentage(count, view?.barangayMaximum || 1)}%` }} /></i><strong>{count}</strong></div>)}</div>
          <footer className='ra-rank-footer'><span>Total: <b>{resource.data?.total ?? '—'} reports</b> across {barangays.length} saved barangay groups</span><b>{view?.barangayLeader || ''}</b></footer>
        </article>
        <article className='ra-panel ra-roads-panel'>
          <header className='ra-panel-heading'><div><h2><Alert />Most Affected Roads</h2><p>Road reports by saved road or location, {period}</p></div></header>
          <div className='ra-road-list'>{roads.map(([name, barangay, count], index) => <div className='ra-road-row' key={`${name}-${index}`}><span>{index + 1}</span><div><b>{name}</b><small>{barangay}</small><i><em style={{ width: `${getPercentage(count, view?.roadMaximum || 1)}%` }} /></i></div><strong>{count}</strong></div>)}</div>
          <footer className='ra-road-note'>{view?.roadNote || 'No named road reports loaded.'}</footer>
        </article>
      </section>
      <section className='ra-panel ra-peak-panel'>
        <header className='ra-panel-heading'><div><h2><Clock />Peak Reporting Time</h2><p>Hourly distribution of report submissions — {period}</p></div><div className='ra-peak-badges'><span>Morning peak<b>{view?.peaks.morning || 'Not recorded'}</b></span><span>Afternoon peak<b>{view?.peaks.afternoon || 'Not recorded'}</b></span><span>Quiet period<b>{view?.peaks.quiet || 'Not recorded'}</b></span></div></header>
        <PeakChart chart={view?.charts.peak} />
        <p className='ra-chart-caption'>{view?.peakCaption || 'Submission timestamps are required for hourly activity.'}</p>
      </section>
      <section className='ra-time-grid'>
        <article className='ra-panel ra-verify-panel'>
          <header className='ra-panel-heading'><div><h2><span className='ra-purple'><MetricIcon name='stopwatch' /></span>Average Verification Time</h2><p>Time from submission to admin review decision, by severity</p></div></header>
          <div className='ra-time-total'><b>{view?.verificationTotal || '—'}</b><span className='ra-faster'>{view?.verificationNote || ''}</span></div>
          <div className='ra-progress-list'>{verification.map(row => <ProgressRow key={row[0]} row={row} />)}</div>
          <p className='ra-time-caption'>{view?.verificationCaption || 'No review intervals loaded.'}</p>
        </article>
        <article className='ra-panel ra-resolution-panel'>
          <header className='ra-panel-heading'><div><h2><span className='ra-teal'><Clock /></span>Average Resolution Time</h2><p>Time from admin review to full field resolution, by type</p></div></header>
          <div className='ra-time-total'><b>{view?.resolutionTotal || '—'}</b><span className='ra-slower'>{view?.resolutionNote || ''}</span></div>
          <div className='ra-progress-list'>{resolution.map(row => <ProgressRow key={row[0]} row={row} />)}</div>
          <div className='ra-resolution-notes'><div><small>Fastest resolved</small><b>{view?.fastest.label || 'Not recorded'}</b><span>{view?.fastest.value || 'Not recorded'}</span></div><div><small>Slowest resolved</small><b>{view?.slowest.label || 'Not recorded'}</b><span>{view?.slowest.value || 'Not recorded'}</span></div></div>
        </article>
      </section>
      <section className='ra-bottom-grid'>
        <article className='ra-panel ra-status-panel'>
          <header className='ra-panel-heading'><div><h2>Report Status Distribution</h2><p>{view?.statusCaption || 'Waiting for backend records'}</p></div></header>
          <div className='ra-status-donut' aria-label={view?.statusDescription || 'Status data not loaded'} style={{ background: view?.statusGradient || '#e8edf4' }}><div /></div>
          <div className='ra-status-legend'>{(view?.statusLegend || []).map(item => <div key={item.key}><span className={item.key} style={{ background: item.color }} />{item.label}<b>{item.count}</b><small>{item.percentage}</small></div>)}</div>
        </article>
        <article className='ra-panel ra-trends-panel'>
          <header className='ra-panel-heading'><div><h2>Monthly Report Trends</h2><p>{view?.trendCaption || 'Waiting for monthly records'}</p></div></header>
          <TrendChart chart={view?.charts.trend} />
          <div className='ra-trend-legend'><span className='total'>Total</span><span className='approved'>Approved</span><span className='pending'>Pending</span><span className='denied'>Denied</span></div>
        </article>
      </section>
    </main>
  </div>
}

export default Reports_Analytics
