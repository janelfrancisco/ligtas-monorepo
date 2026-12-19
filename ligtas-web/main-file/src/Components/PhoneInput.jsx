import React from 'react';
export const phoneDigits = value => String(value ?? '').replace(/[^0-9]/g, '').slice(0, 11);
export const validPhone = value => !value || /^[0-9]{11}$/.test(value);
export default function PhoneInput({ onChange, onInput, ...props }) {
  const sanitize = event => { event.target.value = phoneDigits(event.target.value); };
  return <input {...props} type="tel" inputMode="numeric" maxLength={11} pattern="[0-9]{11}" title="Enter an 11-digit phone number" onInput={event => { sanitize(event); onInput?.(event); }} onChange={event => { sanitize(event); onChange?.(event); }} />;
}
