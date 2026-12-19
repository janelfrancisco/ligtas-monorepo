import RefreshButton from './RefreshButton';
import React from 'react';
import { centerOverview, reviewStatus } from '../data/dashboardOverview';
import { asDate } from '../data/monitoring';
import { mapIssueColor } from '../data/mapIssueColor';
import { shortRecordId, activityLabel, relatedRecordLabel } from '../data/dashboardPresentation';
const tone = value => ({ Passable: 'success', 'Limited Access': 'warning', 'Not Passable': 'danger', pending: 'warning', verified: 'success', rejected: 'danger' })[value] || 'neutral';
export function SourceState({ resource, ready, label }) {
  if (resource.error) return <p className="db-source-state" role="alert">{label} unavailable: {resource.error.message}{ready ? ' Showing the last successfully synchronized records.' : ''}</p>;
  return resource.loading ? <p className="db-source-state" role="status">Updating {label.toLowerCase()}…</p> : null;
}
function Summary({ entries, available = true }) {
  return <dl className="db-summary">{entries.map(([label, value, status]) => <div key={label} className={tone(status)}><dt>{label}</dt><dd>{available ? value : '—'}</dd></div>)}</dl>;
}
export function MapLegend() {
  const groups = [
    { title: 'Flood Reports', items: [
      { label: 'Flood Report', symbol: 'F' },
      { label: 'Verified Flooding', record: { activeIssue: true, status: 'FLOODED' } },
    ] },
    { title: 'Road Reports', items: [
      { label: 'Road Report', symbol: 'R' },
      { label: 'Passable Road', record: { activeIssue: true, status: 'PASSABLE' } },
      { label: 'Limited Access Road', record: { activeIssue: true, status: 'LIMITED' } },
      { label: 'Not Passable Road', record: { activeIssue: true, status: 'NOT PASSABLE' } },
    ] },
    { title: 'Evacuation Centers', items: [
      { label: 'Evacuation Center', symbol: 'C' },
      { label: 'Available', record: { kind: 'center', status: 'AVAILABLE' } },
      { label: 'Nearly Full', record: { kind: 'center', status: 'NEARLY FULL' } },
      { label: 'Full', record: { kind: 'center', status: 'FULL' } },
      { label: 'Other / Inactive / Closed / Unknown Capacity', record: { kind: 'center', status: 'CAPACITY UNKNOWN' } },
    ] },
    { title: 'Nearby Locations', items: [
      { label: 'Number - Grouped Nearby Locations', symbol: '3', cluster: true },
    ], note: 'The number shows how many nearby map locations are grouped together.' },
  ];
  return <div className="db-map-legend" role="group" aria-label="Map legend">
    {groups.map(group => <section className="db-legend-category" key={group.title} aria-label={group.title}>
      <h3>{group.title}</h3>
      <ul>{group.items.map(item => <li key={item.label}>
        {item.symbol
          ? <span className={'db-legend-symbol' + (item.cluster ? ' db-legend-cluster' : '')} aria-hidden="true">{item.symbol}</span>
          : <i style={{ background: mapIssueColor(item.record) }} aria-hidden="true" />}
        <span>{item.label}</span>
      </li>)}</ul>
      {group.note && <p>{group.note}</p>}
    </section>)}
  </div>;
}
export function RoadOverview({ overview, resource, formatDate, onView, onReports }) {
  const ready = Boolean(resource.data?.syncedAt);
  return <article className="panel road-guide db-road-panel">
    <div className="panel-head"><h2>Recorded Road Conditions</h2><div className="db-road-actions"><RefreshButton label="Refresh road reports" loading={resource.loading} onClick={resource.refresh} /><button type="button" className="db-road-view-all" onClick={onReports}>View All</button></div></div>
    <SourceState resource={resource} ready={ready} label="Road records" />
    <Summary available={ready} entries={Object.entries(overview.counts).map(([label, value]) => [label, value, label])} />
    <p className="db-footnote">Verified, unresolved reports. Each report is counted separately.{overview.unclassified > 0 && ' ' + overview.unclassified + ' reports without a recognized condition are excluded.'}</p>
    <h3 className="db-subheading">Recent updates</h3>
    <div className="db-record-list">{overview.recent.map(item => {
      const date = asDate(item.updatedAt);
      const shortDate = date?.toLocaleString('en-PH', {timeZone:'Asia/Manila',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',hour12:true});
      return <article key={item.id}>
        <button type="button" className="db-road-report" aria-label={'View road report: ' + item.title} onClick={event => onView(item, event)}>
          <span className="db-record-heading"><strong data-no-translate>{item.title}</strong><span className={'db-badge ' + tone(item.condition)}>{item.condition}</span></span>
          <time dateTime={date?.toISOString()} title={date ? formatDate(item.updatedAt) + ' (Manila)' : undefined}>{shortDate || 'Date unavailable'}</time>
        </button>
      </article>;
    })}</div>
    {!overview.recent.length && <p className="db-empty">{ready ? 'No validated road reports with a recorded condition.' : resource.loading ? 'Loading road records...' : 'Road records are unavailable.'}</p>}
    <p className="db-road-disclaimer">Missing reports do not establish that a road is safe or passable.</p>
  </article>;
}
export function CenterSummary({ centers, ready }) {
  const summary = centerOverview(centers);
  return <><Summary available={ready} entries={[["Total centers", summary.total], ["Open", summary.open, 'Passable'], ["Closed", summary.closed, 'Not Passable']]} />{ready && summary.other > 0 && <p className="db-footnote">{summary.other} centers have another or unrecorded status; excluded from Open / Closed counts.</p>}</>;
}
function RecordReference({ id, kind = 'record' }) {
  if (typeof id !== 'string' || !id) return <span className="db-id-missing">ID not recorded</span>;
  return <details className="db-record-reference">
    <summary title={'Full ' + kind + ' ID: ' + id} aria-label={'Show full ' + kind + ' ID'}><span>{shortRecordId(id)}</span><svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg></summary>
    <div className="db-full-reference"><span>Full {kind} ID</span><code>{id}</code></div>
  </details>;
}
export function FloodReportOverview({ overview, resource, formatDate, onReports }) {
  const ready = Boolean(resource.data?.syncedAt);
  return <article className="panel db-report-panel">
    <div className="panel-head"><div><h2>Flood Report Overview</h2><p>Submissions and saved review decisions</p></div></div>
    <SourceState resource={resource} ready={ready} label="Flood reports" />
    <Summary available={ready} entries={Object.entries(overview.counts).map(([label, value]) => [label.charAt(0).toUpperCase() + label.slice(1) + ' reports', value, label])} />
    {overview.other > 0 && <p className="db-footnote">{overview.other} resolved or other-status flood reports are outside the three counts above.</p>}
    <h3 className="db-subheading">Recent flood submissions</h3>
    <div className="db-record-list">{overview.recent.map(item => {
      const status = reviewStatus(item);
      const label = status.charAt(0).toUpperCase() + status.slice(1);
      return <article key={item.id} data-no-translate>
        <div className="db-record-heading"><RecordReference id={item.id} kind="report" /><span className={'db-badge ' + tone(status)}>{label}</span></div>
        <h3 className="db-report-location">{item.barangayName || item.barangay || item.location || item.address || 'Location not recorded'}</h3>
        <p className="db-water-level"><span>Reported water level</span><b>{item.waterLevel || 'Not recorded'}</b></p>
        <time>Submitted {formatDate(item.submittedAt || item.createdAt)} (Manila)</time>
      </article>;
    })}</div>
    {!overview.recent.length && <p className="db-empty">{ready ? 'No flood report submissions recorded.' : resource.loading ? 'Loading flood reports...' : 'Flood reports are unavailable.'}</p>}
    <button type="button" className="dashboard-map-action" onClick={onReports}>View All Reports ›</button>
  </article>;
}
export function ActivityOverview({ activities, resource, formatDate, onLogs, reports = [] }) {
  const ready = Array.isArray(resource.data);
  return <article className="panel db-activity-panel">
    <div className="panel-head"><div><h2>Recent System Activities</h2><p>Recorded audit events</p></div><RefreshButton label="Refresh activities" loading={resource.loading} onClick={resource.refresh} /></div>
    <SourceState resource={resource} ready={ready && activities.length > 0} label="Activity logs" />
    <ol className="db-activity-list">{activities.map(item => {
      const kind = relatedRecordLabel(item.targetType);
      return <li key={item.id} data-no-translate>
        <strong>{activityLabel(item, reports)}</strong>
        {(item.targetType || item.targetId) && <div className="db-related-record"><span>Related {kind}:</span><RecordReference id={item.targetId} kind={kind} /></div>}
        <p className="db-activity-personnel"><span>Personnel</span><b>{typeof item.actorName === 'string' && item.actorName.trim() ? item.actorName.trim() : 'Not recorded.'}</b></p>
        <time>{formatDate(item.timestamp)} (Manila)</time>
      </li>;
    })}</ol>
    {!activities.length && <p className="db-empty">{resource.loading ? 'Loading activity records...' : resource.error ? 'Activity records are unavailable for this session.' : 'No system activities recorded.'}</p>}
    <button type="button" className="dashboard-map-action" onClick={onLogs}>View Activity Logs ›</button>
  </article>;
}
