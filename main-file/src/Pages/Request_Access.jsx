import React, { useEffect } from 'react';
import '../Components/Request_Access.css';
import { isBackdropClick } from '../Functions/Request_Access.js';

const positionsByRole = {
  'Barangay Official': [
    'Punong Barangay (Barangay Captain)',
    'Barangay Kagawad',
    'Barangay Secretary',
    'Barangay Tanod',
    'Barangay DRRM Committee Member',
  ],
  'LGU Staff': [
    'Municipal Mayor',
    'Municipal Vice Mayor',
    'Municipal Administrator',
    'MDRRMO Head',
    'MDRRMO Personnel',
    'Municipal Department Head',
    'LGU Staff',
  ],
};

const FieldIcon = ({ type }) => {
  const iconProps = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.7',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };

  const icons = {
    user: <><circle cx="12" cy="8" r="3.1" /><path d="M5.4 19.1c.8-3 3.2-4.7 6.6-4.7s5.8 1.7 6.6 4.7" /></>,
    mail: <><rect x="3.4" y="5.2" width="17.2" height="13.6" rx="2" /><path d="m4.4 7 7.6 5.8L19.6 7" /></>,
    phone: <path d="M8.2 3.8 5.9 5.2c-.8.5-1.1 1.4-.8 2.3 1.6 5 5.4 8.8 10.4 10.4.9.3 1.8 0 2.3-.8l1.4-2.3-3.4-2.1-1.6 1.5c-2.3-1.1-3.3-2.1-4.4-4.4l1.5-1.6-2.1-3.4Z" />,
    briefcase: <><rect x="3.4" y="7.2" width="17.2" height="12.2" rx="2" /><path d="M8.4 7.2V5.8c0-1 .8-1.8 1.8-1.8h3.6c1 0 1.8.8 1.8 1.8v1.4M3.5 12h17M10 12v1.8h4V12" /></>,
    pin: <><path d="M19 10.1c0 5.2-7 10-7 10s-7-4.8-7-10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10.1" r="2.4" /></>,
    document: <><path d="M7 3.5h7.2L19 8.3v12.2H7z" /><path d="M14.2 3.5v4.8H19M10 12h5M10 15.2h5" /></>,
  };

  return <svg className="request-access-field-icon" {...iconProps}>{icons[type]}</svg>;
};

const Request_Access = ({ onClose, onSubmit }) => {
  const [selectedRole, setSelectedRole] = React.useState('');
  const [selectedPosition, setSelectedPosition] = React.useState('');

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

  const closeFromBackdrop = (event) => {
    if (isBackdropClick(event)) onClose();
  };

  return (
    <div className="request-access-overlay" role="presentation" onMouseDown={closeFromBackdrop}>
      <section className="request-access-modal" role="dialog" aria-modal="true" aria-labelledby="request-access-title">
        <button type="button" className="request-access-close" onClick={onClose} aria-label="Close request access form">×</button>

        <header className="request-access-heading">
          <h2 id="request-access-title">Request Control Access</h2>
        </header>

        <form className="request-access-form" onSubmit={async (event) => { event.preventDefault(); await onSubmit?.(Object.fromEntries(new FormData(event.currentTarget))); onClose(); }}>
          <label htmlFor="request-full-name">FULL NAME</label>
          <div className="request-access-input-wrap">
            <FieldIcon type="user" />
            <input id="request-full-name" name="fullName" type="text" placeholder="e.g. Juan Dela Cruz" autoComplete="name" required />
          </div>

          <label htmlFor="request-email">EMAIL ADDRESS</label>
          <div className="request-access-input-wrap">
            <FieldIcon type="mail" />
            <input id="request-email" name="email" type="email" placeholder="e.g. juan@balagtas.gov.ph" autoComplete="email" required />
          </div>

          <label htmlFor="request-phone">PHONE NUMBER</label>
          <div className="request-access-input-wrap">
            <FieldIcon type="phone" />
            <input id="request-phone" name="phone" type="tel" placeholder="e.g. +63 917 123 4567" autoComplete="tel" required />
          </div>

          <label htmlFor="request-role">ROLE REQUESTED</label>
          <div className="request-access-input-wrap request-access-select-wrap request-access-role-wrap">
            <select id="request-role" name="role" value={selectedRole} onChange={event => { setSelectedRole(event.target.value); setSelectedPosition(''); }} required>
              <option value="" disabled>Select</option>
              <option value="Barangay Official">Barangay Official</option>
              <option value="LGU Staff">LGU Staff</option>
            </select>
          </div>

          <div className="request-access-grid">
            <div>
              <label htmlFor="request-barangay">BARANGAY</label>
              <div className="request-access-input-wrap request-access-select-wrap">
                <FieldIcon type="pin" />
                <select id="request-barangay" name="barangay" defaultValue="" required>
                  <option value="" disabled>Select</option>
                  <option>Borol 1st</option>
                  <option>Borol 2nd</option>
                  <option>Dalig</option>
                  <option>Longos</option>
                  <option>Panginay</option>
                  <option>Pulong Gubat</option>
                  <option>San Juan</option>
                  <option>Santol</option>
                  <option>Wawa</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="request-position">POSITION / DESIGNATION</label>
              <div className="request-access-input-wrap request-access-select-wrap">
                <select id="request-position" name="position" value={selectedPosition} onChange={event => setSelectedPosition(event.target.value)} required disabled={!selectedRole}>
                  <option value="" disabled>{selectedRole ? 'Select position' : 'Select role first'}</option>
                  {(positionsByRole[selectedRole] || []).map(position => <option key={position} value={position}>{position}</option>)}
                </select>
              </div>
            </div>
          </div>

          <label htmlFor="request-reason">REASON FOR ACCESS</label>
          <div className="request-access-input-wrap request-access-textarea-wrap">
            <FieldIcon type="document" />
            <textarea id="request-reason" name="reason" placeholder="Reason for access" required />
          </div>

          <button className="request-access-submit" type="submit">Submit Request</button>
        </form>
      </section>
    </div>
  );
};

export default Request_Access;
