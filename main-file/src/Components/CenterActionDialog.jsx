import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './CenterActionDialog.css';
export default function CenterActionDialog({ type = 'success', title, message, confirmLabel, onClose, onConfirm, requireReason = false }) {
  const [reason, setReason] = useState('');
  const root = useRef(null), initial = useRef(null);
  useEffect(() => {
    const previous = document.activeElement, overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; initial.current?.focus();
    const keydown = event => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onClose(); }
      if (event.key === 'Tab') { const items = root.current?.querySelectorAll('button:not(:disabled),textarea'); if (!items?.length) return; const first=items[0],last=items[items.length-1]; if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();} }
    };
    document.addEventListener('keydown',keydown);
    return () => { document.body.style.overflow=overflow;document.removeEventListener('keydown',keydown);if(previous?.isConnected)previous.focus(); };
  }, [onClose]);
  return createPortal(<div className="ec-dialog-backdrop"><section ref={root} className={'ec-action-dialog '+type} role="alertdialog" aria-modal="true" aria-labelledby="ec-action-title" aria-describedby="ec-action-message">
    <span className="ec-dialog-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{type==='success'?<path d="m5 12 4 4L19 6"/>:type==='error'?<path d="m7 7 10 10M17 7 7 17"/>:<><circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 3h.01"/></>}</svg></span>
    <h2 id="ec-action-title">{title}</h2><p id="ec-action-message">{message}</p>
    {requireReason && <label className="ec-deactivation-reason">Deactivation reason<textarea required maxLength={1500} value={reason} onChange={event => setReason(event.target.value)} /></label>}
    <footer>{onConfirm?<><button ref={initial} type="button" onClick={onClose}>Cancel</button><button className="primary" type="button" disabled={requireReason && !reason.trim()} onClick={() => onConfirm(requireReason ? reason.trim() : true)}>{confirmLabel||'Confirm'}</button></>:<button ref={initial} className="primary" type="button" onClick={onClose}>Done</button>}</footer>
  </section></div>,document.body);
}
