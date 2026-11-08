import { Children, cloneElement, isValidElement, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import '../Components/Profile_Overlay.css'
import user from '../Components/Assets/user.png'
import Profile_Window from './Profile_Window.jsx'
import { isEscapeKey, isOutsideElement } from '../Functions/Profile_Overlay.js'
import { useDatabaseResource } from '../data/useDatabaseResource.js'
import { getSessionUser } from '../api/client.js'
import { formatBarangay } from '../data/barangays.js'
import { loadProfile } from '../data/profileResource.js'

const roleLabels = { SUPER_ADMIN: 'Super Admin', LGU_ADMIN: 'LGU Admin', BARANGAY_OFFICIAL: 'Barangay Official', RESIDENT: 'Resident' }

const ProfileIcon = ({ name }) => {
  const paths = {
    mail: <><rect x="3.5" y="5.5" width="17" height="13" rx="1.8" /><path d="m4.5 7 7.5 5.5L19.5 7" /></>,
    phone: <path d="M7.1 3.8 5.2 5.2c-1 1 1.7 6.4 5.1 9.8s8.8 6.1 9.8 5.1l1.5-1.8-3.1-2.5-1.9 1.3c-1.2-.4-3-1.7-4.5-3.2s-2.8-3.3-3.2-4.5l1.3-1.9-2.6-3.2Z" />,
    shield: <path d="m12 3.5 6.5 2.7v4.5c0 4-2.5 7.5-6.5 9.4-4-1.9-6.5-5.4-6.5-9.4V6.2L12 3.5Z" />,
    person: <><circle cx="12" cy="8" r="3" /><path d="M5.8 19c.4-3.4 2.7-5.3 6.2-5.3s5.8 1.9 6.2 5.3" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19 12 1.7-1-1.7-3-1.9.6a7 7 0 0 0-1.7-1L15.1 5h-3.4l-.4 2.6a7 7 0 0 0-1.7 1L7.7 8l-1.7 3 1.7 1a7 7 0 0 0 0 2l-1.7 1 1.7 3 1.9-.6a7 7 0 0 0 1.7 1l.4 2.6h3.4l.4-2.6a7 7 0 0 0 1.7-1l1.9.6 1.7-3-1.7-1a7 7 0 0 0 0-2Z" /></>,
    logout: <><path d="M10.5 4.5H5.8A1.8 1.8 0 0 0 4 6.3v11.4a1.8 1.8 0 0 0 1.8 1.8h4.7" /><path d="M13.5 8.2 17.3 12l-3.8 3.8M8.8 12h8.1" /></>,
  }

  return <svg className="profile-overlay__icon" viewBox="0 0 24 24" aria-hidden="true">{paths[name]}</svg>
}

export default function Profile_Overlay({ children, onLogout }) {
 const navigate = useNavigate()
 const [isOpen, setIsOpen] = useState(false)
  const [isWindowOpen, setIsWindowOpen] = useState(false)
 const rootRef = useRef(null)
 const profilePlaceholder = useMemo(() => {
   const sessionUser = getSessionUser() || {}
   return { ...sessionUser, name: sessionUser.name || 'Account', role: sessionUser.role || '', email: sessionUser.email || '', phone: sessionUser.phone || '' }
 }, [])
 const { data: storedProfile, loading, error, setData } = useDatabaseResource('profile', profilePlaceholder, loadProfile)
 const profile = { ...profilePlaceholder, ...(storedProfile || {}) }
 const roleLabel = roleLabels[profile.role] || String(profile.role || '')
 const barangay = profile.barangayId ? formatBarangay(profile.barangayId) : ''
 const photoURL = profile.photoURL || profile.photoUrl || user
 const contactFallback = value => value || 'Not provided'

  useEffect(() => {
    const updateProfile = event => {
      if (event.detail) setData(current => ({ ...current, ...event.detail }))
    }
    window.addEventListener('ligtas:profile-updated', updateProfile)
    return () => window.removeEventListener('ligtas:profile-updated', updateProfile)
  }, [setData])

  useEffect(() => {
    if (!isOpen) return undefined

    const closeOnOutsideInteraction = event => {
      if (isOutsideElement(rootRef.current, event.target)) setIsOpen(false)
    }
    const closeOnEscape = event => {
      if (isEscapeKey(event)) setIsOpen(false)
    }

    document.addEventListener('mousedown', closeOnOutsideInteraction)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideInteraction)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [isOpen])

 const runAction = action => {
   setIsOpen(false)
   action?.()
 }

  const openProfileWindow = () => {
    setIsOpen(false)
    setIsWindowOpen(true)
  }

  return <div className="profile-overlay" ref={rootRef}>
    <button
      type="button"
      className="profile-overlay__trigger"
      onClick={() => setIsOpen(open => !open)}
      aria-label="Open user profile menu"
      aria-haspopup="dialog"
      aria-expanded={isOpen}
    >
      {Children.map(children, child => {
        if (!isValidElement(child)) return child
        if (child.type === 'span') return cloneElement(child, {}, <><b data-no-translate>{loading && !profile.name ? 'Loading…' : profile.name || 'Account'}</b><small>{roleLabel || 'Role not set'}</small></>)
        if (child.type === 'img') return cloneElement(child, { src: photoURL, alt: profile.name || 'Profile picture' })
        return child
      })}
    </button>
    {isOpen && <section className="profile-overlay__panel" aria-label="Admin User profile menu">
      <div className="profile-overlay__details">
        {error && <p role="alert">Unable to load profile. Please refresh.</p>}
        <div className="profile-overlay__identity">
          <img src={photoURL} alt={profile.name || 'Profile picture'} />
          <span><b data-no-translate>{profile.name || 'Name not set'}</b><small>{roleLabel || 'Role not set'}</small></span>
        </div>
        <div className="profile-overlay__contact-list">
          <p><ProfileIcon name="mail" /><span>{profile.email ? <span data-no-translate>{profile.email}</span> : contactFallback(profile.email)}</span></p>
          <p><ProfileIcon name="phone" /><span>{profile.phone ? <span data-no-translate>{profile.phone}</span> : contactFallback(profile.phone)}</span></p>
          <p><ProfileIcon name="shield" /><span>{barangay ? <span data-no-translate>{barangay}</span> : (profile.role === 'SUPER_ADMIN' ? 'Municipality-wide' : 'No barangay assignment')}</span></p>
        </div>
      </div>
      <div className="profile-overlay__actions">
        <button type="button" onClick={openProfileWindow}><ProfileIcon name="person" />View Full Profile</button>
        <button type="button" onClick={() => runAction(() => navigate('/Settings'))}><ProfileIcon name="settings" />Settings</button>
        <button type="button" className="profile-overlay__logout" onClick={() => runAction(onLogout)}><ProfileIcon name="logout" />Logout</button>
      </div>
    </section>}
    {isWindowOpen && <Profile_Window onClose={() => setIsWindowOpen(false)} profile={{ ...profile, role: roleLabel, barangayName: barangay, location: barangay, department: profile.department || barangay || (profile.role === 'SUPER_ADMIN' ? 'Municipality-wide' : ''), status: profile.disabled ? 'Inactive' : 'Active', photoURL }} />}
  </div>
}
