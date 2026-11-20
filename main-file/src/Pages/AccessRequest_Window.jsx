import React, { useState } from 'react';
import '../Components/AccessRequest_Window.css';
import { timestamp } from '../data/monitoring.js';

const CloseIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" /></svg>;

export default function AccessRequest_Window({ request, canRegister, canReject, busy = false, error = '', onClose, onAcceptAndRegister, onReject }) {
  const [showRejectConfirmation, setShowRejectConfirmation] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const role = request.role || 'Not specified';
  const submitted = request.createdAt ? timestamp(request.createdAt) : 'Not recorded';

  const confirmRejection = event => {
    event.preventDefault();
    const reason = rejectionReason.trim();
    if (!reason) {
      setReasonError('Enter a reason before rejecting this request.');
      return;
    }
    setReasonError('');
    onReject(reason);
  };

  return <div className="access-request-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !busy) onClose(); }}>
    <section className="access-request-window" role="dialog" aria-modal="true" aria-labelledby="access-request-title" onMouseDown={event => event.stopPropagation()}>
      <header className="access-request-window__header">
        <div><span>USER MANAGEMENT</span><h2 id="access-request-title">Access Request</h2></div>
        <button type="button" onClick={onClose} disabled={busy} aria-label="Close access request"><CloseIcon /></button>
      </header>
      <div className="access-request-window__body">
        <div className="access-request-window__identity">
          <div><h3 data-no-translate>{request.fullName || 'Name not provided'}</h3><p data-no-translate>{request.email || 'Email not provided'}</p></div>
          <span className="access-request-window__status">{request.status || 'Pending'}</span>
        </div>
        {error && !showRejectConfirmation && <p className="access-request-window__error" role="alert">{error}</p>}
        <dl className="access-request-window__details">
          <div><dt>Role requested</dt><dd>{role}</dd></div>
          <div><dt>Position</dt><dd>{request.position || 'Not provided'}</dd></div>
          {['barangay official', 'barangay_official'].includes(String(request.role || '').toLowerCase()) && <div><dt>Barangay</dt><dd>{request.barangay || 'Not provided'}</dd></div>}
          <div><dt>Phone number</dt><dd data-no-translate>{request.phone || 'Not provided'}</dd></div>
          <div><dt>Submitted</dt><dd>{submitted}</dd></div>
        </dl>
        <section className="access-request-window__reason"><h3>Reason for access</h3><p>{request.reason || 'No reason provided.'}</p></section>
      </div>
      <footer className="access-request-window__actions">
        <button type="button" className="access-request-window__cancel" onClick={onClose} disabled={busy}>Close</button>
        {canReject && <button type="button" className="access-request-window__reject" onClick={() => { setReasonError(''); setShowRejectConfirmation(true); }} disabled={busy}>Reject</button>}
        {canRegister && <button type="button" className="access-request-window__accept" onClick={onAcceptAndRegister} disabled={busy}>Accept and Register</button>}
      </footer>
    </section>
    {showRejectConfirmation && <div className="access-request-reject-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !busy) setShowRejectConfirmation(false); }}>
      <section className="access-request-reject-confirm" role="alertdialog" aria-modal="true" aria-labelledby="access-request-reject-title" aria-describedby="access-request-reject-description" onMouseDown={event => event.stopPropagation()}>
        <span className="access-request-reject-confirm__icon" aria-hidden="true">!</span>
        <h2 id="access-request-reject-title">Reject access request?</h2>
        <p id="access-request-reject-description">The rejection reason will be emailed to the address provided. If email delivery fails, the rejection is saved and a delivery warning is shown.</p>
        <form onSubmit={confirmRejection}>
          <label htmlFor="access-request-reject-reason">Reason for rejection</label>
          <textarea id="access-request-reject-reason" value={rejectionReason} onChange={event => { setRejectionReason(event.target.value); setReasonError(''); }} maxLength={1500} rows={4} required placeholder="Explain why this request was rejected" />
          <small>{rejectionReason.length}/1500 characters</small>
          {(reasonError || error) && <p className="access-request-reject-confirm__error" role="alert">{reasonError || error}</p>}
          <div className="access-request-reject-confirm__actions">
            <button type="button" onClick={() => setShowRejectConfirmation(false)} disabled={busy}>Cancel</button>
            <button type="submit" disabled={busy}>{busy ? 'Saving rejection…' : 'Confirm rejection'}</button>
          </div>
        </form>
      </section>
    </div>}
  </div>;
}
