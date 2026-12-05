import { coordinate, monitoringRecords, timestamp } from '../data/monitoring';
import { reportLocationLabel } from '../data/reportTablePresentation';
import { lazy, Suspense, useMemo } from 'react';
import ReportIncidentPanel from '../Components/ReportIncidentPanel';
import useConfirmation from '../hooks/useConfirmation';
import { reportStatusLabel } from '../data/reportTablePresentation';
import { reportDetailsIdentifier } from '../data/reportDisplayId';
import ReporterRoleBadge from '../Components/ReporterRoleBadge';
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import '../Components/Reports_Window.css'
import { isEscapeKey, splitReportMetric, toTitleCase } from '../Functions/Reports_Window.js'

const ReportMap = lazy(() => import('../Components/LiveMap'));

const WindowIcon = ({ name }) => {
  const paths = {
    report: <><path d="M7 3.8h6.4L17 7.4v12.8H7Z" /><path d="M13.4 3.8v3.6H17M9.7 11h4.7m-4.7 3h4.7" /></>,
    close: <path d="m7.2 7.2 9.6 9.6m0-9.6-9.6 9.6" />,
    image: <><rect x="4" y="4" width="16" height="16" rx="2.2" /><circle cx="9" cy="9" r="1.2" /><path d="m5.8 17 4.1-4.2 2.7 2.7 2.2-2.2 3.4 3.7" /></>,
    user: <><circle cx="12" cy="8" r="3" /><path d="M5.9 19c.3-3.4 2.5-5.4 6.1-5.4s5.8 2 6.1 5.4" /></>,
    pin: <><path d="M12 20s4.8-4.5 4.8-8.8a4.8 4.8 0 1 0-9.6 0C7.2 15.5 12 20 12 20Z" /><circle cx="12" cy="11.2" r="1.5" /></>,
    calendar: <><rect x="5" y="6.2" width="14" height="12.2" rx="1.5" /><path d="M8.3 4.5v3.2M15.7 4.5v3.2M5 10h14" /></>,
    drop: <path d="M12 3.5S7.2 9 7.2 13a4.8 4.8 0 0 0 9.6 0c0-4-4.8-9.5-4.8-9.5Z" />,
    warning: <><path d="m12 4.2 7.7 13.4H4.3L12 4.2Z" /><path d="M12 9v4M12 15.6v.1" /></>,
    check: <><circle cx="12" cy="12" r="8" /><path d="m8.5 12 2.3 2.3 4.8-5" /></>,
    deny: <><circle cx="12" cy="12" r="8" /><path d="m9.3 9.3 5.4 5.4m0-5.4-5.4 5.4" /></>,
  }
  return <svg viewBox="0 0 24 24" aria-hidden="true">{paths[name]}</svg>
}

function ReportPhotoViewer({ attachment, index, onClose }) {
  const [zoom, setZoom] = useState(1)
  const [failed, setFailed] = useState(false)
  const root = useRef(null)
  const close = useRef(null)
  useEffect(() => {
    const previous = document.activeElement
    close.current?.focus()
    const handleKey = event => {
      if (event.target?.closest?.('.ec-action-dialog')) return
      if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); onClose() }
      if (event.key === 'Tab') {
        const buttons = [...root.current.querySelectorAll('button:not(:disabled)')]
        const first = buttons[0], last = buttons[buttons.length - 1]
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
      }
    }
    window.addEventListener('keydown', handleKey, true)
    return () => { window.removeEventListener('keydown', handleKey, true); previous?.focus() }
  }, [onClose])
  return createPortal(<div className="report-photo-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
    <section className="report-photo-viewer" ref={root} role="dialog" aria-modal="true" aria-label={'Report photo ' + (index + 1)}>
      <header><h2>Attached photo {index + 1}</h2><button ref={close} type="button" aria-label="Close photo viewer" onClick={onClose}><WindowIcon name="close" /></button></header>
      <div className="report-photo-toolbar" role="group" aria-label="Photo zoom controls">
        <button type="button" aria-label="Zoom out" disabled={failed || zoom <= 1} onClick={() => setZoom(value => Math.max(1, value - .5))}>−</button>
        <output aria-live="polite" aria-label="Photo zoom">{Math.round(zoom * 100)}%</output>
        <button type="button" aria-label="Zoom in" disabled={failed || zoom >= 4} onClick={() => setZoom(value => Math.min(4, value + .5))}>+</button>
        <button type="button" disabled={failed} onClick={() => setZoom(1)}>Fit image</button>
        <span>Zoom in, then scroll to explore.</span>
      </div>
      <div className="report-photo-stage" tabIndex="0" aria-label="Zoomed photo; scroll to explore">{failed ? <p role="status">This photo could not be loaded.</p> : <div className="report-photo-canvas" style={{width:zoom * 100 + '%', height:zoom * 100 + '%'}}><img src={attachment.url} alt={'Report attachment ' + (index + 1)} onError={() => setFailed(true)} /></div>}</div>
    </section>
  </div>, document.body)
}

const attachmentSlots = []

export default function Reports_Window({ report, onClose, onDeny, onResolve, incidentRecords, onIncidentSaved, onOpenRelated, canManageIncidents = true }) {
  const [mapVisible, setMapVisible] = useState(false)
  const position = report.position || coordinate(report)
  const sourceReport = incidentRecords?.find(record => record.id === report.id)
  const floodMapRecord = useMemo(() => sourceReport && /flood/i.test(sourceReport.type || sourceReport.reportType || '')
    && report.status === 'approved' ? monitoringRecords({ reports: [sourceReport] })[0] : null, [sourceReport, report.status])
  const mapPosition = floodMapRecord?.position || position
  const identifier = reportDetailsIdentifier(report)
  const [confirm, confirmationDialog] = useConfirmation()
  const [photoIndex, setPhotoIndex] = useState(null)
  const [failedPhotos, setFailedPhotos] = useState({})
  const photoButtonRefs = useRef([])
  const returnPhotoFocus = useRef(null)
  const closePhoto = useRef(null)
  closePhoto.current = () => { returnPhotoFocus.current = photoIndex; setPhotoIndex(null) }
  const dismissPhoto = useRef(() => closePhoto.current?.()).current
  useEffect(() => {
    if (photoIndex === null && returnPhotoFocus.current !== null) {
      photoButtonRefs.current[returnPhotoFocus.current]?.focus()
      returnPhotoFocus.current = null
    }
  }, [photoIndex])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const closeButtonRef = useRef(null)
  const metric = splitReportMetric(report.metric)
  const attachments = report.attachments || attachmentSlots
  const canReview = !report.readOnly && Boolean(onDeny || onResolve)

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.target?.closest?.('.ec-action-dialog')) return
      if (isEscapeKey(event) && !saving) onClose()
    }
    const previousBodyOverflow = document.body.style.overflow
    const previousDocumentOverflow = document.documentElement.style.overflow

    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    closeButtonRef.current?.focus()
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousBodyOverflow
      document.documentElement.style.overflow = previousDocumentOverflow
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [onClose, saving])

  const perform = async callback => { setSaving(true); setError(null); try { await callback?.(report); onClose() } catch (error) { setError(error.message) } finally { setSaving(false) } }
  const confirmAction = async (label, callback) => {
    if (saving || !await confirm({ title: label + ' report?', message: 'Confirm this report status change.', confirmLabel: label + ' report' })) return
    await perform(callback)
  }
  const deny = () => confirmAction('Reject', onDeny)
  const resolve = async () => {
    if (!report.incidentId) return confirmAction('Resolve', onResolve)
    if (saving || !await confirm({ title: 'Resolve incident?', message: 'Mark all ' + report.incidentReportCount + ' supporting reports as resolved?', confirmLabel: 'Resolve incident' })) return
    await perform(onResolve)
  }
  return (
    <div className="reports-window-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !saving && photoIndex === null) onClose() }}>
      <section className="reports-window" inert={photoIndex !== null || confirmationDialog ? true : undefined} role="dialog" aria-modal={photoIndex === null ? "true" : undefined} aria-labelledby="reports-window-title">
        {confirmationDialog}<header className="reports-window__header">
          <div className="reports-window__heading"><i><WindowIcon name="report" /></i><span><small>REPORT DETAILS</small><h2 id="reports-window-title" title={report.id} data-no-translate>{identifier}</h2></span></div>
          <div className="reports-window__header-actions"><b className={`reports-window__status ${report.status}`}>{reportStatusLabel(report.status)}</b><b className={`reports-window__level ${report.level}`}>{toTitleCase(report.level)}</b><button ref={closeButtonRef} type="button" onClick={onClose} disabled={saving} aria-label="Close report details"><WindowIcon name="close" /></button></div>
        </header>

        <main className="reports-window__body">{error && <p role="alert" className="data-error">{error}</p>}
          {report.status === 'resolved' && <p className="reports-window__resolution">Resolved: {report.resolvedAt ? timestamp(report.resolvedAt) : 'Date not recorded'}</p>}
          <section className="reports-window__attachments" aria-label="Attached photos">
            <h3>ATTACHED PHOTOS <span>({attachments.length})</span></h3>
            <div>{attachments.map((attachment, index) => attachment.url && !failedPhotos[index] ? <button ref={node => { photoButtonRefs.current[index] = node }} type="button" className="reports-window__attachment" key={attachment.id || attachment.url || index} aria-label={'Enlarge report photo ' + (index + 1)} onClick={() => setPhotoIndex(index)}><img src={attachment.url} alt={'Report attachment ' + (index + 1)} onError={() => setFailedPhotos(current => ({...current, [index]:true}))} /><span>View photo</span></button> : <div className="reports-window__attachment reports-window__photo-missing" key={attachment.id || index}><WindowIcon name="image" /><span>{attachment.url ? 'Photo unavailable' : 'No photo available'}</span></div>)}</div>
            {!attachments.length && <p className="reports-window__no-photos">No photos attached to this report.</p>}
          </section>

          <section className="reports-window__details" aria-label="Report information">
            <div className="reports-window__metadata-grid">
              <article><i className="purple"><WindowIcon name="user" /></i><span><small>SUBMITTED BY</small><span className="reporter-name-with-role"><b data-no-translate>{report.name}</b><ReporterRoleBadge role={report.reporterRole} /></span></span></article>
              <article><i className="amber"><WindowIcon name="calendar" /></i><span><small>DATE &amp; TIME</small><b data-no-translate>{report.time}</b></span></article>
            </div>
            <article><i className="rose"><WindowIcon name="pin" /></i><span><small>LOCATION</small><b data-no-translate>{reportLocationLabel(report.location)}</b><small className="reports-window__coordinates">{position ? position[0].toFixed(6)+', '+position[1].toFixed(6) : 'Coordinates not recorded'}</small>{mapPosition && <button type="button" className="reports-window__map-link" aria-expanded={mapVisible} onClick={()=>setMapVisible(value=>!value)}>{mapVisible?'Hide Map':'View on Map'}</button>}</span></article>
            {report.status === 'pending' && report.incidentBarangayName !== undefined && <article>
              <i className="rose"><WindowIcon name="pin" /></i><span><small>INCIDENT BARANGAY</small>
                <b>{report.incidentBarangayName || 'Needs location review / Unassigned'}</b></span>
            </article>}
            {mapVisible && mapPosition && <section className="reports-window__map" aria-label="Report map">
              <Suspense fallback={<p role="status">Loading map...</p>}>
                <ReportMap records={[floodMapRecord || { id: report.id, kind: report.reportType === 'road' ? 'road' : 'flood',
                  title: reportLocationLabel(report.location), status: reportStatusLabel(report.status), review: reportStatusLabel(report.status),
                  description: report.summary || '', position: mapPosition }]} fitRecords municipalityOnly />
              </Suspense>
            </section>}
            <article><i className="cyan"><WindowIcon name="drop" /></i><span><small>{metric.label}</small><b data-no-translate>{metric.value}</b></span></article>
          </section>

          <section className="reports-window__description"><h3>DESCRIPTION</h3><p data-no-translate>{report.summary}</p></section>

          {incidentRecords && !['denied'].includes(report.status) && <ReportIncidentPanel report={report} records={incidentRecords} onSaved={onIncidentSaved} disabled={saving} onBusyChange={setSaving} canManage={canManageIncidents} onOpenReport={onOpenRelated} />}
        </main>

        <footer className="reports-window__footer">{report.readOnly && <p>Read-only. Manage alerts in Alerts Management.</p>}
          {canReview && <>
          {onDeny && <button type="button" className="reports-window__deny" disabled={saving || ['denied','resolved'].includes(report.status)} onClick={deny}><WindowIcon name="deny" />Deny Report</button>}
          {report.status === 'approved' && onResolve && <button type="button" className="reports-window__approve" disabled={saving || report.readOnly} onClick={resolve} title="Mark resolved after the reported issue has actually been addressed"><WindowIcon name="check" />{report.incidentId ? 'Resolve Incident' : 'Mark Resolved'}</button>}
          </>}
        </footer>
      </section>
      {photoIndex !== null && <ReportPhotoViewer attachment={attachments[photoIndex]} index={photoIndex} onClose={dismissPhoto} />}
    </div>
  )
}
