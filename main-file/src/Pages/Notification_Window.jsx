import { useEffect, useMemo, useState } from 'react'
import '../Components/Notification_Window.css'
import { countUnreadNotifications, filterNotifications, markAllNotificationsRead, markNotificationRead } from '../Functions/Notification_Window.js'
import { useDatabaseResource } from '../data/useDatabaseResource.js'

const initialNotifications = [
  { id: 1, type: 'reports', title: 'New Flood Report', description: 'Juan Dela Cruz submitted a critical flood report for Barangay San Juan, 1.5m water depth.', time: '5 minutes ago', unread: true },
  { id: 2, type: 'alerts', title: 'Alert Sent Successfully', description: 'Critical flood warning sent to 1,240 residents across 5 barangays.', time: '30 minutes ago', unread: true },
  { id: 3, type: 'system', title: 'Evacuation Center Full', description: 'Longos Barangay Hall has reached maximum capacity (150/150).', time: '1 hour ago', unread: false },
  { id: 4, type: 'alerts', title: 'Water Level Rising', description: 'Barangay San Juan water level at 4.2m and still rising. Immediate action recommended.', time: '2 hours ago', unread: false },
  { id: 5, type: 'reports', title: 'New Road Condition Report', description: 'Carlos Martinez reported Balagtas-Guiguinto Road as completely blocked by fallen debris.', time: '3 hours ago', unread: false },
  { id: 6, type: 'system', title: 'Evacuation Center Registered', description: 'Borol 1st Covered Court has been registered as a new evacuation center (200 capacity).', time: '4 hours ago', unread: false },
  { id: 7, type: 'alerts', title: 'Weather Advisory Issued', description: 'Heavy rainfall expected in the next 6 hours. All barangays on standby.', time: '5 hours ago', unread: false },
  { id: 8, type: 'system', title: 'New User Registered', description: 'Lita Reyes has been added as Emergency Responder for Barangay Borol 1st.', time: 'Yesterday', unread: false },
  { id: 9, type: 'system', title: 'System Backup Completed', description: 'Daily system backup completed successfully. All data secured.', time: '2 days ago', unread: false },
  { id: 10, type: 'alerts', title: 'Road Closure Updated', description: 'San Juan Bridge closure status has been updated for all responders.', time: '2 days ago', unread: false },
  { id: 11, type: 'reports', title: 'Flood Report Verified', description: 'A submitted flood report for Barangay Wawa was verified by the response team.', time: '3 days ago', unread: false },
  { id: 12, type: 'alerts', title: 'Rainfall Advisory Updated', description: 'The rainfall advisory was updated with the latest weather forecast.', time: '3 days ago', unread: false },
]

const tabs = [['all', 'All'], ['unread', 'Unread'], ['alerts', 'Alerts'], ['reports', 'Reports'], ['system', 'System']]

const ItemIcon = ({ type }) => {
  const icon = type === 'reports'
    ? <><path d="M8 4.5h6l3 3V19H8Z" /><path d="M14 4.5v3h3M10.5 11h4M10.5 14h4" /></>
    : type === 'alerts'
      ? <><path d="m12 4 8 15H4L12 4Z" /><path d="M12 9v4M12 16.2v.1" /></>
      : <><circle cx="12" cy="12" r="7" /><path d="M12 10v4M12 7.6v.1" /></>
  return <span className={'notification-window__item-icon ' + type}><svg viewBox="0 0 24 24" aria-hidden="true">{icon}</svg></span>
}

const CheckIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 3.2 3.2L14 9.4M12 12l3.2 3.2L21 9.4" /></svg>
const CloseIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" /></svg>

export default function Notification_Window({ onClose }) {
  const [activeTab, setActiveTab] = useState('all')
  const { data: notifications, setData: setNotifications, request: saveNotification } = useDatabaseResource('notifications', initialNotifications)
  const unreadCount = countUnreadNotifications(notifications)
  const displayedNotifications = useMemo(() => filterNotifications(notifications, activeTab), [activeTab, notifications])

  useEffect(() => {
    const closeOnEscape = event => {
      if (event.key === 'Escape') onClose()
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

  const markAllRead = async () => {
    await saveNotification('/read-all', { method: 'PATCH' })
    setNotifications(markAllNotificationsRead)
  }
  const markRead = async id => {
    await saveNotification('/' + encodeURIComponent(id), { method: 'PATCH', body: { unread: false } })
    setNotifications((items) => markNotificationRead(items, id))
  }

  return <div className="notification-window-backdrop" onMouseDown={onClose}>
    <aside className="notification-window" role="dialog" aria-modal="true" aria-label="All notifications" onMouseDown={event => event.stopPropagation()}>
      <header className="notification-window__header">
        <span><b>Notifications</b><small>{unreadCount} unread</small></span>
        <div><button type="button" className="notification-window__mark-read" onClick={markAllRead}><CheckIcon />Mark all read</button><button type="button" className="notification-window__close" onClick={onClose} aria-label="Close notifications"><CloseIcon /></button></div>
      </header>
      <nav className="notification-window__tabs" aria-label="Notification filters">
        {tabs.map(([value, label]) => <button key={value} type="button" className={activeTab === value ? 'active' : ''} onClick={() => setActiveTab(value)}>{label}</button>)}
      </nav>
      <div className="notification-window__list">
        {displayedNotifications.map(notification => <button type="button" className={notification.unread ? 'unread' : ''} key={notification.id} onClick={() => markRead(notification.id)}>
          <ItemIcon type={notification.type} />
          <span className="notification-window__message"><b>{notification.title}</b><p>{notification.description}</p><small>{notification.time}</small></span>
          {notification.unread && <i aria-label="Unread" />}
        </button>)}
        {!displayedNotifications.length && <p className="notification-window__empty">No notifications in this category.</p>}
      </div>
      <footer>Showing {notifications.length} notifications &bull; Click to mark as read</footer>
    </aside>
  </div>
}
