import { cloneElement, useEffect, useRef, useState } from 'react'
import '../Components/Notification.css'
import Notification_Window from './Notification_Window.jsx'
import { isEscapeKey, isOutsideElement } from '../Functions/Notification.js'
import { useDatabaseResource } from '../data/useDatabaseResource.js'

const notificationPreview = [
  ['New Flood Report', 'Juan Dela Cruz submitted a critical flood report', '5 minutes ago', true],
  ['Alert Sent Successfully', 'Critical flood warning sent to 1,240 residents', '30 minutes ago', true],
  ['Evacuation Center Full', 'Longos Barangay Hall has reached maximum capacity', '1 hour ago', false],
  ['Water Level Rising', 'Barangay San Juan water level at 4.2m', '2 hours ago', false],
]

export default function Notification({ children }) {
 const [isOpen, setIsOpen] = useState(false)
  const [isWindowOpen, setIsWindowOpen] = useState(false)
 const rootRef = useRef(null)
 const { data: notifications } = useDatabaseResource('notifications/preview', notificationPreview)
 const unreadCount = notifications.filter(([, , , isUnread]) => isUnread).length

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

  const trigger = cloneElement(children, {
    onClick: event => {
      children.props.onClick?.(event)
      if (!event.defaultPrevented) setIsOpen(open => !open)
    },
    'aria-haspopup': 'dialog',
    'aria-expanded': isOpen,
  })

  return <div className="notification-overlay" ref={rootRef}>
    {trigger}
    {isOpen && <section className="notification-overlay__panel" aria-label="Notifications">
      <header className="notification-overlay__heading"><b>Notifications</b><span>{unreadCount} unread</span></header>
      <div className="notification-overlay__list">
        {notifications.map(([title, description, time, isUnread]) => <article className={isUnread ? 'unread' : ''} key={title}>
          <i aria-hidden="true" />
          <div><b>{title}</b><p>{description}</p><small>{time}</small></div>
        </article>)}
      </div>
      <button type="button" className="notification-overlay__all" onClick={() => { setIsOpen(false); setIsWindowOpen(true) }}>View all notifications</button>
    </section>}
    {isWindowOpen && <Notification_Window onClose={() => setIsWindowOpen(false)} />}
  </div>
}
