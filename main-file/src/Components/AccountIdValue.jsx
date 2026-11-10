import React, { useState } from 'react';
import { copyTextToClipboard, shortenFirebaseUid } from '../Functions/accountId.js';

export default function AccountIdValue({ id, displayId, compact = false }) {
  const [feedback, setFeedback] = useState('');
  const value = String(id ?? '');
  const label = displayId || (compact ? shortenFirebaseUid(value) : value) || 'Not recorded';

  const copy = async () => {
    const copied = await copyTextToClipboard(value);
    setFeedback(copied ? 'Copied' : 'Copy unavailable');
    window.setTimeout(() => setFeedback(''), 1800);
  };

  return <span className={'account-id-value' + (compact ? ' is-compact' : '')} role="group" aria-label="Account ID">
    <span className="account-id-value__text" data-no-translate title={value || undefined}>{label}</span>
    {value && <button type="button" className="account-id-value__copy" onClick={copy} title="Copy full Firebase Account ID" aria-label="Copy full Firebase Account ID">
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></svg>
    </button>}
    <span className="account-id-value__feedback" aria-live="polite">{feedback}</span>
  </span>;
}
