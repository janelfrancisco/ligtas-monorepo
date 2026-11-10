export const isEscapeKey = (event) => event.key === 'Escape';

export function formatJoinedDate(value) {
  if (value === null || value === undefined || value === '') return 'Not recorded';

  let date;
  try {
    if (value instanceof Date) {
      date = value;
    } else if (value && typeof value.toDate === 'function') {
      date = value.toDate();
    } else if (value && typeof value.toMillis === 'function') {
      date = new Date(value.toMillis());
    } else if (value && typeof value === 'object' && Number.isFinite(value.seconds)) {
      const milliseconds = value.seconds * 1000 + (Number.isFinite(value.nanoseconds) ? value.nanoseconds / 1e6 : 0);
      date = new Date(milliseconds);
    } else if (typeof value === 'string' || typeof value === 'number') {
      date = new Date(value);
    }
  } catch {
    return 'Not recorded';
  }

  return date instanceof Date && Number.isFinite(date.getTime())
    ? date.toLocaleDateString()
    : 'Not recorded';
}

export function ProfileWindowIcon({ type }) {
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
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true">{shapes[type]}</svg>;
}
