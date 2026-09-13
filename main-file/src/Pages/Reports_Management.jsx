import React, { useMemo, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import '../Components/Reports_Management.css'
import Profile_Overlay from './Profile_Overlay.jsx'
import Notification from './Notification.jsx'
import Reports_Window from './Reports_Window.jsx'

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
import { getActiveReportGroup } from '../Functions/Reports_Management.js'
import { useDatabaseResource } from '../data/useDatabaseResource.js'
import { useEmergencyMode } from '../api/useEmergencyMode.js'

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

const reportTabs = [
  {
    id: 'flood',
    label: 'Flood Reports',
    description: 'Manage and review flood reports from residents',
    reports: [
      { id: 'RPT-2026-001', name: 'Juan Dela Cruz', location: 'Barangay San Juan, Street 5', time: 'June 2, 2026 - 10:30 AM', metric: 'Water Level: 1.5m', summary: 'Severe flooding affecting residential area, water entering homes', level: 'critical', status: 'pending' },
      { id: 'RPT-2026-002', name: 'Maria Santos', location: 'Barangay Wawa, Main Road', time: 'June 2, 2026 - 09:15 AM', metric: 'Water Level: 1.2m', summary: 'Road impassable due to flooding', level: 'high', status: 'approved' },
      { id: 'RPT-2026-003', name: 'Pedro Reyes', location: 'Barangay Longos, Street 12', time: 'June 2, 2026 - 08:45 AM', metric: 'Water Level: 0.3m', summary: 'Minor flooding in low-lying areas', level: 'low', status: 'approved' },
      { id: 'RPT-2026-004', name: 'Ana Garcia', location: 'Barangay Dalig, Street 1', time: 'June 2, 2026 - 07:30 AM', metric: 'Water Level: 0.7m', summary: 'Water beginning to rise near the riverbank', level: 'low', status: 'denied' },
      { id: 'RPT-2026-005', name: 'Roberto Cruz', location: 'Barangay Pulong Gubat, Street 3', time: 'June 2, 2026 - 06:00 AM', metric: 'Water Level: 0.8m', summary: 'Flooding reported; evacuation recommended', level: 'medium', status: 'pending' },
    ],
  },
  {
    id: 'road',
    label: 'Roads Conditions Reports',
    description: 'Monitor road condition reports',
    reports: [
      { id: 'RD-2026-001', name: 'Carlos Hernandez', location: 'Barangay Maligaya Road', time: 'June 2, 2026 - 11:45 AM', metric: 'Condition: Impassable', summary: 'Road completely blocked by fallen tree and debris', level: 'critical', status: 'pending' },
      { id: 'RD-2026-002', name: 'Liza Gomez', location: 'Barangay Wawa, Highway', time: 'June 2, 2026 - 09:00 AM', metric: 'Condition: Damaged', summary: 'Large pothole causing traffic delays', level: 'medium', status: 'approved' },
      { id: 'RD-2026-003', name: 'Ramon Santos', location: 'Barangay San Juan, Main Road', time: 'June 2, 2026 - 08:00 AM', metric: 'Condition: Passable with Caution', summary: 'Minor cracks on road surface', level: 'low', status: 'approved' },
    ],
  },
  {
    id: 'evacuation',
    label: 'Evacuation Reports',
    description: 'Manage evacuation reports',
    reports: [
      { id: 'EV-2026-001', name: 'Emergency Response Team', location: 'Barangay Maligaya Gymnasium', time: 'June 2, 2026 - 10:00 AM', metric: 'Evacuees: 124 people', summary: 'Successfully evacuated 124 residents from Barangay San Juan', level: 'info', status: 'approved' },
      { id: 'EV-2026-002', name: 'Barangay Officials', location: 'Barangay Bonanza Hall', time: 'June 2, 2026 - 09:30 AM', metric: 'Evacuees: 87 people', summary: 'Evacuation center at full capacity, need additional facilities', level: 'high', status: 'pending' },
      { id: 'EV-2026-003', name: 'Maria Lopez', location: 'Barangay Central School', time: 'June 2, 2026 - 11:00 AM', metric: 'Evacuees: 45 people', summary: 'Families with elderly members require medical assistance', level: 'medium', status: 'approved' },
    ],
  },
  {
    id: 'alerts',
    label: 'Announcement/Alert History',
    description: 'View history of sent alerts and announcements',
    reports: [
      { id: 'ALT-2026-001', name: 'Critical Flood Warning', location: 'All Barangays', time: 'June 2, 2026 - 12:00 PM', metric: 'Recipients: 1,240', summary: 'Severe flooding reported in next 2 hours. Evacuate immediately.', level: 'critical', status: 'sent' },
      { id: 'ALT-2026-002', name: 'Road Closure Alert', location: 'Barangay Pulong Gubat', time: 'June 2, 2026 - 10:30 AM', metric: 'Recipients: 800', summary: 'Balagtas–Guiguinto Road is now closed due to flooding.', level: 'warning', status: 'sent' },
      { id: 'ALT-2026-003', name: 'Weather Advisory', location: 'All Barangays', time: 'June 2, 2026 - 08:00 AM', metric: 'Recipients: 1,500', summary: 'Heavy rainfall expected in the next 6 hours.', level: 'info', status: 'sent' },
    ],
  },
]

const iconPaths = {
  pin: <><path d="M12 21s6-5.2 6-11a6 6 0 1 0-12 0c0 5.8 6 11 6 11Z" /><circle cx="12" cy="10" r="2" /></>,
  clock: <><circle cx="12" cy="12" r="8" /><path d="M12 7v5l3 2" /></>,
  drop: <path d="M12 3.2S6.8 9.1 6.8 13.4A5.2 5.2 0 0 0 12 18.6a5.2 5.2 0 0 0 5.2-5.2C17.2 9.1 12 3.2 12 3.2Z" />,
  eye: <><path d="M2.8 12s3.3-5 9.2-5 9.2 5 9.2 5-3.3 5-9.2 5-9.2-5-9.2-5Z" /><circle cx="12" cy="12" r="2.2" /></>,
  check: <><circle cx="12" cy="12" r="8.5" /><path d="m8.5 12 2.3 2.3 4.8-5" /></>,
  close: <><circle cx="12" cy="12" r="8.5" /><path d="m9.3 9.3 5.4 5.4m0-5.4-5.4 5.4" /></>,
  image: <><rect x="4" y="4" width="16" height="16" rx="2" /><circle cx="9" cy="9" r="1.2" /><path d="m5.6 17 4.4-4.4 2.7 2.7 2.2-2.2 3.5 4" /></>,
  download: <><path d="M12 3v10m0 0 3.5-3.5M12 13 8.5 9.5M4 15v4h16v-4" /></>,
}

const Icon = ({ name, className = '' }) => <svg className={`rm-icon ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{iconPaths[name]}</svg>

const displayStatus = (status) => status === 'sent' ? 'Sent' : status[0].toUpperCase() + status.slice(1)

const ReportVisual = ({ report }) => <div className="rm-report-placeholder"><span className={`rm-level ${report.level}`}>{report.level}</span><Icon name="image" /><span className={`rm-review-tag ${report.status}`}>{displayStatus(report.status)}</span></div>

const ReportCard = ({ report, onView }) => (
  <article className={`rm-report-card ${report.status}`}>
    <ReportVisual report={report} />
    <div className="rm-report-body">
      <h2>{report.id}</h2>
      <p className="rm-reporter">{report.name}</p>
      <div className="rm-report-meta">
        <span><Icon name="pin" />{report.location}</span>
        <span><Icon name="clock" />{report.time}</span>
        <span className="rm-metric"><Icon name="drop" />{report.metric}</span>
      </div>
      <p className="rm-summary">{report.summary}</p>
      <footer className="rm-report-actions">
        <button type="button" onClick={() => onView(report)}><Icon name="eye" />View</button>
      </footer>
    </div>
  </article>
)

const statusFromBackend = { Pending: 'pending', Verified: 'approved', Rejected: 'denied', Resolved: 'approved' }
const statusToBackend = { approved: 'Verified', denied: 'Rejected', pending: 'Pending' }
const levelFromPriority = (priority) => {
  if (priority === 'Critical') return 'critical'
  if (priority === 'High') return 'high'
  if (priority === 'Normal') return 'low'
  return 'medium'
}
const formatReportTime = (value) => {
  const seconds = value?._seconds ?? value?.seconds
  if (seconds) return new Date(seconds * 1000).toLocaleString()
  return 'Recently'
}
const transformReport = (report) => ({
  id: report.id,
  name: report.reporter || 'Unknown',
  location: report.location || 'Not specified',
  time: formatReportTime(report.createdAt),
  metric: report.condition || '',
  summary: report.description || '',
  level: levelFromPriority(report.priority),
  status: statusFromBackend[report.status] || 'pending',
})

const Reports_Management = () => {
  const [activeTab, setActiveTab] = useState('flood')
  const [searchTerm, setSearchTerm] = useState('')
  const [status, setStatus] = useState('all')
  const [selectedReport, setSelectedReport] = useState(null)
  const navigate = useNavigate()
  const { isEmergencyActive, toggleEmergency: setIsEmergencyActive } = useEmergencyMode()
  const { data: rawReportsData, request: saveReport, refresh: refreshReports } = useDatabaseResource('reports', [])
  const rawReports = Array.isArray(rawReportsData) ? rawReportsData : []

  const reportGroups = useMemo(() => {
    const floodReports = rawReports.filter((item) => item.type === 'Flooding').map(transformReport)
    const roadReports = rawReports.filter((item) => item.type === 'Road Obstruction').map(transformReport)
    return reportTabs.map((tab) => {
      if (tab.id === 'flood' && floodReports.length) return { ...tab, reports: floodReports }
      if (tab.id === 'road' && roadReports.length) return { ...tab, reports: roadReports }
      return tab
    })
  }, [rawReports])

  const activeGroup = getActiveReportGroup(reportGroups, activeTab)

  const updateReportStatus = async (report, nextStatus) => {
    try {
      await saveReport('/' + encodeURIComponent(report.id), { method: 'PATCH', body: { status: statusToBackend[nextStatus] || 'Pending' } })
      await refreshReports()
    } catch (error) {
      throw error
    }
  }

  const visibleReports = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    return activeGroup.reports.filter((report) => {
      const searchable = `${report.id} ${report.name} ${report.location} ${report.summary}`.toLowerCase()
      return (!query || searchable.includes(query)) && (status === 'all' || report.status === status)
    })
  }, [activeGroup, searchTerm, status])

  return (
    <div className="rm-page">
      <aside className="rm-sidebar">
        <div>
          <NavLink className="rm-brand" to="/Dashboard" aria-label="LigTAS Admin Panel home"><span><img src={shield} alt="" /></span><div><h1>LigTAS</h1><p>Admin Panel</p></div></NavLink>
          <nav className="rm-nav" aria-label="Main navigation"><ul>{navItems.map(([icon, label, href]) => <li key={label}><NavLink to={href}><img src={icon} alt="" /><span>{label}</span></NavLink></li>)}</ul></nav>
        </div>
        <div className="rm-sidebar-footer"><NavLink to="/Support"><img src={help} alt="" /><span>Support</span></NavLink><NavLink to="/Settings"><img src={settings} alt="" /><span>Settings</span></NavLink><button type="button" onClick={() => navigate('/Login')}><img src={exit} alt="" /><span>Logout</span></button></div>
      </aside>

      <header className="rm-header">
        <label className="rm-global-search"><img src={search} alt="" /><input type="search" placeholder="Search reports, alerts, users, locations..." /></label>
        <div className="rm-header-actions"><button type="button" className={`rm-emergency emergency-toggle${isEmergencyActive ? ' is-active' : ''}`}onClick={() => setIsEmergencyActive((current) => !current)}><img src={warning} alt="" /><span><b>{isEmergencyActive ? 'Deactivate Emergency' : 'Activate Emergency'}</b><small>Mobile App Mode</small></span></button><Notification><button type="button" className="rm-notification" aria-label="2 unread notifications"><img src={bell} alt="" /><i>2</i></button></Notification><Profile_Overlay onLogout={() => navigate('/Login')}><img src={user} alt="Admin User" className="rm-avatar" /><span className="rm-user"><b>Admin User</b><small>System Administrator</small></span></Profile_Overlay></div>
      </header>

      <main className="rm-main">
        <section className="rm-page-heading"><div><h1>Reports Management</h1><p>{activeGroup.description}</p></div><div className="rm-export-actions"><button type="button" className="rm-csv"><Icon name="download" />Export CSV</button><button type="button" className="rm-pdf"><Icon name="download" />Export PDF</button></div></section>
        <nav className="rm-tabs" aria-label="Report categories">{reportGroups.map((tab) => <button type="button" onClick={() => { setActiveTab(tab.id); setStatus('all') }} className={tab.id === activeTab ? 'active' : ''} key={tab.id}>{tab.label}<span>{tab.reports.length}</span></button>)}</nav>
        <section className="rm-report-area">
          <div className="rm-filter-row"><label className="rm-report-search"><img src={search} alt="" /><input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} type="search" placeholder="Search by name, location, or report ID..." /></label><label className="rm-status-select"><span className="sr-only">Report status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">AllStatus</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="denied">Denied</option><option value="sent">Sent</option></select></label></div>
          {visibleReports.length ? <div className="rm-report-grid">{visibleReports.map((report) => <ReportCard report={report} onView={setSelectedReport} key={report.id} />)}</div> : <div className="rm-empty">No reports match the current search and status filter.</div>}
        </section>
      </main>
      {selectedReport && <Reports_Window report={selectedReport} onClose={() => setSelectedReport(null)} onApprove={(report) => updateReportStatus(report, 'approved')} onDeny={(report) => updateReportStatus(report, 'denied')} />}
    </div>
  )
}

export default Reports_Management