import { centerInformation } from '../Functions/centerDirectory';
import PhoneInput from '../Components/PhoneInput';
import { useEffect, useRef, useState } from 'react';
import '../Components/Evacuation_Window.css';
import { apiRequest } from '../api/client.js';
import {
  getEvacuationWindowData,
  isEscapeKey,
} from '../Functions/Evacuation_Window.js';
import { centerEditInitialValues, centerEditPayload, validateCenterEdit } from '../Functions/Evacuation_Center_Edit.js';
import { barangayOptions } from '../data/barangays.js';

const iconPaths = {
  building: (
    <path d="M4.5 20.5h15M6.5 20.5V6.8c0-.7.4-1.2 1.1-1.5l3.4-1.4c.7-.3 1.5.2 1.5 1v15.6M13.5 8h4v12.5M9 8.5h1M9 12h1M9 15.5h1M15.4 11h.8M15.4 14h.8M15.4 17h.8" />
  ),
  pin: (
    <path d="M12 20.2s6-5.3 6-11a6 6 0 1 0-12 0c0 5.7 6 11 6 11Zm0-8.2a2.2 2.2 0 1 1 0-4.4 2.2 2.2 0 0 1 0 4.4Z" />
  ),
  close: <path d="m7 7 10 10M17 7 7 17" />,
  person: (
    <>
      <circle cx="12" cy="8" r="3.1" />
      <path d="M5.8 20c.7-3.7 3-5.6 6.2-5.6s5.5 1.9 6.2 5.6" />
    </>
  ),
  phone: <path d="M7 3.8h2.6l1.2 3.8-1.8 1.5a14.6 14.6 0 0 0 5.8 5.8l1.5-1.8 3.9 1.2v2.6c0 .8-.6 1.4-1.4 1.4C11.1 18.3 5.7 12.9 5.7 5.2c0-.8.6-1.4 1.3-1.4Z" />,
};

const WindowIcon = ({ name, className = '' }) => (
  <svg
    className={'evacuation-window__icon ' + className}
    viewBox="0 0 24 24"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {iconPaths[name]}
  </svg>
);

const Evacuation_Window = ({ center, onClose, canEdit = false, onSaveCenter, startInEditMode = false, confirmClose, onViewMap }) => {
  const closeButtonRef = useRef(null);
  const details = getEvacuationWindowData(center);
  const info = centerInformation(center);
  const [occupants, setOccupants] = useState([]);
  const [occupantsLoading, setOccupantsLoading] = useState(Boolean(details.id));
  const [occupantsError, setOccupantsError] = useState('');
  const [editing, setEditing] = useState(Boolean(startInEditMode));
  const [form, setForm] = useState(() => centerEditInitialValues(details.source));
  const [formErrors, setFormErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  const startEditing = () => {
    setForm(centerEditInitialValues(details.source));
    setFormErrors({});
    setSaveError('');
    setEditing(true);
  };

  const saveChanges = async (event) => {
    event.preventDefault();
    if (saving || !details.id || !onSaveCenter) return;
    const currentStatus = centerEditInitialValues(details.source).status;
    const nextErrors = validateCenterEdit(form, details.occupied, currentStatus);
    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    if (form.status === 'CLOSED' && currentStatus !== 'CLOSED') {
      const confirmed = confirmClose ? await confirmClose() : window.confirm('Close this evacuation center? It will no longer accept new check-ins.');
      if (!confirmed) return;
    }

    setSaving(true);
    setSaveError('');
    try {
      await onSaveCenter(details.id, centerEditPayload(form, details.source));
      setEditing(false);
    } catch (error) {
      setSaveError(error?.message || 'Unable to save evacuation center changes.');
    } finally {
      setSaving(false);
    }
  };

  const closeFromBackdrop = (event) => {
    if (!saving && event.target === event.currentTarget) onClose();
  };

  useEffect(() => {
    setOccupants([]);
    setOccupantsError('');
    setOccupantsLoading(Boolean(details.id));
    if (!details.id) return undefined;
    const controller = new AbortController();
    apiRequest(`evacuation-centers/${encodeURIComponent(details.id)}/occupants`, { signal: controller.signal })
      .then((rows) => setOccupants(Array.isArray(rows) ? rows : []))
      .catch((error) => { if (error.name !== 'AbortError') setOccupantsError(error.message || 'Unable to load current occupants.'); })
      .finally(() => { if (!controller.signal.aborted) setOccupantsLoading(false); });
    return () => controller.abort();
  }, [details.id]);

  useEffect(() => {
    const previousBodyOverflow = document.body.style.overflow;
    const previousDocumentOverflow = document.documentElement.style.overflow;
    const handleKeyDown = (event) => {
      if (isEscapeKey(event)) {
        onClose();
      }
    };

    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousDocumentOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return (
    <div className="evacuation-window-backdrop" onMouseDown={closeFromBackdrop}>
      <section
        className="evacuation-window"
        role="dialog"
        aria-modal="true"
        aria-labelledby="evacuation-window-title"
        onMouseDown={event => event.stopPropagation()}
      >
        <header className="evacuation-window__header">
          <div className="evacuation-window__heading">
            <p className="evacuation-window__eyebrow">
              <WindowIcon name="building" />
              Evacuation Center
            </p>
            <h2 id="evacuation-window-title" data-no-translate>{details.name}</h2>
            <p className="evacuation-window__record-id" data-no-translate>{details.displayId || details.id || 'ID not assigned'}</p>
            <p className="evacuation-window__location" data-no-translate>
              <WindowIcon name="pin" />
              {details.location}
            </p>
            <p className="evacuation-window__location">{info.barangay} | Updated {info.updated || 'Not recorded'}</p>
            <span className={'evacuation-window__status evacuation-window__status--' + details.tone}>
              {info.operational}
            </span>
          </div>

          <button
            ref={closeButtonRef}
            className="evacuation-window__close"
            type="button"
            onClick={onClose}
            aria-label="Close evacuation center details"
          >
            <WindowIcon name="close" />
          </button>
        </header>

        {!editing && <div className="evacuation-window__body">
          <section className="evacuation-window__section">
            <h3>Occupancy <span className={'ec-status-pill ec-tone-'+info.availability.toLowerCase().replaceAll(' ','-')}>{info.availability}</span></h3>
            <div className="evacuation-window__occupancy-card">
              {details.status === 'CLOSED' && details.source.deactivationReason && <p className="ec-deactivation-note" data-no-translate>{details.source.deactivationReason}</p>}
              <div className="evacuation-window__metrics">
                <div className="evacuation-window__metric">
                  <strong className="evacuation-window__metric--capacity">
                    {info.capacity ?? 'Not recorded'}
                  </strong>
                  <span>Capacity</span>
                </div>
                <div className="evacuation-window__metric">
                  <strong>{info.occupied ?? 'Not recorded'}</strong>
                  <span>Occupied</span>
                </div>
                <div className="evacuation-window__metric">
                  <strong className="evacuation-window__metric--available">
                    {info.spaces ?? 'Unknown'}
                  </strong>
                  <span>Available</span>
                </div>
              </div>

              <div className="evacuation-window__rate">
                <span>Occupancy rate</span>
                <strong>{info.percent === null ? 'Unknown' : info.percent+'%'}</strong>
              </div>
              {info.percent !== null && <div
                className={"evacuation-window__progress evacuation-window__progress--" + details.tone}
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={details.occupancyRate}
                aria-label={details.occupancyRate + '% occupied'}
              >
                <span style={{ width: details.occupancyRate + '%' }} />
              </div>}
            </div>
          </section>

          <section className="evacuation-window__section">
            <h3>Currently inside <span className="evacuation-window__occupant-count">{details.occupied}</span></h3>
            {occupantsLoading ? <p className="evacuation-window__occupant-note">Loading current check-ins…</p> : null}
            {occupantsError ? <p role="alert" className="evacuation-window__occupant-note">{occupantsError}</p> : null}
            {!occupantsLoading && !occupantsError && !occupants.length ? <p className="evacuation-window__occupant-note">No active household check-ins recorded.</p> : null}
            <div className="evacuation-window__occupant-list">{occupants.map((household) => <article className="evacuation-window__occupant-household" data-no-translate key={household.id}>
              <strong>{household.household}</strong>
              {household.householdDisplayId ? <small className="evacuation-window__occupant-reference">{household.householdDisplayId}</small> : null}
              {household.members.map((member, index) => <div className="evacuation-window__occupant-person" key={household.id + '-' + index}><span>{member.name}</span><small>{member.relationship}</small></div>)}
            </article>)}</div>
          </section>

          <section className="evacuation-window__section">
            <h3>Contact</h3>
            <div className="evacuation-window__contact-card">
              <div className="evacuation-window__contact-row">
                <span className="evacuation-window__contact-icon evacuation-window__contact-icon--person">
                  <WindowIcon name="person" />
                </span>
                <div>
                  <span className="evacuation-window__contact-label">
                    Contact person
                  </span>
                  <strong>{details.contact.person}</strong>
                </div>
              </div>
              <div className="evacuation-window__contact-row">
                <span className="evacuation-window__contact-icon evacuation-window__contact-icon--phone">
                  <WindowIcon name="phone" />
                </span>
                <div>
                  <span className="evacuation-window__contact-label">
                    Contact number
                  </span>
                  <strong>{details.contact.phone}</strong>
                </div>
              </div>
            </div>
          </section>
        </div>}

        {editing && <form className="evacuation-window__edit-form" onSubmit={saveChanges} noValidate>
          <div className="evacuation-window__edit-grid">
            <label>Center name<input aria-label="Center name" value={form.name} onChange={event => setForm(current => ({ ...current, name: event.target.value }))} maxLength={200} /></label>
            {formErrors.name && <p className="evacuation-window__edit-error">{formErrors.name}</p>}
            <label>Complete address<input aria-label="Complete address" value={form.address} onChange={event => setForm(current => ({ ...current, address: event.target.value }))} maxLength={500} /></label>
            {formErrors.address && <p className="evacuation-window__edit-error">{formErrors.address}</p>}
            <label>Barangay<select aria-label="Center barangay" value={form.barangayId} onChange={event => setForm(current => ({ ...current, barangayId: event.target.value }))}><option value="">Select barangay</option>{barangayOptions.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
            {formErrors.barangayId && <p className="evacuation-window__edit-error">{formErrors.barangayId}</p>}
            <div className="evacuation-window__edit-pair">
              <label>Latitude<input aria-label="Center latitude" inputMode="decimal" value={form.latitude} onChange={event => setForm(current => ({ ...current, latitude: event.target.value }))} /></label>
              <label>Longitude<input aria-label="Center longitude" inputMode="decimal" value={form.longitude} onChange={event => setForm(current => ({ ...current, longitude: event.target.value }))} /></label>
            </div>
            {formErrors.coordinates && <p className="evacuation-window__edit-error">{formErrors.coordinates}</p>}
            <label>Total capacity<input aria-label="Total capacity" type="number" min="1" step="1" value={form.capacity} onChange={event => setForm(current => ({ ...current, capacity: event.target.value }))} /></label>
            <p className="evacuation-window__edit-hint">Current occupancy: {details.occupied}. Occupancy is managed by check-in and check-out records.</p>
            {formErrors.capacity && <p className="evacuation-window__edit-error">{formErrors.capacity}</p>}
            <label>Operational status<select aria-label="Operational status" value={form.status} onChange={event => setForm(current => ({ ...current, status: event.target.value }))}><option value="OPEN">Open</option><option value="CLOSED">Deactivated</option></select></label>
            {form.status === 'CLOSED' && <label>Deactivation reason<textarea maxLength={1500} readOnly={details.status === 'CLOSED'} required={details.status !== 'CLOSED'} value={form.deactivationReason} onChange={event => setForm(current => ({ ...current, deactivationReason: event.target.value }))} /></label>}
            {formErrors.deactivationReason && <p className="evacuation-window__edit-error">{formErrors.deactivationReason}</p>}
            {formErrors.status && <p className="evacuation-window__edit-error">{formErrors.status}</p>}
            <p className="evacuation-window__edit-hint">Full and nearly full availability is calculated from capacity and current occupancy.</p>
            <label>Contact person<input aria-label="Contact person" value={form.contactPerson} onChange={event => setForm(current => ({ ...current, contactPerson: event.target.value }))} maxLength={500} /></label>
            <label>Contact number<PhoneInput aria-label="Contact number" value={form.contactNumber} onChange={event => setForm(current => ({ ...current, contactNumber: event.target.value }))} /></label>
            {formErrors.contact && <p className="evacuation-window__edit-error">{formErrors.contact}</p>}

          </div>
          {saveError && <p className="evacuation-window__edit-error" role="alert">{saveError}</p>}
          <div className="evacuation-window__edit-actions"><button type="button" onClick={() => { setEditing(false); setFormErrors({}); setSaveError(''); }} disabled={saving}>Cancel</button><button className="primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save Changes'}</button></div>
        </form>}

        {!editing && <footer className="evacuation-window__actions">{onViewMap && <button type="button" onClick={onViewMap}>View on Map</button>}{canEdit && details.id && <button type="button" onClick={startEditing}>Edit Center</button>}</footer>}
      </section>
    </div>
  );
};

export default Evacuation_Window;
