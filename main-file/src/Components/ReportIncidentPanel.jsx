import { newestReportFirst } from '../data/reportOrder';
import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { timestamp } from '../data/monitoring';
import { reportReviewStatus } from '../data/reportTablePresentation';
import useConfirmation from '../hooks/useConfirmation';
import './ReportIncidentPanel.css';
import { reportDetailsIdentifier } from '../data/reportDisplayId';

export default function ReportIncidentPanel({ report, records, onSaved, disabled = false, onBusyChange, onOpenReport, canManage = true }) {
  const [confirm, dialog] = useConfirmation();
  const [ids, setIds] = useState(report.incidentReportIds?.length ? report.incidentReportIds : [report.id]);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [suggested, setSuggested] = useState([]);
  const [viewOnly, setViewOnly] = useState([]);
  const [suggestionError, setSuggestionError] = useState('');
  const [loadingSuggestions, setLoadingSuggestions] = useState(true);
  const membershipKey = JSON.stringify(report.incidentReportIds || []);
  useEffect(() => {
    let active = true;
    const members = JSON.parse(membershipKey);
    setIds(members.length ? members : [report.id]); setError(''); setQuery('');
    setSuggestionError(''); setSuggested([]); setViewOnly([]); setLoadingSuggestions(true);
    apiRequest('reports/' + encodeURIComponent(report.id) + '/related').then(items => {
      if (!active) return;
      setSuggested(items.map(item => item.id));
      setViewOnly(items.filter(item => item.canGroup === false).map(item => item.id));
    })
      .catch(() => { if (active) setSuggestionError('Suggestions unavailable. Review report records below.'); })
      .finally(() => { if (active) setLoadingSuggestions(false); });
    return () => { active = false; };
  }, [report.id, report.incidentId, membershipKey]);
  const reportType = report.type || report.reportType;
  const flood = reportType === 'flood';
  const review = reportReviewStatus(report);
  const canGroup = canManage && review === 'verified';
  const canUngroup = canManage && review !== 'resolved' && Boolean(report.incidentId);
  const candidates = records.filter(item => (item.type || item.reportType) === reportType
    && (!item.incidentId || item.incidentId === report.incidentId)
    && (!flood || item.id === report.id || ids.includes(item.id) || (suggested.includes(item.id) && !viewOnly.includes(item.id)))
    && reportReviewStatus(item) === 'verified')
    .sort(newestReportFirst);
  const visible = candidates.filter(item => `${item.displayId || ''} ${item.location || ''} ${item.barangayName || item.barangayId || ''}`.toLowerCase().includes(query.trim().toLowerCase()));
  const supporting = records.filter(item => item.id !== report.id && (report.incidentReportIds?.includes(item.id) || suggested.includes(item.id))).sort(newestReportFirst);
  const canSaveGroup = canGroup && ids.length >= 2 && ids.length <= 50 && ids.every(id => candidates.some(item => item.id === id));
  const save = async operation => {
    const ungroup = operation === 'ungroup';
    if (busy || disabled || (ungroup ? !canUngroup : !canSaveGroup)) return;
    if (!await confirm({ title: ungroup ? 'Ungroup incident?' : 'Save incident grouping?', message: 'Individual reports keep their review status and evidence.', confirmLabel: ungroup ? 'Ungroup' : 'Save grouping' })) return;
    setBusy(true); onBusyChange?.(true); setError('');
    try {
      const body = { operation, reportIds: ids, ...(!ungroup ? { requireVerified: true } : {}) };
      await apiRequest('reports/' + encodeURIComponent(report.id) + '/incident', { method: 'POST', body });
      await onSaved();
    }
    catch (reason) { setError(reason.message || 'Incident update failed.'); }
    finally { setBusy(false); onBusyChange?.(false); }
  };
  return <section className="report-incident" aria-label="Incident grouping">{dialog}
    <header><h3>Related Reports</h3>{report.incidentId && <span title={report.incidentId}>Confirmed group · {report.incidentReportCount} reports</span>}</header>
    <div className="report-incident__list" aria-label="Supporting reports">{supporting.map(item => <article key={item.id}><span><strong title={item.id}>{reportDetailsIdentifier(item)}</strong><small>{item.location || item.barangayName || 'Location not recorded'} · {timestamp(item.createdAt)}</small><small>{report.incidentReportIds?.includes(item.id) ? 'Confirmed group member' : 'Potentially related'}</small></span>{onOpenReport && <button type="button" disabled={disabled || busy} onClick={()=>onOpenReport(item)}>View report</button>}</article>)}{!supporting.length && <p role="status">{loadingSuggestions ? 'Loading related reports...' : suggestionError || (report.incidentId ? 'No other supporting reports are available in your permitted records.' : 'No related reports found.')}</p>}</div>
    {(canGroup || canUngroup) && <details className="report-incident__management"><summary>Manage grouping</summary>
      {canGroup && <>
      <p>{flood ? 'Flood suggestions use saved coverage or matching point locations.' : 'Suggestions use the same type, within 250 m and 6 hours.'} Administrators may group verified reports across barangays.</p>
      {suggestionError && <p role="status">{suggestionError}</p>}
      <input aria-label="Search reports for incident grouping" placeholder="Search related reports" value={query} onChange={event => setQuery(event.target.value)} />
      <div className="report-incident__list">{visible.map(item => <article key={item.id}>
        <label><input type="checkbox" disabled={busy || disabled || item.id === report.id} checked={ids.includes(item.id)} onChange={event => setIds(previous => event.target.checked ? [...previous, item.id] : previous.filter(id => id !== item.id))} />
          <span><strong>{item.location || item.barangayName || 'Location not recorded'}</strong><small>{item.barangayName || item.barangayId || 'Barangay not recorded'} · {item.priority || 'Priority not recorded'} · {timestamp(item.createdAt)}</small><small>{item.displayId || '#' + item.id.slice(0, 6).toUpperCase()}{suggested.includes(item.id) ? ' · Potentially related' : ''}</small></span>
        </label>
        {item.photoUrl && /^https?:\/\//.test(item.photoUrl) && <a href={item.photoUrl} target="_blank" rel="noreferrer" title="View supporting evidence"><img src={item.photoUrl} alt="Supporting evidence" /></a>}
      </article>)}{!visible.length && <p>No matching reports.</p>}</div>
      </>}
      <div className="report-incident__actions">{canGroup && <button type="button" disabled={busy || disabled || !canSaveGroup} onClick={() => save('group')}>{busy ? 'Saving...' : 'Group Reports'}</button>}{canUngroup && <button type="button" disabled={busy || disabled} onClick={() => save('ungroup')}>Ungroup Incident</button>}</div>
    </details>}
    {error && <p role="alert" className="report-incident__error">{error}</p>}
  </section>;
}
