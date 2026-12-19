import { apiRequest } from '../api/client';
import { phoneDigits } from '../Components/PhoneInput';
import CenterLocationPicker from '../Components/CenterLocationPicker';
import CenterAddressSearch from '../Components/CenterAddressSearch';
import { barangayOptions } from '../data/barangays';
import React, { useEffect, useState, useRef } from 'react';
import '../Components/Register_Centers.css';
import { isBackdropClick, validateCenter } from '../Functions/Register_Centers.js';

const FieldIcon = ({ type }) => {
  const iconProps = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.8',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };

  const icons = {
    building: <><path d="M5.5 20V5.5h9V20M14.5 9.5h4V20M8.5 8.5h2M8.5 12h2M8.5 15.5h2M16.5 12h.1M16.5 15.5h.1M3.5 20h17" /></>,
    pin: <><path d="M19 10.1c0 5.2-7 10-7 10s-7-4.8-7-10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10.1" r="2.4" /></>,
    capacity: <><path d="M8.5 4 6.2 20M17.8 4 15.5 20M4.3 9.5h15.4M3.5 14.5h15.4" /></>,
    users: <><circle cx="9" cy="8.4" r="3" /><path d="M3.8 19c.6-3.1 2.5-4.7 5.2-4.7s4.6 1.6 5.2 4.7M16.4 6.2a2.7 2.7 0 1 1 0 5.4M17 14.5c1.8.4 2.9 1.8 3.2 4" /></>,
    user: <><circle cx="12" cy="8" r="3.1" /><path d="M5.4 19.1c.8-3 3.2-4.7 6.6-4.7s5.8 1.7 6.6 4.7" /></>,
    phone: <path d="M8.2 3.8 5.9 5.2c-.8.5-1.1 1.4-.8 2.3 1.6 5 5.4 8.8 10.4 10.4.9.3 1.8 0 2.3-.8l1.4-2.3-3.4-2.1-1.6 1.5c-2.3-1.1-3.3-2.1-4.4-4.4l1.5-1.6-2.1-3.4Z" />,
  };

  return <svg className="register-centers-field-icon" {...iconProps}>{icons[type]}</svg>;
};

const Register_Centers = ({ onClose, onSubmit }) => {
  const [values, setValues] = useState({
    barangayId: '', latitude: '', longitude: '',
    centerName: '',
    location: '',
    capacity: '',
    availability: 'Available',
    contactPerson: '',
    contactNumber: '',
    facilities: [],
  });
  const locationRequest = useRef(0);
  const [locating,setLocating] = useState(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [selectedPoint, setSelectedPoint] = useState(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape' && !saving) onClose();
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', closeOnEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [onClose, saving]);

  const updateValue = (field, value) => {
    setValues((current) => ({ ...current, [field]: field === 'contactNumber' ? phoneDigits(value) : value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const updateAddressQuery = (location) => {
    setValues((current) => ({ ...current, location, barangayId:'', latitude: '', longitude: '' }));
    setSelectedPoint(null);
    setErrors((current) => {
      const next = { ...current };
      delete next.location;
      delete next.coordinates;
      return next;
    });
  };

  const pinCenterLocation = async (point, location) => {
    const request=++locationRequest.current; setLocating(true);
    setValues(current=>({...current,...(location?{location}:{}),barangayId:'',latitude:String(point.latitude),longitude:String(point.longitude)}));
    setSelectedPoint(null);
    setErrors(current=>({...current,coordinates:undefined,barangayId:undefined}));
    try {
      const area=await apiRequest('evacuation-centers/location-barangay?latitude='+encodeURIComponent(point.latitude)+'&longitude='+encodeURIComponent(point.longitude));
      if(!area?.id)throw new Error('Barangay could not be determined. Select the location again.');
      if(request===locationRequest.current)setValues(current=>({...current,barangayId:area.id}));
    } catch(error) {if(request===locationRequest.current)setErrors(current=>({...current,coordinates:error.message}));}
    finally {if(request===locationRequest.current)setLocating(false);}
  };
  const selectAddressSuggestion = suggestion => { void pinCenterLocation(suggestion.point,suggestion.label); setSelectedPoint(suggestion.point); };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving || locating) return;
    const nextErrors = validateCenter(values);

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    try { await onSubmit?.(values); onClose(); }
    catch (error) { setErrors({submit: error.message}); }
    finally { setSaving(false); }
  };

  const closeFromBackdrop = (event) => {
    if (!saving && isBackdropClick(event)) onClose();
  };

  const renderField = ({ field, label, icon, type = 'text', placeholder, min }) => (
    <div className={`register-centers-group${errors[field] ? ' has-error' : ''}`}>
      <label htmlFor={`register-center-${field}`}>{label}</label>
      <div className="register-centers-field">
        <FieldIcon type={icon} />
        <input
          id={`register-center-${field}`}
          name={field}
          disabled={saving}
          type={type}
          inputMode={type === 'tel' ? 'numeric' : undefined}
          maxLength={type === 'tel' ? 11 : undefined}
          pattern={type === 'tel' ? '[0-9]{11}' : undefined}
          min={min}
          value={values[field]}
          placeholder={placeholder}
          onChange={(event) => updateValue(field, event.target.value)}
          aria-invalid={Boolean(errors[field])}
          aria-describedby={errors[field] ? `register-center-${field}-error` : undefined}
        />
      </div>
      {errors[field] && <p id={`register-center-${field}-error`} className="register-centers-error">{errors[field]}</p>}
    </div>
  );

  return (
    <div className="register-centers-overlay" role="presentation" onMouseDown={closeFromBackdrop}>
      <section className="register-centers-modal" role="dialog" aria-modal="true" aria-labelledby="register-center-title">
        <header className="register-centers-heading">
          <div>
            <h2 id="register-center-title">Register New Evacuation Center</h2>
          </div>
          <button type="button" className="register-centers-close" onClick={onClose} disabled={saving} aria-label="Close register new center form">×</button>
        </header>

        {errors.submit && <p role="alert" className="data-error">{errors.submit}</p>}<form className="register-centers-form" onSubmit={handleSubmit} noValidate>
          {renderField({ field: 'centerName', label: 'CENTER NAME', icon: 'building', placeholder: 'e.g. Balagtas Municipal Gymnasium' })}
          <div className={`register-centers-group register-centers-address-group${errors.location ? ' has-error' : ''}`}>
            <label htmlFor="center-location-search">LOCATION</label>
            <CenterAddressSearch
              value={values.location}
              onChange={updateAddressQuery}
              onSelect={selectAddressSuggestion}
              error={errors.location}
            />
            {errors.location && <p id="center-location-error" className="register-centers-error">{errors.location}</p>}
          </div>

          <div className="register-centers-group">
            <label htmlFor="center-barangay">BARANGAY</label>
            <select id="center-barangay" disabled value={values.barangayId} onChange={event => updateValue('barangayId', event.target.value)} aria-invalid={Boolean(errors.barangayId)}><option value="">{locating ? 'Detecting barangay...' : 'Select a map location'}</option>{barangayOptions.map(item=><option key={item.value} value={item.value}>{item.label}</option>)}</select>
            {errors.barangayId&&<p className="register-centers-error">{errors.barangayId}</p>}
          </div>
          <fieldset className="register-centers-map-section"><legend>Center map location</legend><p>Select an address or click the map. Drag the pin to adjust.</p>
            <CenterLocationPicker
              latitude={values.latitude}
              longitude={values.longitude}
              selectedPoint={selectedPoint}
              onChange={pinCenterLocation}
              error={errors.coordinates}
            />
          </fieldset>
          <div className="register-centers-row">
            {renderField({ field: 'capacity', label: 'MAXIMUM CAPACITY', icon: 'capacity', type: 'number', min: '1', placeholder: 'e.g. 500' })}
            <div className="register-centers-group"><label htmlFor="center-availability">AVAILABILITY STATUS</label><select id="center-availability" value={values.availability} onChange={event=>updateValue('availability',event.target.value)}><option>Available</option><option>Unavailable</option></select></div>
          </div>

          <div className="register-centers-row">
            {renderField({ field: 'contactPerson', label: 'CONTACT PERSON (OPTIONAL)', icon: 'user', placeholder: 'Full name' })}
            {renderField({ field: 'contactNumber', label: 'CONTACT NUMBER (OPTIONAL)', icon: 'phone', type: 'tel', placeholder: '09XXXXXXXXX' })}
          </div>

          <button type="button" className="register-centers-cancel" disabled={saving} onClick={onClose}>Cancel</button>
          <button className="register-centers-submit" type="submit" disabled={saving || locating}>{saving ? 'Registering...' : 'Register Center'}</button>
        </form>
      </section>
    </div>
  );
};

export default Register_Centers;
