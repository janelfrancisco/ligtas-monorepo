import { barangayOptions } from '../data/barangays';
import { isPointInBalagtas } from '../data/balagtasBoundary';
export const initialCenterValues = () => ({
  barangayId: '', latitude: '', longitude: '', centerName: '', location: '', capacity: '', occupancy: '0', contactPerson: '', contactNumber: '', facilities: [],
});

export const isBackdropClick = (event) => event.target === event.currentTarget;

export const clearFieldError = (errors, field) => {
  if (!errors[field]) return errors;
  const nextErrors = { ...errors };
  delete nextErrors[field];
  return nextErrors;
};

export const toggleFacility = (facilities, facility) => (
  facilities.includes(facility) ? facilities.filter((item) => item !== facility) : [...facilities, facility]
);

export const validateCenter = (values) => {
  const errors = {};
  if (!values.centerName.trim()) errors.centerName = 'Center name is required.';
  if (!barangayOptions.some(item => item.value === values.barangayId)) errors.barangayId = 'Select a barangay in Balagtas.';
  if (!values.location.trim()) errors.location = 'Location is required.';
  if (!values.capacity || Number(values.capacity) <= 0) errors.capacity = 'Enter a valid capacity.';
  if (!values.contactPerson.trim()) errors.contactPerson = 'Contact person is required.';
  if (!/^[0-9]{11}$/.test(values.contactNumber)) errors.contactNumber = 'Enter an 11-digit contact number.';
  if (values.latitude === '' || values.longitude === '' || !Number.isFinite(Number(values.latitude)) || !Number.isFinite(Number(values.longitude)) || !isPointInBalagtas({ latitude: Number(values.latitude), longitude: Number(values.longitude) })) errors.coordinates = 'Select a suggested address or choose a map location, then pin it inside Balagtas.';
  if (!Number.isSafeInteger(Number(values.capacity))) errors.capacity = 'Capacity must be a whole number.';
  if (!Number.isSafeInteger(Number(values.occupancy)) || Number(values.occupancy) < 0 || Number(values.occupancy) > Number(values.capacity)) errors.occupancy = 'Occupancy must be between zero and capacity.';
  return errors;
};

export function centerRegistrationPayload(values) {
 const errors=validateCenter(values);if(Object.keys(errors).length)throw new Error(Object.values(errors)[0]);
 return {name:values.centerName.trim(),barangayId:values.barangayId,address:values.location.trim(),capacity:Number(values.capacity),occupied:Number(values.occupancy),latitude:Number(values.latitude),longitude:Number(values.longitude),facilities:values.facilities,contactPerson:values.contactPerson.trim(),contactNumber:values.contactNumber.trim()};
}

export function RegisterCenterField({ field, label, icon, type = 'text', placeholder, min, value, error, onChange }) {
  return <div className={`register-centers-group${error ? ' has-error' : ''}`}>
    <label htmlFor={`register-center-${field}`}>{label}</label>
    <div className="register-centers-field"><RegisterCenterFieldIcon type={icon} /><input id={`register-center-${field}`} name={field} type={type} min={min} value={value} placeholder={placeholder} onChange={(event) => onChange(field, event.target.value)} aria-invalid={Boolean(error)} aria-describedby={error ? `register-center-${field}-error` : undefined} /></div>
    {error && <p id={`register-center-${field}-error`} className="register-centers-error">{error}</p>}
  </div>;
}

export function RegisterCenterFieldIcon({ type }) {
  const iconProps = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: '1.8', strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  const icons = {
    building: <><path d="M5.5 20V5.5h9V20M14.5 9.5h4V20M8.5 8.5h2M8.5 12h2M8.5 15.5h2M16.5 12h.1M16.5 15.5h.1M3.5 20h17" /></>,
    pin: <><path d="M19 10.1c0 5.2-7 10-7 10s-7-4.8-7-10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10.1" r="2.4" /></>,
    capacity: <><path d="M8.5 4 6.2 20M17.8 4 15.5 20M4.3 9.5h15.4M3.5 14.5h15.4" /></>,
    users: <><circle cx="9" cy="8.4" r="3" /><path d="M3.8 19c.6-3.1 2.5-4.7 5.2-4.7s4.6 1.6 5.2 4.7M16.4 6.2a2.7 2.7 0 1 1 0 5.4M17 14.5c1.8.4 2.9 1.8 3.2 4" /></>,
    user: <><circle cx="12" cy="8" r="3.1" /><path d="M5.4 19.1c.8-3 3.2-4.7 6.6-4.7s5.8 1.7 6.6 4.7" /></>,
    phone: <path d="M8.2 3.8 5.9 5.2c-.8.5-1.1 1.4-.8 2.3 1.6 5 5.4 8.8 10.4 10.4.9.3 1.8 0 2.3-.8l1.4-2.3-3.4-2.1-1.6 1.5c-2.3-1.1-3.3-2.1-4.4-4.4l1.5-1.6-2.1-3.4Z" />,
  };
  return <svg className="register-centers-field-icon" {...iconProps}>{icons[type]}</svg>;
}
