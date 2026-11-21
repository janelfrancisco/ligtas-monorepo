import RefreshButton from '../Components/RefreshButton';
import { useEffect, useMemo, useState } from 'react'
import '../Components/Notification_Window.css'
import { filterNotifications } from '../Functions/Notification_Window.js'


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

export default function Notification_Window({ onClose, inbox, onNotificationClick }) {
  const [activeTab, setActiveTab] = useState('all')
  const { notifications, unreadCount, loading, error, saving, refresh, markRead, markAllRead, loadMore, hasMore } = inbox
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

  return <div className="notification-window-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
    <aside className="notification-window" role="dialog" aria-modal="true" aria-label="All notifications" onMouseDown={event => event.stopPropagation()}>
      <header className="notification-window__header">
        <span><b>Notifications</b><small>{unreadCount === null ? 'Unread count unavailable' : unreadCount + ' unread'}</small></span>
        <div><button type="button" className="notification-window__mark-read" disabled={saving || !unreadCount} onClick={markAllRead}><CheckIcon />Mark all read</button><button type="button" className="notification-window__close" onClick={onClose} aria-label="Close notifications"><CloseIcon /></button></div>
      </header>
      <nav className="notification-window__tabs" aria-label="Notification filters">
        {tabs.map(([value, label]) => <button key={value} type="button" className={activeTab === value ? 'active' : ''} onClick={() => setActiveTab(value)}>{label}</button>)}
      </nav>
      <div className="notification-window__list"><RefreshButton label="Refresh notifications" loading={loading} onClick={refresh} />{error && <p role="alert" className="data-error">{error}</p>}
        {displayedNotifications.map(notification => <button type="button" className={notification.unread ? 'unread' : ''} key={notification.id} disabled={saving} onClick={() => onNotificationClick ? onNotificationClick(notification) : markRead(notification.id)}>
          <ItemIcon type={notification.type} />
          <span className="notification-window__message"><b>{notification.title}</b><p>{notification.description}</p><small>{notification.time}</small></span>
          {notification.unread && <i aria-label="Unread" />}
        </button>)}
        {!loading && !error && !displayedNotifications.length && <p className="notification-window__empty">{hasMore ? 'No matching notifications in the loaded items.' : 'No notifications in this category.'}</p>}
      </div>
      <footer>Showing the latest {notifications.length} notifications &bull; Click to mark as read {hasMore && <button type="button" disabled={loading || saving} onClick={loadMore}>Load older notifications</button>}</footer>
    </aside>
  </div>
}
