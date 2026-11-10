import React, { useEffect, useState } from 'react';
import '../Components/Add_User.css';
import { isBackdropClick } from '../Functions/Add_User.js';

import { barangayOptions } from '../data/barangays';
export { barangayOptions } from '../data/barangays';

const FieldIcon = ({ type }) => {
  const iconProps = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: '1.8', strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  const icons = {
    user: <><circle cx="12" cy="8" r="3.1" /><path d="M5.4 19.1c.8-3 3.2-4.7 6.6-4.7s5.8 1.7 6.6 4.7" /></>,
    mail: <><rect x="3.4" y="5.2" width="17.2" height="13.6" rx="2" /><path d="m4.4 7 7.6 5.8L19.6 7" /></>,
    pin: <><path d="M19 10.1c0 5.2-7 10-7 10s-7-4.8-7-10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10.1" r="2.4" /></>,
  };

  return <svg className="add-user-icon" {...iconProps}>{icons[type]}</svg>;
};

const roleChoices = {
  SUPER_ADMIN: 'Super Admin',
  LGU_ADMIN: 'LGU Admin',
  BARANGAY_OFFICIAL: 'Barangay Official',
}

const positionsByRole = {
  SUPER_ADMIN: ['System Administrator'],
  LGU_ADMIN: ['Municipal Mayor', 'Municipal Vice Mayor', 'Municipal Administrator', 'MDRRMO Head', 'MDRRMO Personnel', 'Municipal Department Head', 'LGU Staff'],
  BARANGAY_OFFICIAL: ['Punong Barangay (Barangay Captain)', 'Barangay Kagawad', 'Barangay Secretary', 'Barangay Tanod', 'Barangay DRRM Committee Member'],
}

const Add_User = ({ onClose, onSubmit, allowedRoles = ['LGU_ADMIN', 'BARANGAY_OFFICIAL'], initialValues = {}, emailReadOnly = false, title = 'Add New User', submitLabel = 'Add User' }) => {
  const initialRole = allowedRoles.includes(initialValues.role) ? initialValues.role : allowedRoles[0] || '';
  const [selectedRole, setSelectedRole] = useState(initialRole);
  const [selectedPosition, setSelectedPosition] = useState(initialValues.position || '');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', closeOnEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [onClose]);

  useEffect(() => {
    if (!allowedRoles.includes(selectedRole)) setSelectedRole(allowedRoles[0] || '');
  }, [allowedRoles, selectedRole]);

  const closeFromBackdrop = (event) => {
    if (isBackdropClick(event)) onClose();
  };

  return (
    <div className="add-user-overlay" role="presentation" onMouseDown={closeFromBackdrop}>
      <section className="add-user-modal" role="dialog" aria-modal="true" aria-labelledby="add-user-title">
        <header className="add-user-heading">
          <div>
            <h2 id="add-user-title">{title}</h2>
            <p>Fill in the details to create a new account.</p>
          </div>
          <button type="button" className="add-user-close" onClick={onClose} aria-label="Close add user form">×</button>
        </header>

        <form className="add-user-form" onSubmit={async (event) => { event.preventDefault(); if (submitting) return; const values = Object.fromEntries(new FormData(event.currentTarget)); setSubmitting(true); setSubmitError(''); try { await onSubmit?.(values); onClose(); } catch (error) { setSubmitError(error?.message || 'Unable to create user. Please try again.'); } finally { setSubmitting(false); } }}>
          <div className="add-user-group">
            <label htmlFor="add-user-name">FULL NAME</label>
            <div className="add-user-field"><FieldIcon type="user" /><input id="add-user-name" name="name" type="text" placeholder="e.g. Juan Dela Cruz" autoComplete="name" defaultValue={initialValues.name || ''} required /></div>
          </div>

          <div className="add-user-group">
            <label htmlFor="add-user-email">EMAIL ADDRESS</label>
            <div className="add-user-field"><FieldIcon type="mail" /><input id="add-user-email" name="email" type="email" placeholder="e.g. juan@ligtas.gov.ph" autoComplete="email" defaultValue={initialValues.email || ''} readOnly={emailReadOnly} required /></div>
          </div>

          <div className="add-user-group">
            <label htmlFor="add-user-phone">PHONE NUMBER</label>
            <div className="add-user-field"><input id="add-user-phone" name="phone" type="tel" placeholder="Add a phone number" autoComplete="tel" defaultValue={initialValues.phone || ''} /></div>
          </div>

          <div className="add-user-group">
            <label htmlFor="add-user-password">INITIAL PASSWORD</label>
            <div className="add-user-field"><input id="add-user-password" name="password" type="password" placeholder="At least 12 characters" autoComplete="new-password" minLength={12} required /></div>
            <small className="add-user-help">Share securely. Ask the account holder to change it after signing in.</small>
          </div>

          <div className="add-user-row">
            <div className="add-user-group">
              <label htmlFor="add-user-role">ROLE</label>
              <div className="add-user-field add-user-select-wrap">
                <select id="add-user-role" name="role" value={selectedRole} onChange={event => { setSelectedRole(event.target.value); setSelectedPosition(''); }} required>
                  {allowedRoles.map(role => <option key={role} value={role}>{roleChoices[role]}</option>)}
                </select>
              </div>
            </div>

            <div className="add-user-group">
              <label htmlFor="add-user-status">STATUS</label>
              <div className="add-user-field add-user-select-wrap">
                <select id="add-user-status" name="status" defaultValue={initialValues.status || ''} required>
                  <option value="" disabled>Select status</option>
                  <option>Active</option>
                  <option>Inactive</option>
                </select>
              </div>
            </div>
          </div>

          <div className="add-user-group add-user-position-group">
            <label htmlFor="add-user-position">POSITION</label>
            <div className="add-user-field add-user-select-wrap">
                <select id="add-user-position" name="position" value={selectedPosition} onChange={event => setSelectedPosition(event.target.value)}>
                <option value="">Select position</option>
                {selectedPosition && !(positionsByRole[selectedRole] || []).includes(selectedPosition) && <option value={selectedPosition}>{selectedPosition}</option>}
                {(positionsByRole[selectedRole] || []).map(position => <option key={position} value={position}>{position}</option>)}
              </select>
            </div>
          </div>

          <div className="add-user-group add-user-location-group">
            <label htmlFor="add-user-location">BARANGAY</label>
            <div className="add-user-field add-user-select-wrap"><select id="add-user-location" name="location" defaultValue={initialValues.location || ''} required={selectedRole === 'BARANGAY_OFFICIAL'} disabled={submitting || selectedRole !== 'BARANGAY_OFFICIAL'}>
              <option value="" disabled>Select barangay</option>
              {barangayOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select></div>
          </div>

          <p role="alert" hidden={!submitError}>{submitError}</p>
          <button className="add-user-submit" type="submit" disabled={submitting}>{submitting ? 'Registering...' : submitLabel}</button>
        </form>
      </section>
    </div>
  );
};

export default Add_User;
