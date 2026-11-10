import React, { useEffect, useRef, useState } from 'react'
import '../Components/UserDetail_Window.css'
import userAvatar from '../Components/Assets/user.png'
import { getUserInitials } from '../Functions/UserDetail_Window.js'
import { barangayOptions } from '../data/barangays.js'
import { compressProfileImage } from '../data/profileImage.js'
import AccountIdValue from '../Components/AccountIdValue.jsx'
import '../Components/AccountIdValue.css'

const CloseIcon = () => <svg viewBox="0 0 24 24"><path d="m7 7 10 10M17 7 7 17" /></svg>
const PinIcon = () => <svg viewBox="0 0 24 24"><path d="M12 21s6-5.3 6-11A6 6 0 0 0 6 10c0 5.7 6 11 6 11Z" /><circle cx="12" cy="10" r="2" /></svg>
const CalendarIcon = () => <svg viewBox="0 0 24 24"><rect x="4" y="5.5" width="16" height="14" rx="2" /><path d="M8 3.5v4M16 3.5v4M4 10h16" /></svg>
const ClockIcon = () => <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" /><path d="M12 7v5l3 2" /></svg>
const MailIcon = () => <svg viewBox="0 0 24 24"><rect x="3.5" y="5.5" width="17" height="13" rx="2" /><path d="m4 7 8 6 8-6" /></svg>
const TrashIcon = () => <svg viewBox="0 0 24 24"><path d="M5.5 7.5h13M9 7.5V5.7h6v1.8M7.5 7.5l.7 11h7.6l.7-11M10 11v4M14 11v4" /></svg>

const Avatar = ({ person }) => <span className={'udw-avatar ' + person.avatar}>{person.photoURL ? <img src={person.photoURL} alt={person.name || 'Profile'} /> : <><img src={userAvatar} alt="" /><b>{getUserInitials(person.name)}</b></>}</span>

const roleLabels = { SUPER_ADMIN: 'Super Admin', LGU_ADMIN: 'LGU Admin', BARANGAY_OFFICIAL: 'Barangay Official' }

export default function UserDetail_Window({ mode, person, onClose, onModeChange, onSave, onDelete, onPasswordReset, canManage = false, currentUserId }) {
  const [form, setForm] = useState(person)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [resetMessage, setResetMessage] = useState('')
  const [photoBusy, setPhotoBusy] = useState(false)
  const photoInput = useRef(null)
  const perform = async action => { setSaving(true); setError(null); try { await action() } catch (error) { setError(error.message) } finally { setSaving(false) } }
  useEffect(() => {
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = originalOverflow }
  }, [])
  useEffect(() => { setForm(person); setError(null); setResetMessage('') }, [person])
  const setField = (field, value) => setForm(current => ({ ...current, [field]: value }))
  const submit = async event => {
    event.preventDefault()
    if (!form.name.trim()) { setError('Enter the user’s full name.'); return }
    if (!form.email.trim()) { setError('Enter the user’s email address.'); return }
    if (form.backendRole === 'BARANGAY_OFFICIAL' && !form.barangayId) { setError('Choose a barangay for this official account.'); return }
    await perform(() => onSave({ ...form, lastActive: person.lastActive, avatar: person.avatar, joined: person.joined }))
  }
  const choosePhoto = async event => {
    const [file] = event.target.files
    if (!file) return
    setPhotoBusy(true)
    try {
      const photoURL = await compressProfileImage(file)
      setField('photoURL', photoURL)
      setError(null)
    } catch (photoError) {
      setError(photoError?.message || 'Unable to process the selected image.')
      event.target.value = ''
    } finally { setPhotoBusy(false) }
  }
  const changeRole = role => setForm(current => ({ ...current, role: roleLabels[role], backendRole: role, barangayId: role === 'BARANGAY_OFFICIAL' ? current.barangayId : '' }))
  const isSelf = person.id && person.id === currentUserId

  return <div className="udw-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose() }}>
    <section className={'udw-window udw-' + mode} role="dialog" aria-modal="true" aria-labelledby="udw-title" onMouseDown={event => event.stopPropagation()}>
      {mode !== 'delete' && <button className="udw-close" type="button" onClick={onClose} aria-label="Close window"><CloseIcon /></button>}
      {error && <p className="data-error" role="alert">{error}</p>}
      {mode === 'view' && <><h2 id="udw-title">User Details</h2><div className="udw-person-head"><Avatar person={person} /><div><h3 data-no-translate>{person.name}</h3><p data-no-translate>{person.email}</p><span className="udw-role">{person.role}</span><span className={'udw-status ' + person.status.toLowerCase()}>{person.status}</span></div></div><div className="udw-details"><p><PinIcon /><span>Barangay<b data-no-translate>{person.location}</b></span></p><p><CalendarIcon /><span>Joined<b data-no-translate>{person.joined}</b></span></p><p><ClockIcon /><span>Last Active<b data-no-translate>{person.lastActive}</b></span></p><p><ClockIcon /><span>Last Login<b data-no-translate>{person.lastLogin}</b></span></p><p><MailIcon /><span>Email<b data-no-translate>{person.email}</b></span></p><p><PinIcon /><span>Display ID<b className="udw-account-id">{person.displayId ? <span data-no-translate>{person.displayId}</span> : 'Not recorded'}</b></span></p><p><PinIcon /><span>Account ID<b className="udw-account-id"><AccountIdValue id={person.id} /></b></span></p><p><MailIcon /><span>Phone<b>{person.phone ? <span data-no-translate>{person.phone}</span> : 'Not recorded'}</b></span></p></div>{resetMessage && <p className="udw-reset-message" role="status">{resetMessage}</p>}<div className="udw-actions"><button type="button" onClick={onClose}>Close</button>{canManage && !isSelf && <button type="button" disabled={saving} onClick={() => perform(async () => { await onPasswordReset?.(person); setResetMessage('Password reset instructions were sent to this account’s email address.') })}>{saving ? 'Sending…' : 'Send Password Reset'}</button>}{canManage && <button type="button" className="primary" onClick={() => onModeChange('edit')}>Edit User</button>}</div></>}
      {mode === 'edit' && canManage && <>
        <h2 id="udw-title">Edit User</h2>
        <p>Update account details and access.</p>
        <form onSubmit={submit}>
          <div className="udw-edit-avatar">
            <Avatar person={form} />
            <input ref={photoInput} className="udw-file-input" type="file" accept="image/*" onChange={choosePhoto} />
            <button type="button" disabled={photoBusy || saving} onClick={() => photoInput.current?.click()}>{photoBusy ? 'Processing…' : 'Change profile picture'}</button>
          </div>
          <div className="udw-form-grid">
            <label>Full name<input required value={form.name || ''} onChange={event => setField('name', event.target.value)} /></label>
            <label>Email address<input type="email" aria-label="Email address" value={form.email || ''} readOnly aria-describedby="udw-email-help" /><small id="udw-email-help">The account holder must verify email changes in Settings.</small></label>
            <label>Phone number<input type="tel" value={form.phone === 'Not recorded' ? '' : form.phone || ''} onChange={event => setField('phone', event.target.value)} /></label>
            <label>Role{isSelf ? <input readOnly value={person.role} /> : <select value={form.backendRole} onChange={event => changeRole(event.target.value)}><option value="SUPER_ADMIN">Super Admin</option><option value="LGU_ADMIN">LGU Admin</option><option value="BARANGAY_OFFICIAL">Barangay Official</option></select>}</label>
            <label>Account status{isSelf ? <input readOnly value={person.status} /> : <select value={form.status} onChange={event => setField('status', event.target.value)}><option>Active</option><option>Inactive</option></select>}</label>
          </div>
          <label className="udw-location">Barangay{form.backendRole === 'BARANGAY_OFFICIAL' ? <select required value={form.barangayId || ''} onChange={event => setField('barangayId', event.target.value)}><option value="">Select barangay</option>{barangayOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : <select value={form.barangayId || ''} onChange={event => setField('barangayId', event.target.value)}><option value="">No barangay assignment</option>{barangayOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select>}</label>
          <details className="udw-edit-meta"><summary>Account reference</summary><span data-no-translate>{person.id || 'Not recorded'}</span></details>
          <div className="udw-actions"><button type="button" onClick={onClose}>Cancel</button><button type="submit" disabled={saving || photoBusy} className="primary">{saving ? 'Saving…' : 'Save Changes'}</button></div>
        </form>
      </>}
      {mode === 'delete' && <><div className="udw-delete-icon"><TrashIcon /></div><h2 id="udw-title">Delete User?</h2><p className="udw-delete-copy">You are about to permanently remove <b data-no-translate>{person.name}</b> from the system. This action cannot be undone.</p><div className="udw-delete-person"><Avatar person={person} /><span><b data-no-translate>{person.name}</b><small data-no-translate>{person.email}</small></span><em>{person.role}</em></div><div className="udw-actions"><button type="button" onClick={onClose}>Cancel</button><button type="button" className="danger" disabled={saving} onClick={() => perform(onDelete)}>Yes, Delete</button></div></>}
    </section>
  </div>
}
