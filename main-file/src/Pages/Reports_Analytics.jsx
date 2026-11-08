import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import '../Components/Reports_Analytics.css'
import '../Components/Reports_Analytics.print.css'
import '../Components/ReportsAnalyticsLayout.css'
import { EvacueesByBarangay, CenterUtilization } from '../Components/EvacuationAnalyticsCharts'
import { loadReportAnalytics } from '../data/reportAnalytics.js'
import { downloadCsv } from '../data/table.js'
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
import clipboard from '../Components/Assets/clipboard.png'
import help from '../Components/Assets/interrogation.png'
import settings from '../Components/Assets/settings.png'
import exit from '../Components/Assets/exit.png'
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
  ['bars', 'Total Flood Reports', '—', 'Waiting for records', 'blue'],
  ['check', 'Verified Reports', '—', 'Waiting for records', 'green'],
  ['pin', 'Affected Barangays', '—', 'Waiting for records', 'orange'],
  ['people', 'Total Evacuees', '—', 'Waiting for current check-ins', 'teal'],
]

const MetricIcon = ({ name }) => {
  if (name === 'pin') return <Pin />
  if (name === 'people') return <Icon><circle cx='9' cy='8' r='3' /><path d='M3 21v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M21 21v-2a6 6 0 0 0-4-5' /></Icon>
  if (name === 'bars') return <Icon><path d='M6 19v-5m6 5V5m6 14v-9' /></Icon>
  if (name === 'stopwatch') return <Icon><circle cx='12' cy='13' r='7' /><path d='M9 3h6m-3 3v2m0 5 3-2' /></Icon>
  if (name === 'clock') return <Clock />
  if (name === 'trend') return <Icon><path d='m5 15 5-5 3 3 6-7M14 6h5v5' /></Icon>
  return <Icon><circle cx='12' cy='12' r='8' /><path d='m8.5 12 2.3 2.3 4.8-5' /></Icon>
}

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
  const view = resource.data?.overview
  const metrics = view?.metrics || emptyMetrics
  const barangays = view?.barangays || []
  const roads = view?.roads || []
  const verification = view?.verification || []
  const period = view?.periodLabel || 'Waiting for backend'
  const exportEnabled = Boolean(view) && !resource.loading && !resource.error
  return <div className='ra-page ra-analytics-page' style={{ backgroundColor: '#DBEAFE' }}>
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
      <GlobalSearch className='ra-global-search' />
      <div className='ra-header-actions'>
        <button type='button' className={`ra-emergency emergency-toggle${isEmergencyActive ? ' is-active' : ''}`} onClick={() => setIsEmergencyActive((current) => !current)}><img src={warning} alt='' /><span><b>{isEmergencyActive ? 'Deactivate Emergency' : 'Activate Emergency'}</b><small>Mobile App Mode</small></span></button>
        <Notification><button type='button' className='ra-notification' aria-label='2 unread notifications'><img src={bell} alt='' /><i>2</i></button></Notification>
        <Profile_Overlay onLogout={() => navigate('/Login')}><img src={user} alt='Admin User' className='ra-avatar' /><span className='ra-user'><b>Admin User</b><small>System Administrator</small></span></Profile_Overlay>
      </div>
    </header>
    <main className='ra-main'>
      <section className='ra-titlebar'>
        <div><h1>Reports &amp; Analytics</h1><p>{view?.scopeLabel || 'Balagtas, Bulacan'} — {period}</p></div>
        <div className='ra-title-actions'><button type='button' className='ra-csv' disabled={!exportEnabled} onClick={() => downloadCsv('ligtas-analytics.csv', view.csvRows)}><Download />Export CSV</button><button type='button' className='ra-pdf' disabled={!exportEnabled} onClick={() => window.print()}><Download />Export PDF</button></div>
      </section>
      <p className='data-status' role={resource.error ? 'alert' : 'status'}>{resource.error ? `${resource.error.message}${view ? ' Showing the last successfully loaded records.' : ''}` : resource.loading ? 'Loading report analytics…' : view ? `Updated ${view.retrievedLabel} (Manila). Data refreshes every 15 seconds.` : 'Waiting for backend records.'}</p>
      <section className='ra-metrics' aria-label='Summary metrics'>
        {metrics.map(([icon, label, value, note, color]) => <article className='ra-metric-card' key={label}><span className={`ra-metric-icon ${color}`}><MetricIcon name={icon} /></span><p>{label}</p><h2>{value}</h2><small className={label === 'Total Flood Reports' ? 'ra-positive' : ''}>{note}</small></article>)}
      </section>
      <section className='ra-flood-grid' aria-label='Flood report analytics'><article className='ra-panel ra-trends-panel'>
          <header className='ra-panel-heading'><div><h2>Monthly Report Trends</h2><p>{view?.trendCaption || 'Waiting for monthly records'}</p></div></header>
          <div className="ra-month-chart-scroll"><TrendChart chart={view?.charts.trend} /></div>
          <div className='ra-trend-legend'><span className='total'>Total</span><span className='approved'>Verified + resolved</span><span className='pending'>Pending</span><span className='denied'>Rejected</span></div>
        </article><article className='ra-panel ra-status-panel'>
          <header className='ra-panel-heading'><div><h2>Report Status Distribution</h2><p>{view?.statusCaption || 'Waiting for backend records'}</p></div></header>
          <div className='ra-status-donut' role='img' aria-label={view?.statusDescription || 'Status data not loaded'} style={{ background: view?.statusGradient || '#e8edf4' }}><div /></div>
          <div className='ra-status-legend'>{(view?.statusLegend || []).map(item => <div key={item.key}><span className={item.key} style={{ background: item.color }} />{item.label}<b>{item.count}</b><small>{item.percentage}</small></div>)}</div>
        </article></section>
      <section className='ra-ranking-grid' aria-label='Location analytics'><article className='ra-panel ra-barangay-panel'>
          <header className='ra-panel-heading'><div><h2><Pin />Most Reported Barangays</h2><p>Total report submissions per barangay, {period}</p></div></header>
          <div className='ra-barangay-list'>{barangays.map(([name, count], index) => <div className='ra-rank-row' key={`${name}-${index}`}><span className={index === 0 ? 'active' : ''}>{index + 1}</span><b>{name}</b><i><em style={{ width: `${getPercentage(count, view?.barangayMaximum || 1)}%` }} /></i><strong>{count}</strong></div>)}</div>
          <footer className='ra-rank-footer'><span>Total: <b>{view?.total ?? '—'} reports</b> across {barangays.length} saved barangay groups</span><b>{view?.barangayLeader || ''}</b></footer>
        </article><article className='ra-panel ra-roads-panel'>
          <header className='ra-panel-heading'><div><h2><Alert />Most Affected Roads</h2><p>Road reports by saved road or location, {period}</p></div></header>
          <div className='ra-road-list'>{roads.map(([name, barangay, count], index) => <div className='ra-road-row' key={`${name}-${index}`}><span>{index + 1}</span><div><b>{name}</b><small>{barangay}</small><i><em style={{ width: `${getPercentage(count, view?.roadMaximum || 1)}%` }} /></i></div><strong>{count}</strong></div>)}</div>
          {!roads.length && <p className='ra-analytics-empty'>No named road reports loaded.</p>}
        </article></section>
      <section className='ra-evacuation-grid' aria-label='Evacuation analytics'><EvacueesByBarangay data={view?.evacuation} /><CenterUtilization data={view?.evacuation} /></section>
      <section className='ra-performance-grid' aria-label='Performance analytics'><article className='ra-panel ra-verify-panel'>
          <header className='ra-panel-heading'><div><h2><span className='ra-purple'><MetricIcon name='stopwatch' /></span>Average Verification Time</h2><p>Time from submission to admin review decision, by severity</p></div></header>
          <div className='ra-time-total'><b>{view?.verificationTotal || '—'}</b><span className='ra-faster'>{view?.verificationNote || ''}</span></div>
          <div className='ra-progress-list'>{verification.map(row => <ProgressRow key={row[0]} row={row} />)}</div>
        </article></section>
    </main>
  </div>
}

export default Reports_Analytics
