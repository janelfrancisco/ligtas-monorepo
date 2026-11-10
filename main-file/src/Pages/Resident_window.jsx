import React, { useEffect } from 'react'
import '../Components/Resident_window.css'
import userAvatar from '../Components/Assets/user.png'
import { residentInitials } from '../Functions/Resident_window.js'
import AccountIdValue from '../Components/AccountIdValue.jsx'
import '../Components/AccountIdValue.css'

const CloseIcon = () => <svg viewBox="0 0 24 24"><path d="m7 7 10 10M17 7 7 17" /></svg>
const PinIcon = () => <svg viewBox="0 0 24 24"><path d="M12 21s6-5.3 6-11A6 6 0 0 0 6 10c0 5.7 6 11 6 11Z" /><circle cx="12" cy="10" r="2" /></svg>
const CalendarIcon = () => <svg viewBox="0 0 24 24"><rect x="4" y="5.5" width="16" height="14" rx="2" /><path d="M8 3.5v4M16 3.5v4M4 10h16" /></svg>
const ClockIcon = () => <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" /><path d="M12 7v5l3 2" /></svg>
const MailIcon = () => <svg viewBox="0 0 24 24"><rect x="3.5" y="5.5" width="17" height="13" rx="2" /><path d="m4 7 8 6 8-6" /></svg>

export default function Resident_window({ person, onClose }) {
  useEffect(() => {
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = originalOverflow }
  }, [])

  return <div className="rw-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
    <section className="rw-window" role="dialog" aria-modal="true" aria-labelledby="rw-title" onMouseDown={event => event.stopPropagation()}>
      <button className="rw-close" type="button" onClick={onClose} aria-label="Close window"><CloseIcon /></button>
      <h2 id="rw-title">User Details</h2>
      <div className="rw-person-head"><span className={'rw-avatar ' + person.avatar}><img src={userAvatar} alt="" /><b>{residentInitials(person.name)}</b></span><div><h3 data-no-translate>{person.name}</h3><p data-no-translate>{person.email}</p><span className="rw-role">Resident</span><span className={'rw-status ' + person.status.toLowerCase()}>{person.status}</span></div></div>
      <div className="rw-readonly">Read-only. Resident accounts are managed in the mobile app.</div>
      <div className="rw-details"><p><PinIcon /><span>Barangay<b data-no-translate>{person.location}</b></span></p><p><CalendarIcon /><span>Joined<b data-no-translate>{person.joined}</b></span></p><p><ClockIcon /><span>Last Active<b data-no-translate>{person.lastActive}</b></span></p><p><ClockIcon /><span>Last Login<b data-no-translate>{person.lastLogin}</b></span></p><p><MailIcon /><span>Email<b data-no-translate>{person.email}</b></span></p><p><MailIcon /><span>Phone<b>{person.phone ? <span data-no-translate>{person.phone}</span> : 'Not recorded'}</b></span></p><p><PinIcon /><span>Display ID<b className="rw-account-id">{person.displayId ? <span data-no-translate>{person.displayId}</span> : 'Not recorded'}</b></span></p><p><PinIcon /><span>Account ID<b className="rw-account-id"><AccountIdValue id={person.id} /></b></span></p></div>
      <div className="rw-actions"><button type="button" onClick={onClose}>Close</button></div>
    </section>
  </div>
}
