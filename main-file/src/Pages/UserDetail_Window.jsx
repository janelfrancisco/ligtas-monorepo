import React, { useEffect, useState } from 'react'
import '../Components/UserDetail_Window.css'
import userAvatar from '../Components/Assets/user.png'
import { getUserInitials } from '../Functions/UserDetail_Window.js'

const CloseIcon = () => <svg viewBox="0 0 24 24"><path d="m7 7 10 10M17 7 7 17" /></svg>
const PinIcon = () => <svg viewBox="0 0 24 24"><path d="M12 21s6-5.3 6-11A6 6 0 0 0 6 10c0 5.7 6 11 6 11Z" /><circle cx="12" cy="10" r="2" /></svg>
const CalendarIcon = () => <svg viewBox="0 0 24 24"><rect x="4" y="5.5" width="16" height="14" rx="2" /><path d="M8 3.5v4M16 3.5v4M4 10h16" /></svg>
const ClockIcon = () => <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" /><path d="M12 7v5l3 2" /></svg>
const MailIcon = () => <svg viewBox="0 0 24 24"><rect x="3.5" y="5.5" width="17" height="13" rx="2" /><path d="m4 7 8 6 8-6" /></svg>
const TrashIcon = () => <svg viewBox="0 0 24 24"><path d="M5.5 7.5h13M9 7.5V5.7h6v1.8M7.5 7.5l.7 11h7.6l.7-11M10 11v4M14 11v4" /></svg>

const Avatar = ({ person }) => <span className={'udw-avatar ' + person.avatar}><img src={userAvatar} alt="" /><b>{getUserInitials(person.name)}</b></span>

export default function UserDetail_Window({ mode, person, onClose, onModeChange, onSave, onDelete }) {
  const [form, setForm] = useState(person)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const perform = async action => { setSaving(true); setError(null); try { await action() } catch (error) { setError(error.message) } finally { setSaving(false) } }
  useEffect(() => {
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = originalOverflow }
  }, [])
  const setField = (field, value) => setForm(current => ({ ...current, [field]: value }))
  const submit = async event => { event.preventDefault(); await perform(() => onSave({ ...form, lastActive: person.lastActive, avatar: person.avatar, joined: person.joined })) }

  return <div className="udw-backdrop" role="presentation" onMouseDown={onClose}>
    <section className={'udw-window udw-' + mode} role="dialog" aria-modal="true" aria-labelledby="udw-title" onMouseDown={event => event.stopPropagation()}>
      {error && <p className="data-error" role="alert">{error}</p>}
      {mode !== 'delete' && <button className="udw-close" type="button" onClick={onClose} aria-label="Close window"><CloseIcon /></button>}
      {mode === 'view' && <><h2 id="udw-title">User Details</h2><div className="udw-person-head"><Avatar person={person} /><div><h3>{person.name}</h3><p>{person.email}</p><span className="udw-role">{person.role}</span><span className={'udw-status ' + person.status.toLowerCase()}>{person.status}</span></div></div><div className="udw-details"><p><PinIcon /><span>Location<b>{person.location}</b></span></p><p><CalendarIcon /><span>Joined<b>{person.joined}</b></span></p><p><ClockIcon /><span>Last Active<b>{person.lastActive}</b></span></p><p><MailIcon /><span>Email<b>{person.email}</b></span></p></div><div className="udw-actions"><button type="button" onClick={onClose}>Close</button><button type="button" className="primary" onClick={() => onModeChange('edit')}>Edit User</button></div></>}
      {mode === 'edit' && <><h2 id="udw-title">Edit User</h2><p>Name changes are supported here. Other account fields are read-only.</p><form onSubmit={submit}><div className="udw-edit-avatar"><Avatar person={person} /></div><div className="udw-form-grid"><label>Name<input value={form.name} onChange={event => setField('name', event.target.value)} /></label><label>Email<input type="email" readOnly value={form.email} onChange={event => setField('email', event.target.value)} /></label><label>Role<select disabled value={form.role} onChange={event => setField('role', event.target.value)}><option>Administrator</option><option>Responder</option></select></label><label>Status<select disabled value={form.status} onChange={event => setField('status', event.target.value)}><option>Active</option><option>Inactive</option></select></label></div><label className="udw-location">Location<input readOnly value={form.location} onChange={event => setField('location', event.target.value)} /></label><div className="udw-actions"><button type="button" onClick={onClose}>Cancel</button><button type="submit" disabled={saving} className="primary">Save Changes</button></div></form></>}
      {mode === 'delete' && <><div className="udw-delete-icon"><TrashIcon /></div><h2 id="udw-title">Delete User?</h2><p className="udw-delete-copy">You are about to permanently remove <b>{person.name}</b> from the system. This action cannot be undone.</p><div className="udw-delete-person"><Avatar person={person} /><span><b>{person.name}</b><small>{person.email}</small></span><em>{person.role}</em></div><div className="udw-actions"><button type="button" onClick={onClose}>Cancel</button><button type="button" className="danger" disabled={saving} onClick={() => perform(onDelete)}>Yes, Delete</button></div></>}
    </section>
  </div>
}
