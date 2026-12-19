import { positionsByRole } from '../data/userPositions';
import PhoneInput from '../Components/PhoneInput';
import React, { useEffect } from 'react';
import '../Components/Request_Access.css';
import { isBackdropClick } from '../Functions/Request_Access.js';
import { databasePaths, optionalDatabaseRequest } from '../api/client.js';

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
  const [options, setOptions] = React.useState({ roles: [], barangays: [] });
  const [optionsLoading, setOptionsLoading] = React.useState(true);
  const [optionsError, setOptionsError] = React.useState('');
  const [retryOptions, setRetryOptions] = React.useState(0);
  const [submitting, setSubmitting] = React.useState(false);
  const submittingRef = React.useRef(false);
  const [submittedId, setSubmittedId] = React.useState('');
  const [submitted, setSubmitted] = React.useState(false);
  const [submitError, setSubmitError] = React.useState('');
  const [selectedRole, setSelectedRole] = React.useState('');
  const [barangayId, setBarangayId] = React.useState('');
  const [position, setPosition] = React.useState('');
  const positionOptions = positionsByRole[({ 'LGU Staff': 'LGU_ADMIN', 'Barangay Official': 'BARANGAY_OFFICIAL' })[selectedRole]] || [];
  const isMunicipal = selectedRole === 'LGU Staff';
  const requiresBarangay = selectedRole === 'Barangay Official';
  const changeRole = event => {
    setSelectedRole(event.target.value);
    setBarangayId('');
    setPosition('');
    setSubmitError('');
  };

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setOptionsLoading(true);
    setOptionsError('');
    optionalDatabaseRequest(databasePaths.auth.accessRequestOptions, { signal: controller.signal })
      .then((result) => {
        if (!active) return;
        const roles = Array.isArray(result?.roles) ? result.roles.filter(item => typeof item?.value === 'string' && typeof item?.label === 'string') : [];
        const barangays = Array.isArray(result?.barangays) ? result.barangays.filter(item => typeof item?.id === 'string' && typeof item?.name === 'string') : [];
        if (!roles.length || !barangays.length) throw new Error('Available roles and barangays could not be loaded.');
        setOptions({ roles, barangays });
      })
      .catch((error) => {
        if (active && error?.name !== 'AbortError') setOptionsError(error?.message || 'Unable to load available roles and barangays.');
      })
      .finally(() => { if (active) setOptionsLoading(false); });

    return () => { active = false; controller.abort(); };
  }, [retryOptions]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape' && !submittingRef.current) onClose();
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', closeOnEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [onClose]);

  const closeFromBackdrop = (event) => {
    if (isBackdropClick(event) && !submittingRef.current) onClose();
  };

  const submitRequest = async (event) => {
    event.preventDefault();
    if (submittingRef.current || submitted) return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    const selectedBarangay = requiresBarangay ? options.barangays.find(item => item.id === barangayId) : null;
    const request = {
      fullName: String(values.fullName || '').trim(),
      email: String(values.email || '').trim().toLowerCase(),
      phone: String(values.phone || '').trim(),
      position: String(values.position || '').trim(),
      barangayId: selectedBarangay?.id || null,
      barangay: selectedBarangay?.name || '',
      role: selectedRole,
      reason: String(values.reason || '').trim(),
    };
    if (!request.fullName || !request.email || !request.phone || !request.position || !request.role || !request.reason) {
      setSubmitError('Complete every field before submitting.');
      return;
    }
    if (!options.roles.some(item => item.value === request.role)) {
      setSubmitError('Select a valid role.');
      return;
    }
    if (!positionOptions.includes(request.position)) {
      setSubmitError('Select a position for the requested role.');
      return;
    }
    if (requiresBarangay && !selectedBarangay) {
      setSubmitError('Select a valid barangay in Balagtas.');
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError('');
    try {
      if (typeof onSubmit !== 'function') throw new Error('Access request submission is unavailable.');
      const result = await onSubmit(request);
      setSubmittedId(typeof result?.displayId === 'string' ? result.displayId : '');
      setSubmitted(true);
    } catch (error) {
      setSubmitError(error?.message || 'Unable to submit your request. Please try again.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="request-access-overlay" role="presentation" onMouseDown={closeFromBackdrop}>
      <section className="request-access-modal" role="dialog" aria-modal="true" aria-labelledby="request-access-title">
        <button type="button" className="request-access-close" onClick={onClose} disabled={submitting} aria-label="Close request access form">×</button>

        <header className="request-access-heading">
          <h2 id="request-access-title">Request Control Access</h2>
        </header>

        {submitted ? <div className="request-access-state is-success" role="status">
          <h3>Request submitted</h3>
          <p>Your request was received and is waiting for administrator review.</p>
          {submittedId && <p className="request-access-reference">Request ID: <strong>{submittedId}</strong></p>}
          <button type="button" className="request-access-submit" onClick={onClose}>Close</button>
        </div> : <>
        {optionsLoading && <p className="request-access-state" role="status">Loading available roles and barangays…</p>}
        {optionsError && <div className="request-access-state is-error" role="alert"><p>{optionsError}</p><button type="button" onClick={() => setRetryOptions(value => value + 1)}>Retry</button></div>}
        <form className="request-access-form" onSubmit={submitRequest}>
          {submitError && <p className="request-access-state is-error" role="alert">{submitError}</p>}
          <label htmlFor="request-full-name">FULL NAME</label>
          <div className="request-access-input-wrap">
            <FieldIcon type="user" />
            <input id="request-full-name" name="fullName" type="text" placeholder="e.g. Juan Dela Cruz" autoComplete="name" maxLength={200} required disabled={optionsLoading || Boolean(optionsError) || submitting} />
          </div>

          <label htmlFor="request-email">EMAIL ADDRESS</label>
          <div className="request-access-input-wrap">
            <FieldIcon type="mail" />
            <input id="request-email" name="email" type="email" placeholder="e.g. juan@balagtas.gov.ph" autoComplete="email" maxLength={254} required disabled={optionsLoading || Boolean(optionsError) || submitting} />
          </div>

          <label htmlFor="request-phone">PHONE NUMBER</label>
          <div className="request-access-input-wrap">
            <FieldIcon type="phone" />
            <PhoneInput id="request-phone" name="phone" type="tel" placeholder="09XXXXXXXXX" autoComplete="tel" required disabled={optionsLoading || Boolean(optionsError) || submitting}  />
          </div>

          <label htmlFor="request-role">ROLE REQUESTED</label>
          <div className="request-access-input-wrap request-access-select-wrap request-access-role-wrap">
            <select id="request-role" name="role" value={selectedRole} onChange={changeRole} required disabled={optionsLoading || Boolean(optionsError) || submitting}>
              <option value="" disabled>Select</option>
              {options.roles.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </div>

          <div className="request-access-grid">
            <div>
              <label htmlFor="request-barangay">BARANGAY</label>
              <div className="request-access-input-wrap request-access-select-wrap">
                {!isMunicipal && <FieldIcon type="pin" />}
                <select className={isMunicipal ? 'request-access-municipal' : undefined} id="request-barangay" name="barangayId" value={barangayId} onChange={event => setBarangayId(event.target.value)} required={requiresBarangay} disabled={!requiresBarangay || optionsLoading || Boolean(optionsError) || submitting} title={isMunicipal ? 'Not applicable \u2014 Municipal Level' : undefined}>
                  <option value="" disabled>{isMunicipal ? 'Not applicable \u2014 Municipal Level' : 'Select Barangay'}</option>
                  {options.barangays.map(item => <option key={item.id} value={item.id}>{item.label || item.name}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="request-position">POSITION / DESIGNATION</label>
              <div className="request-access-input-wrap request-access-select-wrap">
                <FieldIcon type="briefcase" />
                <select id="request-position" name="position" title={position || undefined} value={position} onChange={event => setPosition(event.target.value)} required disabled={!selectedRole || optionsLoading || Boolean(optionsError) || submitting}>
                  <option value="" disabled>Select position</option>
                  {positionOptions.map(option => <option key={option} value={option}>{option}</option>)}
                </select>
              </div>
            </div>
          </div>

          <label htmlFor="request-reason">REASON FOR ACCESS</label>
          <div className="request-access-input-wrap request-access-textarea-wrap">
            <FieldIcon type="document" />
            <textarea id="request-reason" name="reason" placeholder="Reason for access" maxLength={1500} required disabled={optionsLoading || Boolean(optionsError) || submitting} />
          </div>

          <button className="request-access-submit" type="submit" disabled={optionsLoading || Boolean(optionsError) || submitting} aria-busy={submitting}>{submitting ? 'Submitting…' : 'Submit Request'}</button>
        </form>
        </>}
      </section>
    </div>
  );
};

export default Request_Access;
