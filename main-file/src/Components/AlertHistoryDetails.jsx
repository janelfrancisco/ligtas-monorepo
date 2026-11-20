import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { timestamp } from '../data/monitoring';
import './AlertHistoryDetails.css';
export default function AlertHistoryDetails({ alert, onClose }) {
  const dialog = useRef(null);
  const close = useRef(null);
  useEffect(() => {
    const previousFocus = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    close.current?.focus();
    const keydown = event => {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab') return;
      const buttons = dialog.current?.querySelectorAll('button:not(:disabled),a[href],[tabindex="0"]');
      if (!buttons?.length) return;
      const first = buttons[0], last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', keydown);
    return () => { document.body.style.overflow = overflow; document.removeEventListener('keydown', keydown); if (previousFocus?.isConnected) previousFocus.focus(); };
  }, [onClose]);
  const areas = Array.isArray(alert?.affectedAreas) ? alert.affectedAreas.join(', ') : '';
  const date = alert?.publishedAt || alert?.createdAt;
  return createPortal(<div className="ah-details-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="ah-details" ref={dialog} role="dialog" aria-modal="true" aria-labelledby="alert-history-detail-title">
      <header><h2 id="alert-history-detail-title">Alert Details</h2><button ref={close} type="button" aria-label="Close alert details" onClick={onClose}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button></header>
      {!alert ? <p role="status">This alert is no longer available.</p> : <div className="ah-details-body" data-no-translate>
        <h3>{alert.title}</h3><span className={'ah-priority ' + alert.severity.toLowerCase()}>{alert.severity}</span>
        <dl><div><dt>Alert type</dt><dd>{alert.type || 'Not recorded'}</dd></div><div><dt>Status</dt><dd>{alert.status || 'Not recorded'}</dd></div><div><dt>{alert.publishedAt ? 'Published' : 'Created'}</dt><dd>{date ? timestamp(date) : 'Not recorded'}</dd></div><div><dt>Reference</dt><dd title={alert.id}>{alert.displayId || 'Not assigned'}</dd></div></dl>
        <h4>Validity</h4><p>{alert.validityMode==='manual'?'Until manually expired':alert.expiresAt?timestamp(alert.expiresAt)+' (Manila)':'Until manually expired'}</p>
        {alert.expiredAt && <><h4>Manual expiration</h4><p>{alert.expiredByName || 'Personnel not recorded'} ? {timestamp(alert.expiredAt)}</p><p>{alert.expirationReason || 'Reason not recorded'}</p></>}
        {alert.deactivatedAt&&<><h4>Deactivation</h4><p>{alert.deactivatedByName || 'Personnel not recorded'} ? {timestamp(alert.deactivatedAt)}</p><p>{alert.deactivationReason || 'Reason not recorded'}</p></>}
        <h4>Message</h4><p className="ah-message">{alert.message || 'No message recorded.'}</p>
        <h4>Coverage</h4><p>{areas || (alert.coverageArea === 'municipality' || alert.locationScope?.type === 'municipality' ? 'All barangays in Balagtas' : 'Coverage not recorded.')}</p>
        {(alert.source || alert.createdByName) && <><h4>Issued by</h4><p>{alert.createdByName || alert.source}</p></>}
        {Array.isArray(alert.recommendations) && alert.recommendations.length > 0 && <><h4>Recommendations</h4><ul>{alert.recommendations.map((item,index)=><li key={index}>{item}</li>)}</ul></>}
        {alert.meta && <p className="ah-meta">{alert.meta}</p>}
      </div>}
      <footer><button type="button" onClick={onClose}>Close</button></footer>
    </section>
  </div>, document.body);
}
