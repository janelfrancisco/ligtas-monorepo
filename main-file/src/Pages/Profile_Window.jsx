import { createPortal } from 'react-dom'
import { useEffect } from 'react'
import '../Components/Profile_Window.css'
import user from '../Components/Assets/user.png'
import { isEscapeKey } from '../Functions/Profile_Window.js'

const Icon = ({ type }) => {
  const shapes = {
    shield: <path d="m12 3.5 6.5 2.7v4.5c0 4-2.5 7.5-6.5 9.4-4-1.9-6.5-5.4-6.5-9.4V6.2L12 3.5Z" />,
    department: <><path d="m12 3.8 6.5 3.7v7L12 18.2l-6.5-3.7v-7L12 3.8Z" /><path d="m9.5 10.4 2.5 1.4 2.5-1.4M12 11.8v3.1" /></>,
    role: <><circle cx="12" cy="8.5" r="2.6" /><path d="M6.8 18c.4-3 2.4-4.7 5.2-4.7s4.8 1.7 5.2 4.7" /></>,
    calendar: <><rect x="5" y="6.2" width="14" height="12.3" rx="1.5" /><path d="M8.3 4.5v3.2M15.7 4.5v3.2M5 10h14" /></>,
    mail: <><rect x="4.5" y="6.3" width="15" height="11.4" rx="1.6" /><path d="m5.5 7.7 6.5 4.8 6.5-4.8" /></>,
    phone: <path d="M7.2 4.3 5.5 5.6c-1.1 1.1 1.7 6.5 5 9.8 3.3 3.3 8.7 6.1 9.8 5l1.3-1.7-3-2.4-1.8 1.2c-1.2-.4-2.9-1.6-4.4-3.1s-2.7-3.2-3.1-4.4l1.2-1.8-2.4-3Z" />,
    location: <><path d="M12 20s5-4.7 5-9a5 5 0 1 0-10 0c0 4.3 5 9 5 9Z" /><circle cx="12" cy="11" r="1.6" /></>,
    alert: <><path d="m12 4 8 15H4L12 4Z" /><path d="M12 9v4M12 16.3v.1" /></>,
    approved: <><circle cx="12" cy="12" r="7" /><path d="m8.8 12 2.1 2.1 4.4-4.4" /></>,
    center: <><path d="M5 19V8.5h14V19M8 8.5V5h8v3.5M8.5 12h1M12 12h1M15.5 12h1M8.5 15h1M12 15h1M15.5 15h1" /></>,
    user: <><circle cx="10" cy="9" r="2.5" /><path d="M4.8 18c.4-3 2.3-4.8 5.2-4.8s4.8 1.8 5.2 4.8M16.5 8a2.2 2.2 0 0 1 0 4.4" /></>,
    file: <><path d="M7 4.5h7l3 3V19H7Z" /><path d="M14 4.5v3h3M10 12h4m-4 3h4" /></>,
    close: <path d="m7 7 10 10M17 7 7 17" />,
  }
  return <svg viewBox="0 0 24 24" aria-hidden="true">{shapes[type]}</svg>
}

export default function Profile_Window({ onClose, profile = {} }) {
  const profileDetails = {
    name: '', role: '', status: '', email: '', phone: '',
    location: '', department: '', joined: '', photoURL: '', photoUrl: '', barangayName: '',
    ...profile,
  }
  const activities = Array.isArray(profile.activities) ? profile.activities : []
  const display = value => value || '—'
  useEffect(() => {
    const closeOnEscape = event => {
      if (isEscapeKey(event)) onClose()
    }
    const previousBodyOverflow = document.body.style.overflow
    const previousDocumentOverflow = document.documentElement.style.overflow

    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousBodyOverflow
      document.documentElement.style.overflow = previousDocumentOverflow
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [onClose])

  return createPortal(<div className="profile-window-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
    <aside className="profile-window" role="dialog" aria-modal="true" aria-label={profileDetails.name + ' profile'} onMouseDown={event => event.stopPropagation()}>
      <header className="profile-window__hero">
        <div className="profile-window__eyebrow"><Icon type="shield" />ADMIN PROFILE</div>
        <button type="button" className="profile-window__close" onClick={onClose} aria-label="Close profile"><Icon type="close" /></button>
        <div className="profile-window__person"><span className="profile-window__avatar"><img src={profileDetails.photoURL || profileDetails.photoUrl || user} alt={profileDetails.name || 'Profile picture'} /><i /></span><div><h2>{profileDetails.name ? <span data-no-translate>{profileDetails.name}</span> : 'Name not set'}</h2><span><em>{profileDetails.role || 'Role not set'}</em><em className="active"><i />{profileDetails.status || 'Active'}</em></span></div></div>
        <div className="profile-window__actions"><a href="/Settings" title="Edit profile and security settings">Edit Profile</a></div>
      </header>
      <main className="profile-window__body">
        <section><h3>CONTACT INFORMATION</h3><div className="profile-window__details"><article><i className="sky"><Icon type="mail" /></i><span><small>EMAIL</small><b>{profileDetails.email ? <span data-no-translate>{profileDetails.email}</span> : display(profileDetails.email)}</b></span></article><article><i className="green"><Icon type="phone" /></i><span><small>PHONE</small><b>{profileDetails.phone ? <span data-no-translate>{profileDetails.phone}</span> : display(profileDetails.phone)}</b></span></article><article><i className="rose"><Icon type="location" /></i><span><small>BARANGAY</small><b>{profileDetails.barangayName || profileDetails.location ? <span data-no-translate>{profileDetails.barangayName || profileDetails.location}</span> : display(profileDetails.role === 'SUPER_ADMIN' ? 'Municipality-wide' : 'No barangay assignment')}</b></span></article></div></section>
        <section><h3>WORK INFORMATION</h3><div className="profile-window__details"><article><i className="purple"><Icon type="department" /></i><span><small>DEPARTMENT</small><b>{profileDetails.department ? <span data-no-translate>{profileDetails.department}</span> : display(profileDetails.department)}</b></span></article><article><i className="blue"><Icon type="role" /></i><span><small>ROLE</small><b>{display(profileDetails.role)}</b></span></article><article><i className="amber"><Icon type="calendar" /></i><span><small>JOINED</small><b data-no-translate>{display(profileDetails.createdAt ? new Date(profileDetails.createdAt).toLocaleDateString() : '')}</b></span></article></div></section>
        <section className="profile-window__activity"><h3>RECENT ACTIVITY</h3><div>{activities.length ? activities.map(([type, title, description, time]) => <article key={title}><i className={type}><Icon type={type} /></i><span><b>{title}</b><p>{description}</p></span><time>{time}</time></article>) : <p>No recent account activity is available.</p>}</div></section>
      </main>
    </aside>
  </div>, document.body)
}
