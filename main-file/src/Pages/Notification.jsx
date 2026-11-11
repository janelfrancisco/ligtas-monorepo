import { Children, cloneElement, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import '../Components/Notification.css'
import NotificationWindow from './Notification_Window.jsx'
import { isEscapeKey, isOutsideElement } from '../Functions/Notification.js'
import { useNotificationInbox } from '../data/useNotificationInbox.js'
import { reportDisplayId } from '../data/reportDisplayId.js'

export default function Notification({ children }) {
  const navigate = useNavigate()
  const [isOpen, setIsOpen] = useState(false)
  const [isWindowOpen, setIsWindowOpen] = useState(false)
  const rootRef = useRef(null)
  const inbox = useNotificationInbox()
  const { notifications, unreadCount, loading, error, saving, refresh, markAllRead } = inbox
  const openNotification = async item => {
    if (item.unread) await inbox.markRead(item.id)
    setIsOpen(false)
    setIsWindowOpen(false)
    const allowedPaths = ['/Reports_Management', '/Alerts_Management', '/Evacuation_Centers', '/Settings']
    if (!allowedPaths.includes(item.targetPath)) return
    const search = item.type === 'reports' || item.kind === 'report'
      ? reportDisplayId(item.displayId) || item.displayId || item.targetId
      : item.displayId || item.targetId
    navigate(search ? `${item.targetPath}?search=${encodeURIComponent(search)}` : item.targetPath)
  }
  useEffect(() => {
    if (!isOpen) return
    const outside = event => { if (isOutsideElement(rootRef.current,event.target)) setIsOpen(false) }
    const escape = event => { if (isEscapeKey(event)) setIsOpen(false) }
    document.addEventListener('mousedown',outside)
    document.addEventListener('keydown',escape)
    return () => { document.removeEventListener('mousedown',outside);document.removeEventListener('keydown',escape) }
  },[isOpen])
  const label = unreadCount === null ? (error ? 'Notifications unavailable' : 'Loading notifications') : `${unreadCount} unread notifications`
  // Replace the legacy hard-coded badge in every page header while retaining its icon.
  const icon = Children.toArray(children.props.children).filter(child => child.type !== 'i' && child.type !== 'b')
  const trigger = cloneElement(children, {
    onClick:event => { children.props.onClick?.(event); if (!event.defaultPrevented) {setIsOpen(open => !open); if (!isOpen) refresh()} },
    'aria-label':label, 'aria-haspopup':'dialog', 'aria-expanded':isOpen,
  }, ...icon, unreadCount > 0 ? <span key="badge" className="notification-unread-badge" aria-hidden="true">{unreadCount > 99 ? '99+' : unreadCount}</span> : null,
    error ? <span key="error" className="notification-unavailable" aria-hidden="true">!</span> : null)
  return <div className="notification-overlay" ref={rootRef}>
    {trigger}
    {isOpen && <section className="notification-overlay__panel" role="dialog" aria-label="Notifications">
      <header className="notification-overlay__heading"><b>Notifications</b><button type="button" className="notification-overlay__mark-read" disabled={loading || saving || !unreadCount} onClick={markAllRead}>Mark as read</button></header>
      {loading && <p role="status">Updating notifications…</p>}
      {error && <p role="alert">Could not load notifications. <button onClick={refresh}>Retry</button></p>}
      <div className="notification-overlay__list">
        {!loading && !error && !notifications.length && <p className="notification-empty">No notifications for your account.</p>}
        {notifications.slice(0,4).map(item => <button type="button" className={item.unread ? 'unread' : ''} key={item.id} disabled={saving} onClick={() => openNotification(item)}><i aria-hidden="true"/><span><b>{item.title}</b><p>{item.description}</p><small>{item.time}</small></span></button>)}
      </div>
      <button type="button" className="notification-overlay__all" onClick={() => {setIsOpen(false);setIsWindowOpen(true);refresh()}}>View all notifications</button>
    </section>}
    {isWindowOpen && <NotificationWindow inbox={inbox} onClose={() => setIsWindowOpen(false)} onNotificationClick={openNotification} />}
  </div>
}
