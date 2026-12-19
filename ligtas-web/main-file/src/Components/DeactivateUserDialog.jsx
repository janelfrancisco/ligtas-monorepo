import React, { useEffect, useRef, useState } from 'react';
import './UserDetail_Window.css';
export default function DeactivateUserDialog({ person, onClose, onConfirm }) {
  const reactivating = person.status === 'Inactive';
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const cancel = useRef(null);
  useEffect(() => { cancel.current?.focus(); const previous = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = previous; }; }, []);
  const confirm = async () => { if (busy) return; setBusy(true); setError(''); try { await onConfirm(person); } catch (error) { setError(error.message || (reactivating ? 'Unable to reactivate account.' : 'Unable to deactivate account.')); setBusy(false); } };
  return <div className="udw-backdrop"><section className="udw-window udw-view" role="alertdialog" aria-modal="true" aria-labelledby="deactivate-user-title" onKeyDown={event => { if (event.key === 'Escape' && !busy) onClose(); }}>
    <h2 id="deactivate-user-title">{reactivating ? 'Reactivate account?' : 'Deactivate account?'}</h2><p><b data-no-translate>{person.name}</b>{reactivating ? ' will be able to sign in again with the existing role and barangay assignment. Existing reports and records will be retained.' : ' will no longer be able to sign in. Existing reports and records will be retained.'}</p>
    {error && <p role="alert" className="data-error">{error}</p>}
    <div className="udw-actions"><button type="button" ref={cancel} onClick={onClose} disabled={busy}>Cancel</button><button type="button" className={reactivating ? 'primary' : 'danger'} onClick={confirm} disabled={busy}>{busy ? (reactivating ? 'Reactivating...' : 'Deactivating...') : (reactivating ? 'Reactivate account' : 'Deactivate account')}</button></div>
  </section></div>;
}
