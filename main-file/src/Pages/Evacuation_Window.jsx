import { useEffect, useRef, useState } from 'react';
import '../Components/Evacuation_Window.css';
import { apiRequest } from '../api/client.js';
import {
  getEvacuationWindowData,
  isEscapeKey,
} from '../Functions/Evacuation_Window.js';

const iconPaths = {
  building: (
    <path d="M4.5 20.5h15M6.5 20.5V6.8c0-.7.4-1.2 1.1-1.5l3.4-1.4c.7-.3 1.5.2 1.5 1v15.6M13.5 8h4v12.5M9 8.5h1M9 12h1M9 15.5h1M15.4 11h.8M15.4 14h.8M15.4 17h.8" />
  ),
  pin: (
    <path d="M12 20.2s6-5.3 6-11a6 6 0 1 0-12 0c0 5.7 6 11 6 11Zm0-8.2a2.2 2.2 0 1 1 0-4.4 2.2 2.2 0 0 1 0 4.4Z" />
  ),
  close: <path d="m7 7 10 10M17 7 7 17" />,
  heart: (
    <path d="M12 19.4s-6.5-3.9-6.5-8.5a3.4 3.4 0 0 1 6.5-1.5 3.4 3.4 0 0 1 6.5 1.5c0 4.6-6.5 8.5-6.5 8.5Z" />
  ),
  food: (
    <path d="M7.5 4v5.2M5.5 4v3.1a2 2 0 0 0 4 0V4M7.5 9.2v10.3M15.7 4v15.5M15.7 4c-2 1.7-2.9 4.4-2.2 7h2.2" />
  ),
  restroom: (
    <path d="M9.1 5.6a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4ZM8.1 7h2l1.1 5H9.7v7.2M8.6 12H7l1.1-5ZM15.6 5.6a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4ZM14.5 7h2.2l1 5h-1.6v7.2M15.1 12h-1.7l1.1-5" />
  ),
  generator: <path d="m13.1 2.9-5.6 9h4.1l-1 9.2 5.8-10.2h-4.1l.8-8Z" />,
  person: (
    <>
      <circle cx="12" cy="8" r="3.1" />
      <path d="M5.8 20c.7-3.7 3-5.6 6.2-5.6s5.5 1.9 6.2 5.6" />
    </>
  ),
  phone: <path d="M7 3.8h2.6l1.2 3.8-1.8 1.5a14.6 14.6 0 0 0 5.8 5.8l1.5-1.8 3.9 1.2v2.6c0 .8-.6 1.4-1.4 1.4C11.1 18.3 5.7 12.9 5.7 5.2c0-.8.6-1.4 1.3-1.4Z" />,
};

const facilityIcons = {
  'Medical Aid': 'heart',
  'Food Services': 'food',
  Restrooms: 'restroom',
  Generator: 'generator',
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

const Evacuation_Window = ({ center, onClose }) => {
  const closeButtonRef = useRef(null);
  const details = getEvacuationWindowData(center);
  const [occupants, setOccupants] = useState([]);
  const [occupantsLoading, setOccupantsLoading] = useState(Boolean(details.id));
  const [occupantsError, setOccupantsError] = useState('');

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
    <div className="evacuation-window-backdrop">
      <section
        className="evacuation-window"
        role="dialog"
        aria-modal="true"
        aria-labelledby="evacuation-window-title"
      >
        <header className="evacuation-window__header">
          <div className="evacuation-window__heading">
            <p className="evacuation-window__eyebrow">
              <WindowIcon name="building" />
              Evacuation Center
            </p>
            <h2 id="evacuation-window-title">{details.name}</h2>
            <p className="evacuation-window__record-id" data-no-translate>{details.displayId || details.id || 'ID not assigned'}</p>
            <p className="evacuation-window__location">
              <WindowIcon name="pin" />
              {details.location}
            </p>
            <span className={'evacuation-window__status evacuation-window__status--' + details.tone}>
              {details.status}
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

        <div className="evacuation-window__body">
          <section className="evacuation-window__section">
            <h3>Occupancy</h3>
            <div className="evacuation-window__occupancy-card">
              <div className="evacuation-window__metrics">
                <div className="evacuation-window__metric">
                  <strong className="evacuation-window__metric--capacity">
                    {details.capacity}
                  </strong>
                  <span>Capacity</span>
                </div>
                <div className="evacuation-window__metric">
                  <strong>{details.occupied}</strong>
                  <span>Occupied</span>
                </div>
                <div className="evacuation-window__metric">
                  <strong className="evacuation-window__metric--available">
                    {details.available}
                  </strong>
                  <span>Available</span>
                </div>
              </div>

              <div className="evacuation-window__rate">
                <span>Occupancy rate</span>
                <strong>{details.occupancyRate}%</strong>
              </div>
              <div
                className="evacuation-window__progress"
                aria-label={details.occupancyRate + '% occupied'}
              >
                <span style={{ width: details.occupancyRate + '%' }} />
              </div>
            </div>
          </section>

          <section className="evacuation-window__section">
            <h3>Facilities</h3>
            <div className="evacuation-window__facilities">
              {details.facilities.map((facility) => (
                <span className="evacuation-window__facility" data-no-translate key={facility}>
                  <WindowIcon name={facilityIcons[facility] || 'building'} />
                  {facility}
                </span>
              ))}
            </div>
          </section>

          <section className="evacuation-window__section">
            <h3>Currently inside <span className="evacuation-window__occupant-count">{details.occupied}</span></h3>
            {occupantsLoading ? <p className="evacuation-window__occupant-note">Loading current check-ins…</p> : null}
            {occupantsError ? <p role="alert" className="evacuation-window__occupant-note">{occupantsError}</p> : null}
            {!occupantsLoading && !occupantsError && !occupants.length ? <p className="evacuation-window__occupant-note">No active household check-ins recorded.</p> : null}
            <div className="evacuation-window__occupant-list">{occupants.map((household) => <article className="evacuation-window__occupant-household" data-no-translate key={household.id}>
              <strong>{household.household}</strong>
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
        </div>
      </section>
    </div>
  );
};

export default Evacuation_Window;
