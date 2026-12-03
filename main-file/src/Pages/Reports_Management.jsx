import { newestReportFirst, reportMillis } from '../data/reportOrder';
import useConfirmation from '../hooks/useConfirmation';
import Pagination from "../Components/Pagination";
import { getSessionUser } from '../api/client';
import { reportStatusLabel, reportReviewStatus } from '../data/reportTablePresentation';
import { reportDisplayId, reportDisplayLabel } from '../data/reportDisplayId';
import ReporterRoleBadge from '../Components/ReporterRoleBadge';
import { recordedReporterRole } from '../data/reporterRole';
import RefreshButton from '../Components/RefreshButton';
import ReportTable from '../Components/ReportTable.jsx'
import { downloadCsv } from '../data/table.js'
import { timestamp, coordinate } from '../data/monitoring.js'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, useNavigate, useSearchParams } from 'react-router-dom'
import '../Components/Reports_Management.css'
import Profile_Overlay from './Profile_Overlay.jsx'
import Notification from './Notification.jsx'
import Reports_Window from './Reports_Window.jsx'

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
import search from '../Components/Assets/search.png'
import user from '../Components/Assets/user.png'
import { getActiveReportGroup } from '../Functions/Reports_Management.js'
import { useDatabaseResource } from '../data/useDatabaseResource.js'
import { useEmergencyMode } from '../api/useEmergencyMode.js'
import EmergencyModeToggle from '../Components/EmergencyModeToggle.jsx'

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
  { id: 'flood', label: 'Flood Reports', description: 'Review resident reports. BO approvals appear here automatically; resident alerts are created separately by the LGU Admin.', reports: [] },
  { id: 'road', label: 'Road Conditions Reports', description: 'Review road reports. BO approvals appear here automatically; resident alerts are created separately by the LGU Admin.', reports: [] },
]

// Module-level constant — parehong reference sa bawat render, iniiwasan ang infinite loop
const emptyReportsPlaceholder = []

const iconPaths = {
  reset: <><path d="M3 10a9 9 0 1 1 2 8M3 4v6h6" /></>,
  list: <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />,
  cards: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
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

const displayStatus = reportStatusLabel

const ReportVisual = ({ report }) => {
  const [failedImageUrl, setFailedImageUrl] = useState(null)
  const imageUrl = report.attachments?.[0]?.url
  const imageFailed = Boolean(imageUrl && failedImageUrl === imageUrl)
  return <div className="rm-report-placeholder">
    {imageUrl && !imageFailed
      ? <img className="rm-report-photo" src={imageUrl} alt={`Report ${report.id}`} loading="lazy" onError={() => setFailedImageUrl(imageUrl)} />
      : <span className="rm-no-photo"><Icon name="image" />{imageUrl ? 'Photo unavailable' : 'No photo attached'}</span>}
    <span className={`rm-level ${report.level}`}>{report.level}</span>
    <span className={`rm-review-tag ${report.status}`}>{displayStatus(report.status)}</span>
  </div>
}

const ReportCard = ({ report, onView, selection }) => (
  <article className={`rm-report-card ${report.status}`} data-no-translate>
    <ReportVisual report={report} />
    <div className="rm-report-body">
      {selection && <label className="rm-card-select"><input type="checkbox" aria-label={'Select report ' + (report.displayId ? reportDisplayLabel(report.displayId) : report.name)} disabled={selection.disabled || report.status !== 'approved' || report.readOnly} checked={selection.ids.has(report.id)} onChange={event => selection.toggleMany([report.id], event.target.checked)} />Select</label>}
      <h2>{reportDisplayLabel(report.displayId)}</h2>{report.incidentId && <span className="rm-incident-badge" title={report.incidentId}>Incident #{report.incidentId.slice(0, 6).toUpperCase()} · {report.incidentReportCount} reports</span>}
      <p className="rm-reporter reporter-name-with-role"><span>{report.name}</span><ReporterRoleBadge role={report.reporterRole} /></p>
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

function ReportCards({ reports, onView, selection }) {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const pages = Math.max(1, Math.ceil(reports.length / size));
  const current = Math.min(page, pages);
  const start = (current - 1) * size;
  const pageRows = reports.slice(start, start + size);
  const eligible = pageRows.filter(row => row.status === 'approved' && !row.readOnly);
  const allSelected = eligible.length > 0 && eligible.every(row => selection?.ids.has(row.id));
  return <section aria-label="Report cards">
    <div className="data-toolbar rm-cards-size"><label>Cards per page <select aria-label="Cards per page" value={size} onChange={event => { setSize(Number(event.target.value)); setPage(1); }}><option>10</option><option>25</option><option>50</option></select></label>
      {selection && <label><input type="checkbox" aria-label="Select verified reports on this page" disabled={selection.disabled || !eligible.length} checked={allSelected} ref={node => { if (node) node.indeterminate = !allSelected && eligible.some(row => selection.ids.has(row.id)); }} onChange={event => selection.toggleMany(eligible.map(row => row.id), event.target.checked)} />Select page</label>}
    </div>
    <div className="rm-report-grid">{pageRows.map(report => <ReportCard report={report} onView={onView} selection={selection} key={report.id} />)}</div>
    <Pagination total={reports.length} page={current} pageSize={size} onPageChange={setPage} noun="reports" />
  </section>;
}

const statusFromBackend = { pending: 'pending', verified: 'approved', approved: 'approved', rejected: 'denied', denied: 'denied', resolved: 'resolved' }
const levelFromPriority = (priority) => {
  if (String(priority).toLowerCase() === 'critical') return 'critical'
  if (String(priority).toLowerCase() === 'high') return 'high'
  if (['normal', 'low'].includes(String(priority).toLowerCase())) return 'low'
  return 'medium'
}
const formatReportTime = timestamp
const attachmentUrl = (value) => {
  if (typeof value === 'string') return value.trim() || null
  if (!value || typeof value !== 'object') return null
  const url = value.url || value.secure_url || value.secureUrl || value.uri || value.downloadURL || value.downloadUrl || value.download_url || value.imageUrl || value.imageURL || value.photoUrl || value.photoURL || value.src || value.data?.url
  return typeof url === 'string' && url.trim() ? url.trim() : null
}
const reportAttachments = (report) => {
  const values = [report.attachments, report.photos, report.photoUrls, report.photoUrl, report.photoURL, report.photoUri, report.photoURI, report.imageUrls, report.imageUrl, report.imageURL, report.imageUri, report.imageURI, report.images, report.image, report.media, report.evidence]
    .flatMap(value => Array.isArray(value) ? value.flat(Infinity) : value ? [value] : [])
  const seen = new Set()
  return values.map(value => ({ id: value?.id, url: attachmentUrl(value) })).filter(item => item.url && !seen.has(item.url) && seen.add(item.url))
}
export const transformReport = (report) => ({
  id: report.id,
  position: coordinate(report),
  incidentId: report.incidentId, incidentReportCount: report.incidentReportCount, incidentReportIds: report.incidentReportIds, reportType: report.type || report.reportType,
  submittedAt: reportMillis(report.createdAt) ?? reportMillis(report.submittedAt),
  resolvedAt: report.resolvedAt,
  reporterRole: recordedReporterRole(report),
  displayId: reportDisplayId(report.displayId),
  attachments: reportAttachments(report),
  name: report.reporterName || report.reporter || 'Unknown',
  location: report.location || 'Not specified',
  time: formatReportTime(reportMillis(report.createdAt) ?? reportMillis(report.submittedAt)),
  metric: report.waterLevel ? `Water Level: ${report.waterLevel}` : report.roadStatus ? `Road Status: ${report.roadStatus}` : '',
  summary: report.description || '',
  level: levelFromPriority(report.priority),
  status: statusFromBackend[reportReviewStatus(report)] || 'unknown',
})

const Reports_Management = () => {
  const [confirm, confirmationDialog] = useConfirmation();
  const canResolve = ['LGU_ADMIN', 'SUPER_ADMIN'].includes(getSessionUser()?.role);
  const [selectionState, setSelectionState] = useState({ scope: '', ids: [] });
  const bulkBusy = useRef(false);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [bulkResult, setBulkResult] = useState(null);
  const [view, setView] = useState('table')
  const [searchParams, setSearchParams] = useSearchParams()
  const incomingCategory = searchParams.get('category') || ''
  const [activeTab, setActiveTab] = useState(incomingCategory === 'road' ? 'road' : 'flood')
  const [searchTerm, setSearchTerm] = useState('')
  const [status, setStatus] = useState('all')
  const [reporterType, setReporterType] = useState('all')
  const [selectedReport, setSelectedReport] = useState(null)
  const [filterReset, setFilterReset] = useState(0)
  const incomingSearch = searchParams.get('search') || ''
  useEffect(() => {
    if (['flood', 'road'].includes(incomingCategory)) setActiveTab(incomingCategory)
  }, [incomingCategory])
  const navigate = useNavigate()
  const emergencyMode = useEmergencyMode()
  const { data: rawReportsData, request: saveReport, refresh: refreshReports, loading, error } = useDatabaseResource('reports', emptyReportsPlaceholder)
  const rawReports = Array.isArray(rawReportsData) ? rawReportsData : emptyReportsPlaceholder

  const reportGroups = useMemo(() => {
    const sorted = [...rawReports].sort(newestReportFirst)
    const floodReports = sorted.filter((item) => item.type === 'flood' || item.reportType === 'flood').map(transformReport)
    const roadReports = sorted.filter((item) => item.type === 'road' || item.reportType === 'road').map(transformReport)
    return reportTabs.map((tab) => {
      if (tab.id === 'flood') return { ...tab, reports: floodReports }
      if (tab.id === 'road') return { ...tab, reports: roadReports }
      return tab
    })
  }, [rawReports])

  const [hasLoadedReports, setHasLoadedReports] = useState(false)
  useEffect(() => {
    if (!loading && !error && Array.isArray(rawReportsData)) setHasLoadedReports(true)
  }, [loading, error, rawReportsData])
  const summaryAvailable = hasLoadedReports || (!loading && !error && Array.isArray(rawReportsData))
  const floodSummary = useMemo(() => {
    const reports = reportGroups.find(group => group.id === 'flood')?.reports || []
    return { total: reports.length, pending: reports.filter(report => report.status === 'pending').length,
      verified: reports.filter(report => report.status === 'approved').length, rejected: reports.filter(report => report.status === 'denied').length,
      hasOtherStatuses: reports.some(report => !['pending', 'approved', 'denied'].includes(report.status)) }
  }, [reportGroups])
  const summaryCards = [
    { key:'total', title:'Total Reports', description:'All recorded flood reports', icon:'list', value:floodSummary.total },
    { key:'pending', title:'Pending Verification', description:'Reports awaiting review', icon:'clock', value:floodSummary.pending },
    { key:'verified', title:'Verified Reports', description:'Reports confirmed by authorized personnel', icon:'check', value:floodSummary.verified },
    { key:'rejected', title:'Rejected Reports', description:'Reports that were rejected', icon:'close', value:floodSummary.rejected },
  ]

  useEffect(() => {
    if (!incomingSearch) return
    const normalized = incomingSearch.trim().toLowerCase()
    setSearchTerm(incomingSearch)
    setStatus('all')
    setReporterType('all')
    const matchingGroup = reportGroups.find(group => group.reports.some(report => `${report.displayId || ''} ${report.id} ${report.name} ${report.location} ${report.summary}`.toLowerCase().includes(normalized)))
    if (matchingGroup) setActiveTab(matchingGroup.id)
  }, [incomingSearch, reportGroups])

  const activeResource = { loading, error, refresh: refreshReports }
  const activeGroup = getActiveReportGroup(reportGroups, activeTab)
  const currentSelectedReport = activeGroup.reports.find(report => report.id === selectedReport?.id) ?? null
  const resolveReport = async report => {
    if (!canResolve || report.readOnly || report.status !== 'approved') throw new Error('Only verified reports can be marked resolved.')
    await saveReport('/' + encodeURIComponent(report.id) + (report.incidentId ? '/incident' : ''), { method: report.incidentId ? 'POST' : 'PATCH', body: report.incidentId ? { operation: 'resolve' } : { status: 'Resolved' } })
    await refreshReports()
  }

  const visibleReports = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    return activeGroup.reports.filter((report) => {
      const searchable = `${report.displayId || ''} ${report.id} ${report.name} ${report.location} ${report.summary}`.toLowerCase()
      return (!query || searchable.includes(query)) && (status === 'all' || report.status === status) && (reporterType === 'all' || report.reporterRole === reporterType)
    })
  }, [activeGroup, searchTerm, status, reporterType])

  const filterKey = JSON.stringify([activeTab, status, searchTerm, reporterType, filterReset]);
  useEffect(() => { setSelectionState({ scope: filterKey, ids: [] }); setBulkResult(null); }, [filterKey]);
  const resetFilters = () => {
    setSearchTerm(''); setStatus('all'); setReporterType('all'); setActiveTab('flood');
    setSelectionState({ scope: '', ids: [] }); setBulkResult(null); setFilterReset(value => value + 1);
    if (searchParams.has('search')) { const next = new URLSearchParams(searchParams); next.delete('search'); setSearchParams?.(next, { replace: true }); }
  };
  const eligibleIds = new Set(visibleReports.filter(report => report.status === 'approved' && !report.readOnly).map(report => report.id));
  const selectedIds = new Set(selectionState.scope === filterKey ? selectionState.ids.filter(id => eligibleIds.has(id)) : []);
  const toggleMany = (ids, checked) => {
    if (bulkSaving || !canResolve) return;
    setBulkResult(null);
    const next = new Set(selectedIds);
    ids.forEach(id => { if (eligibleIds.has(id)) { if (checked) next.add(id); else next.delete(id); } });
    setSelectionState({ scope: filterKey, ids: [...next] });
  };
  const selection = canResolve ? { ids: selectedIds, toggleMany, disabled: bulkSaving } : null;
  const resolveSelected = async () => {
    if (!canResolve || bulkBusy.current || !selectedIds.size) return;
    if (!await confirm({ title: 'Resolve selected reports?', message: 'Mark ' + selectedIds.size + ' selected report(s), including all linked incident reports, as resolved?', confirmLabel: 'Resolve reports' })) return;
    bulkBusy.current = true;
    const scope = filterKey;
    const reports = visibleReports.filter(report => selectedIds.has(report.id) && report.status === 'approved');
    setBulkSaving(true);
    setBulkResult(null);
    const failed = [], succeeded = [];
    for (const report of reports) {
      try {
        await saveReport('/' + encodeURIComponent(report.id) + (report.incidentId ? '/incident' : ''), { method: report.incidentId ? 'POST' : 'PATCH', body: report.incidentId ? { operation: 'resolve' } : { status: 'Resolved' } });
        succeeded.push(report.id);
      } catch (error) { failed.push({ id: report.id, message: error.message || 'Update failed.' }); }
    }
    setSelectionState(current => current.scope === scope ? { scope, ids: current.ids.filter(id => !succeeded.includes(id)) } : current);
    setBulkResult({ failed: failed.length, message: succeeded.length + ' report(s) resolved.' + (failed.length ? ' ' + failed.length + ' failed and remain selected. ' + failed[0].message : '') });
    try { await refreshReports(); } catch { setBulkResult(current => ({ ...current, failed: current?.failed || 0, message: (current?.message || '') + ' Refresh unavailable. Reload the list to confirm current statuses.' })); }
    bulkBusy.current = false;
    setBulkSaving(false);
  };

  return (
    <div className="rm-page">{confirmationDialog}
      <aside className="rm-sidebar">
        <div>
          <NavLink className="rm-brand" to="/Dashboard" aria-label="LigTAS Admin Panel home"><img className="app-brand-logo" src={shield} alt="LigTAS" /></NavLink>
          <nav className="rm-nav" aria-label="Main navigation"><ul>{navItems.map(([icon, label, href]) => <li key={label}><NavLink to={href} aria-label={label}><img src={icon} alt="" /><span>{label}</span></NavLink></li>)}</ul></nav>
        </div>
        <div className="rm-sidebar-footer"><NavLink to="/Settings" aria-label="Settings"><img src={settings} alt="" /><span>Settings</span></NavLink><button type="button" aria-label="Logout" onClick={() => navigate('/Login')}><img src={exit} alt="" /><span>Logout</span></button></div>
      </aside>

      <header className="rm-header"><h1 className="module-header-title">Reports Management</h1>

        <div className="rm-header-actions"><RefreshButton label="Refresh reports" loading={activeResource.loading} onClick={activeResource.refresh} /><EmergencyModeToggle className="rm-emergency emergency-toggle" mode={emergencyMode} /><Notification><button type="button" className="rm-notification" aria-label="2 unread notifications"><img src={bell} alt="" /><i>2</i></button></Notification><Profile_Overlay onLogout={() => navigate('/Login')}><img src={user} alt="Admin User" className="rm-avatar" /><span className="rm-user"><b>Admin User</b><small>System Administrator</small></span></Profile_Overlay></div>
      </header>

      <main className="rm-main">

        <section className="rm-summary-cards" aria-label="Flood report summary">
          {summaryCards.map(card => <article className={'rm-summary-card rm-summary-' + card.key} key={card.key}>
            <div className="rm-summary-top"><span className="rm-summary-icon"><Icon name={card.icon} /></span>{(loading || error || !summaryAvailable) && <span className="rm-summary-state">{loading ? 'Updating...' : error && summaryAvailable ? 'Last saved' : 'Unavailable'}</span>}</div>
            <h2>{card.title}</h2><p className="rm-summary-value">{summaryAvailable ? card.value.toLocaleString('en-PH') : '—'}</p>
          </article>)}
        </section>
        {error && <p className="rm-summary-note" role="status">{summaryAvailable ? 'Summary update unavailable. Showing the last successfully loaded totals.' : 'Flood report summary is unavailable.'}</p>}
        {activeResource.error && <p className="data-error" role="alert">{activeResource.error.message}</p>}<div className="data-toolbar rm-report-tools"><div className="rm-export-actions"><button type="button" className="rm-csv" onClick={() => downloadCsv(activeTab + '-reports.csv', [['Display ID','Reporter','Location','Status','Date posted','Description'], ...visibleReports.map(row => [reportDisplayLabel(row.displayId),row.name,row.location,row.status,row.time,row.summary])])}><Icon name="download" />Export CSV</button><button type="button" className="rm-pdf" onClick={() => window.print()}><Icon name="download" />Export PDF</button></div><div className="rm-view-toggle" role="group" aria-label="Report view"><button type="button" aria-label="View as list" title="View as list" aria-pressed={view === 'table'} onClick={() => setView('table')}><Icon name="list" /></button><button type="button" aria-label="View as cards" title="View as cards" aria-pressed={view === 'cards'} onClick={() => setView('cards')}><Icon name="cards" /></button></div></div><section className="rm-report-area">
          {canResolve && <div className="rm-bulk-toolbar" aria-label="Bulk report resolution"><span>{selectedIds.size} selected</span><button type="button" disabled={!selectedIds.size || bulkSaving} onClick={resolveSelected}>{bulkSaving ? 'Resolving...' : 'Mark as resolved'}</button><small>Verified reports only</small></div>}
          {bulkResult && <p className={bulkResult.failed ? 'data-error' : 'rm-bulk-result'} role={bulkResult.failed ? 'alert' : 'status'}>{bulkResult.message}</p>}
          <fieldset className="rm-filter-row rm-filter-fieldset" disabled={bulkSaving}><label className="rm-report-search"><img src={search} alt="" /><input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} type="search" placeholder="Search by name, location, or report ID..." /></label><label className="rm-status-select rm-category-select"><span className="sr-only">Report category</span><select aria-label="Report category" value={activeTab} onChange={event => { setActiveTab(event.target.value); setStatus('all'); setReporterType('all'); setSearchTerm(''); setSelectedReport(null) }}>{reportGroups.map(group => <option value={group.id} key={group.id}>{group.label}</option>)}</select></label><label className="rm-status-select"><span className="sr-only">Report status</span><select aria-label="Report status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option><option value="pending">Pending</option><option value="approved">Verified</option><option value="denied">Rejected</option><option value="resolved">Resolved</option><option value="unknown">Unknown</option></select></label><label className="rm-status-select"><span className="sr-only">Reporter Type</span><select aria-label="Reporter Type" value={reporterType} onChange={event => setReporterType(event.target.value)}><option value="all">All Reports</option><option value="BARANGAY_OFFICIAL">Barangay Officials</option><option value="RESIDENT">Residents</option></select></label><button type="button" className="rm-reset-filters" onClick={resetFilters} disabled={bulkSaving}><Icon name="reset" />Reset filters</button></fieldset>
          {visibleReports.length ? view === 'table' ? <ReportTable key={filterKey} reports={visibleReports} onView={setSelectedReport} selection={selection} /> : <ReportCards key={filterKey} reports={visibleReports} onView={setSelectedReport} selection={selection} /> : <div className="rm-empty">{activeResource.loading ? 'Loading records…' : activeResource.error ? 'Records could not be loaded. Please retry.' : 'No records match the current search and status filter.'}</div>}
        </section>
        <section className="rm-print-records"><h2>{activeGroup.label}</h2><p>{visibleReports.length} matching records · Filter: {status} · Search: {searchTerm || 'All'}</p><table><thead><tr><th>Display ID</th><th>Reporter</th><th>Location</th><th>Status</th><th>Date posted</th><th>Description</th></tr></thead><tbody>{visibleReports.map(row => <tr key={row.id}><td>{reportDisplayLabel(row.displayId)}</td><td>{row.name}</td><td>{row.location}</td><td>{row.status}</td><td>{row.time}</td><td>{row.summary}</td></tr>)}</tbody></table></section>
      </main>
      {currentSelectedReport && <Reports_Window key={currentSelectedReport.id} report={currentSelectedReport} onClose={() => setSelectedReport(null)} onResolve={canResolve ? resolveReport : undefined} incidentRecords={rawReports} canManageIncidents={canResolve} onOpenRelated={record => setSelectedReport(transformReport(record))} onIncidentSaved={refreshReports} onApprove={canResolve && !currentSelectedReport.incidentId ? async report => { await saveReport('/' + encodeURIComponent(report.id), { method: 'PATCH', body: { status: 'Verified' } }); await refreshReports(); } : undefined} onDeny={canResolve && !currentSelectedReport.incidentId ? async report => { await saveReport('/' + encodeURIComponent(report.id), { method: 'PATCH', body: { status: 'Rejected' } }); await refreshReports(); } : undefined} />}
    </div>
  )
}

export default Reports_Management
