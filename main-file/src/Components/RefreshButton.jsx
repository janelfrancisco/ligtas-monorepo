import React from 'react';
import './RefreshButton.css';
export default function RefreshButton({ label = 'Refresh', loading = false, disabled = false, className = '', ...props }) {
  return <button {...props} type="button" className={('app-refresh-button ' + className).trim()} aria-label={label} title={label} aria-busy={loading} disabled={disabled || loading}>
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5" /><path d="M6.1 7a7 7 0 0 1 11.6-1L20 9M4 15l2.3 3A7 7 0 0 0 17.9 17" /></svg>
  </button>;
}
