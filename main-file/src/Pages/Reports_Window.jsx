import { useEffect, useRef, useState } from 'react'
import '../Components/Reports_Window.css'
import { getVehicleSafety, isEscapeKey, splitReportMetric, toTitleCase } from '../Functions/Reports_Window.js'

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

const attachmentSlots = []

export default function Reports_Window({ report, onClose, onApprove, onDeny, onResolve }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const closeButtonRef = useRef(null)
  const metric = splitReportMetric(report.metric)
  const vehicleSafety = getVehicleSafety(report.metric)
  const attachments = report.attachments || attachmentSlots
  const canReview = !report.readOnly && Boolean(onApprove || onDeny || onResolve)

  useEffect(() => {
    const closeOnEscape = (event) => {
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
  const approve = () => perform(onApprove)
  const deny = () => perform(onDeny)
  const resolve = () => perform(onResolve)
  return (
    <div className="reports-window-backdrop">
      <section className="reports-window" role="dialog" aria-modal="true" aria-labelledby="reports-window-title">
        <header className="reports-window__header">
          <div className="reports-window__heading"><i><WindowIcon name="report" /></i><span><small>REPORT DETAILS</small><h2 id="reports-window-title" data-no-translate>{report.displayId || report.id}</h2></span></div>
          <div className="reports-window__header-actions"><b className={`reports-window__level ${report.level}`}>{toTitleCase(report.level)}</b><button ref={closeButtonRef} type="button" onClick={onClose} disabled={saving} aria-label="Close report details"><WindowIcon name="close" /></button></div>
        </header>

        <main className="reports-window__body">{error && <p role="alert" className="data-error">{error}</p>}
          <section className="reports-window__attachments" aria-label="Attached photos">
            <h3>ATTACHED PHOTOS <span>({attachments.length})</span></h3>
            <div>{attachments.map((attachment, index) => <div className="reports-window__attachment" key={attachment.id || attachment.url || index} aria-label={`Photo attachment ${index + 1}`}>{attachment.url ? <img src={attachment.url} alt={`Report attachment ${index + 1}`} /> : <WindowIcon name="image" />}</div>)}</div>
          </section>

          <section className="reports-window__details" aria-label="Report information">
            <article><i className="blue"><WindowIcon name="report" /></i><span><small>DISPLAY ID</small><b data-no-translate>{report.displayId || report.id}</b></span></article>
            <article><i className="purple"><WindowIcon name="user" /></i><span><small>SUBMITTED BY</small><b data-no-translate>{report.name}</b></span></article>
            <article><i className="rose"><WindowIcon name="pin" /></i><span><small>LOCATION</small><b data-no-translate>{report.location}</b></span></article>
            <article><i className="amber"><WindowIcon name="calendar" /></i><span><small>DATE &amp; TIME</small><b data-no-translate>{report.time}</b></span></article>
            <article><i className="cyan"><WindowIcon name="drop" /></i><span><small>{metric.label}</small><b data-no-translate>{metric.value}</b></span></article>
          </section>

          <section className="reports-window__description"><h3>DESCRIPTION</h3><p data-no-translate>{report.summary}</p></section>

          <section className="reports-window__summary-cards">
            <article><small>STATUS</small><b className={`reports-window__status ${report.status}`}>{toTitleCase(report.status)}</b></article>
            <article><small>VEHICLE SAFETY</small><b className={vehicleSafety.tone}><WindowIcon name="warning" />{vehicleSafety.label}</b><span>{vehicleSafety.detail}</span></article>
          </section>
        </main>

        <footer className="reports-window__footer">{report.readOnly && <p>Read-only history. Manage this record in Alerts Management.</p>}
          {!report.readOnly && <p>Approval and rejection are handled by the assigned Barangay Official. The LGU Admin records final resolution.</p>}
          {canReview && <>
          {onDeny && <button type="button" className="reports-window__deny" disabled={saving || ['denied','resolved'].includes(report.status)} onClick={deny}><WindowIcon name="deny" />Deny Report</button>}
          {report.status === 'approved' && onResolve
            ? <button type="button" className="reports-window__approve" disabled={saving || report.readOnly} onClick={resolve} title="Mark resolved after the reported issue has actually been addressed"><WindowIcon name="check" />Mark Resolved</button>
            : onApprove ? <button type="button" className="reports-window__approve" disabled={saving || ['approved','resolved'].includes(report.status)} onClick={approve}><WindowIcon name="check" />Approve Report</button> : null}
          </>}
        </footer>
      </section>
    </div>
  )
}
