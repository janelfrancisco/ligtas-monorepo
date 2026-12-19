export const countUnreadNotifications = (notifications) => notifications.filter((notification) => notification.unread).length;
export const filterNotifications = (notifications, activeTab) => notifications.filter((notification) => (
  activeTab === 'all' || (activeTab === 'unread' ? notification.unread : notification.type === activeTab)
));
export const markAllNotificationsRead = (notifications) => notifications.map((notification) => ({ ...notification, unread: false }));
export const markNotificationRead = (notifications, id) => notifications.map((notification) => (
  notification.id === id ? { ...notification, unread: false } : notification
));
export const isEscapeKey = (event) => event.key === 'Escape';

export function NotificationItemIcon({ type }) {
  const icon = type === 'reports'
    ? <><path d="M8 4.5h6l3 3V19H8Z" /><path d="M14 4.5v3h3M10.5 11h4M10.5 14h4" /></>
    : type === 'alerts'
      ? <><path d="m12 4 8 15H4L12 4Z" /><path d="M12 9v4M12 16.2v.1" /></>
      : <><circle cx="12" cy="12" r="7" /><path d="M12 10v4M12 7.6v.1" /></>;
  return <span className={'notification-window__item-icon ' + type}><svg viewBox="0 0 24 24" aria-hidden="true">{icon}</svg></span>;
}
export const NotificationCheckIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 3.2 3.2L14 9.4M12 12l3.2 3.2L21 9.4" /></svg>;
export const NotificationCloseIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" /></svg>;
