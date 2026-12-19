import {useState} from 'react';

export default function SettingsPasswordField({id,label,value,onChange,error,autoComplete='current-password',wide=false,controlLabel=label.toLowerCase()}) {
  const [visible,setVisible]=useState(false);
  return <div className={'settings-password-field'+(wide?' settings-wide':'')}>
    <label htmlFor={id}>{label}</label>
    <div className="settings-password-input">
      <input id={id} type={visible?'text':'password'} value={value} onChange={onChange} autoComplete={autoComplete} required maxLength={4096} aria-invalid={Boolean(error)} aria-describedby={error?id+'-error':undefined}/>
      <button type="button" aria-label={(visible?'Hide ':'Show ')+controlLabel} aria-controls={id} aria-pressed={visible} onClick={()=>setVisible(current=>!current)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>{visible&&<path d="m3 3 18 18"/>}</svg>
      </button>
    </div>
    {error&&<small className="settings-field-error" id={id+'-error'} role="alert">{error}</small>}
  </div>;
}
