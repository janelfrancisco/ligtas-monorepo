import React, { useState } from 'react'
import { barangayOptions } from '../data/barangays'
import { getSessionUser } from '../api/client'
import { NavLink, useNavigate } from 'react-router-dom'
import '../Components/Reports_Analytics.css'
import '../Components/Reports_Analytics.print.css'
import '../Components/ReportsAnalyticsLayout.css'

import { loadReportAnalytics, reportStatusDistribution } from '../data/reportAnalytics.js'
import { downloadCsv } from '../data/table.js'
import Profile_Overlay from './Profile_Overlay.jsx'
import Notification from './Notification.jsx'

import shield from '../Components/Assets/ligtas-logo-on-dark.png'
import layout from '../Components/Assets/layoutfluid.png'
import map from '../Components/Assets/map.png'
import document from '../Components/Assets/document.png'
import stats from '../Components/Assets/stats.png'
import bell from '../Components/Assets/bell.png'
import apartment from '../Components/Assets/apartment.png'
import users from '../Components/Assets/users.png'
import clipboard from '../Components/Assets/clipboard.png'
import settings from '../Components/Assets/settings.png'
import exit from '../Components/Assets/exit.png'
import user from '../Components/Assets/user.png'
import { getPercentage } from '../Functions/Reports_Analytics.js'
import { useDatabaseResource } from '../data/useDatabaseResource.js'
import { useEmergencyMode } from '../api/useEmergencyMode.js'
import EmergencyModeToggle from '../Components/EmergencyModeToggle.jsx'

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
  ['bars', 'Total Reports', '—', 'Waiting for records', 'blue'],
  ['check', 'Verified Reports', '—', 'Waiting for records', 'green'],
  ['pin', 'Affected Barangays', '—', 'Waiting for records', 'orange'],
  ['check', 'Confirmed Incidents', '—', 'Waiting for verified records', 'teal'],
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

const duration = minutes => minutes < 1 ? '<1 min' : minutes < 60 ? Math.round(minutes)+' min' : (minutes/60).toFixed(1)+' hr'
export const TrendChart = ({ rows = [] }) => {
 if(!rows.length||!rows.some(row=>row.total>0))return <p className="ra-analytics-empty">No dated reports in this period.</p>
 const max=Math.max(4,Math.ceil(Math.max(...rows.map(row=>row.total))/4)*4),x=i=>55+i*660/Math.max(1,rows.length-1),y=n=>195-n/max*160;
 const series=[['total','Total'],['approved','Verified + resolved'],['pending','Pending'],['denied','Rejected']];
 const value=(row,key)=>key==='approved'?row.Verified+row.Resolved:key==='pending'?row.Pending:key==='denied'?row.Rejected:row.total;
 return <svg className="ra-month-chart" viewBox="0 0 760 255" role="img" aria-label="Report trends chart (Manila dates)">
  <text x="12" y="15">Reports</text>{[0,1,2,3,4].map(i=><g key={i}><path d={'M55 '+y(i*max/4)+'H715'} className="ra-gridline"/><text x="45" y={y(i*max/4)+4} textAnchor="end">{i*max/4}</text></g>)}
  {series.map(([key,label])=><path key={key} className={'ra-line ra-'+key+'-line'} d={rows.map((row,i)=>(i?'L':'M')+x(i)+' '+y(value(row,key))).join(' ')}><title>{label}</title></path>)}
  {rows.map((row,i)=><g key={row.date}>{(i===0||i===rows.length-1||i%Math.max(1,Math.ceil(rows.length/5))===0)&&<text x={x(i)} y="220" textAnchor="middle">{row.date}</text>}<circle tabIndex="0" cx={x(i)} cy={y(row.total)} r="5" fill="#2563eb"><title>{row.date+' (Manila): '+row.total+' reports; '+row.Verified+' verified; '+row.Resolved+' resolved; '+row.Pending+' pending; '+row.Rejected+' rejected'}</title></circle></g>)}
  <text x="385" y="248" textAnchor="middle">Submission date (Asia/Manila)</text>
 </svg>
}

const Reports_Analytics = () => {
  const navigate = useNavigate()
  const emergencyMode = useEmergencyMode()
  const [filters,setFilters]=useState({start:'',end:'',barangayId:'',reportType:'all'})
  const setFilter=(key,value)=>setFilters(current=>({...current,[key]:value}))
  const invalidRange=Boolean(filters.start&&filters.end&&filters.start>filters.end)
  const params=new URLSearchParams(Object.entries(filters).filter(([,value])=>value))
  const resource = useDatabaseResource('analytics/reports?'+params.toString(), null, loadReportAnalytics)
  const matching=resource.data?.filters && Object.entries(filters).every(([key,value])=>(resource.data.filters[key]||'')===value)
  const current = matching&&!invalidRange ? resource.data : null
  const view = current?.overview
  const distribution = reportStatusDistribution(view?.statusLegend);
  const metrics = view?.metrics || emptyMetrics
  const barangays = view?.barangays || []
  const roads = view?.roads || []

  const exportEnabled = Boolean(view) && !resource.loading && !resource.error
  return <div className='ra-page ra-analytics-page'>
    <aside className='ra-sidebar'>
      <div>
        <NavLink className='ra-brand' to='/Dashboard' aria-label='LigTAS Admin Panel home'><img className="app-brand-logo" src={shield} alt="LigTAS" /></NavLink>
        <nav className='ra-nav' aria-label='Main navigation'><ul>{navItems.map(([icon, label, href]) => <li key={label}><NavLink to={href} aria-label={label}><img src={icon} alt='' /><span>{label}</span></NavLink></li>)}</ul></nav>
      </div>
      <div className='ra-sidebar-footer'>

        <NavLink to="/Settings" aria-label="Settings"><img src={settings} alt='' /><span>Settings</span></NavLink>
        <button type="button" aria-label="Logout" onClick={() => navigate('/Login')}><img src={exit} alt='' /><span>Logout</span></button>
      </div>
    </aside>
    <header className='ra-header'><h1 className="module-header-title">Reports &amp; Analytics</h1>

      <div className='ra-header-actions'>
        <EmergencyModeToggle className="ra-emergency emergency-toggle" mode={emergencyMode} />
        <Notification><button type='button' className='ra-notification' aria-label='2 unread notifications'><img src={bell} alt='' /><i>2</i></button></Notification>
        <Profile_Overlay onLogout={() => navigate('/Login')}><img src={user} alt='Admin User' className='ra-avatar' /><span className='ra-user'><b>Admin User</b><small>System Administrator</small></span></Profile_Overlay>
      </div>
    </header>
    <main className='ra-main'>


      {resource.error && <p className="data-error" role="alert">{resource.error.message}{view ? ' Showing the last successfully loaded records.' : ''}</p>}
      <section className="ra-global-filters" aria-label="Analytics filters"><label>From<input type="date" aria-label="Date range start" title="Submission dates in Asia/Manila" value={filters.start} onChange={e=>setFilter('start',e.target.value)}/></label><label>To<input type="date" aria-label="Date range end" title="Submission dates in Asia/Manila" value={filters.end} onChange={e=>setFilter('end',e.target.value)}/></label><label>Barangay<select aria-label="Analytics barangay" value={filters.barangayId} onChange={e=>setFilter('barangayId',e.target.value)}><option value="">All permitted barangays</option>{barangayOptions.filter(item=>getSessionUser()?.role!=='BARANGAY_OFFICIAL'||item.value===getSessionUser()?.barangayId).map(item=><option key={item.value} value={item.value}>{item.label}</option>)}</select></label><label>Report Type<select aria-label="Analytics report type" value={filters.reportType} onChange={e=>setFilter('reportType',e.target.value)}><option value="all">All reports</option><option value="flood">Flood reports</option><option value="road">Road reports</option></select></label><button type="button" onClick={()=>setFilters({start:'',end:'',barangayId:'',reportType:'all'})}>Reset filters</button></section>
      {invalidRange&&<p role="alert" className="data-error">Start date must not be after end date.</p>}
      {resource.loading&&!view&&<p role="status">Loading analytics...</p>}
      <section className='ra-metrics' aria-label='Summary metrics'>
        {metrics.map(([icon, label, value, note, color]) => <article className='ra-metric-card' key={label}><span className={`ra-metric-icon ${color}`}><MetricIcon name={icon} /></span><p>{label}</p><h2>{value}</h2><small className={label === 'Total Flood Reports' ? 'ra-positive' : ''}>{note}</small></article>)}
      </section>
      <section className='ra-titlebar ra-export-toolbar'>

        <div className='ra-title-actions'><button type='button' className='ra-csv' disabled={!exportEnabled} onClick={() => downloadCsv('ligtas-analytics.csv', view.csvRows)}><Download />Export CSV</button><button type='button' className='ra-pdf' disabled={!exportEnabled} onClick={() => window.print()}><Download />Export PDF</button></div>
      </section>
      <section className='ra-flood-grid' aria-label='Flood report analytics'><article className='ra-panel ra-trends-panel'>
          <header className='ra-panel-heading'><div><h2>Report Trends</h2></div></header>
          <div className="ra-month-chart-scroll"><TrendChart rows={view?.trend} /></div>
          <div className='ra-trend-legend'><span className='total'>Total</span><span className='approved'>Verified + resolved</span><span className='pending'>Pending</span><span className='denied'>Rejected</span></div>
        </article><article className='ra-panel ra-status-panel'>
          <header className='ra-panel-heading'><div><h2>Report Status Distribution</h2></div></header>
          <div className='ra-status-donut' title='Reports with a recorded review status' role='img' aria-label={view ? distribution.description || 'No report status records' : 'Status data not loaded'} style={{ background: distribution.gradient }}><div><strong>{view ? distribution.total.toLocaleString('en-PH') : '\u2014'}</strong><small>Reports</small></div></div>
          {view && distribution.total === 0 && <p className='ra-status-empty' role='status'>No report status records are available yet.</p>}
          <div className='ra-status-legend'>{distribution.legend.map(item => <div key={item.key}><span className={item.key} style={{ background: item.color }} />{item.label}<b>{item.count}</b><small>{item.percentage}</small></div>)}</div>
        </article></section>
      <section className='ra-ranking-grid' aria-label='Location analytics'><article className='ra-panel ra-barangay-panel'>
          <header className='ra-panel-heading'><div><h2><Pin />Reports by Barangay</h2></div></header>
          {!barangays.length&&<p className='ra-analytics-empty'>No reports in this period.</p>}<div className='ra-barangay-list'>{barangays.map(([name, count], index) => <div className='ra-rank-row' key={`${name}-${index}`}><span className={index === 0 ? 'active' : ''}>{index + 1}</span><b>{name}</b><i><em style={{ width: `${getPercentage(count, view?.barangayMaximum || 1)}%` }} /></i><strong>{count}</strong></div>)}</div>
          <footer className='ra-rank-footer'><span>Total: <b>{view?.total ?? '—'} reports</b> across {barangays.length} saved barangay groups</span><b>{view?.barangayLeader || ''}</b></footer>
        </article><article className='ra-panel ra-roads-panel'>
          <header className='ra-panel-heading'><div><h2><Alert />Most Reported Roads</h2></div></header>
          <div className='ra-road-list' tabIndex={roads.length ? 0 : undefined} role='region' aria-label='Most reported roads ranking'>{roads.map(([name, barangay, count], index) => <div className='ra-road-row' key={`${name}-${index}`}><span>{index + 1}</span><div><b>{name}</b><small>{barangay}</small><i><em style={{ width: `${getPercentage(count, view?.roadMaximum || 1)}%` }} /></i></div><strong>{count}</strong></div>)}</div>
          {!roads.length && <p className='ra-analytics-empty'>No named road reports loaded.</p>}
        </article></section>
      <section className="ra-panel ra-response-performance" aria-label="Response Performance"><h2>Response Performance</h2><div className="ra-response-values"><p>Average Verification Time<strong>{current?.verification?.count ? duration(current.verification.averageMinutes) : current ? 'No reliable verification timestamps' : 'Unavailable'}</strong></p>{current?.resolution?.count>0&&<p>Average Resolution Time<strong>{duration(current.resolution.averageMinutes)}</strong></p>}</div></section>
      <section className="ra-panel ra-incident-analytics" aria-label="Incident Analytics"><h2>Incident Analytics</h2>{view?.incidents?<><div className="ra-response-values">{[['Confirmed incidents','confirmedIncidents'],['Grouped incidents','groupedIncidents'],['Supporting reports','supportingReports'],['Individual reports','individualReports']].map(([label,key])=><p key={key}>{label}<strong>{view.incidents[key].toLocaleString('en-PH')}</strong></p>)}</div><p>Confirmed incidents count each verified group once and each ungrouped verified report once, including resolved records. Supporting reports count original reports linked to groups within the selected filters.</p></>:<p>Incident analytics are unavailable.</p>}</section>
    </main>
  </div>
}

export default Reports_Analytics
