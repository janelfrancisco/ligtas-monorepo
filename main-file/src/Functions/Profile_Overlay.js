export const isOutsideElement = (root, target) => !root?.contains(target);
export const isEscapeKey = (event) => event.key === 'Escape';

export function ProfileIcon({ name }) {
  const paths = {
    mail: <><rect x="3.5" y="5.5" width="17" height="13" rx="1.8" /><path d="m4.5 7 7.5 5.5L19.5 7" /></>,
    phone: <path d="M7.1 3.8 5.2 5.2c-1 1 1.7 6.4 5.1 9.8s8.8 6.1 9.8 5.1l1.5-1.8-3.1-2.5-1.9 1.3c-1.2-.4-3-1.7-4.5-3.2s-2.8-3.3-3.2-4.5l1.3-1.9-2.6-3.2Z" />,
    shield: <path d="m12 3.5 6.5 2.7v4.5c0 4-2.5 7.5-6.5 9.4-4-1.9-6.5-5.4-6.5-9.4V6.2L12 3.5Z" />,
    person: <><circle cx="12" cy="8" r="3" /><path d="M5.8 19c.4-3.4 2.7-5.3 6.2-5.3s5.8 1.9 6.2 5.3" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19 12 1.7-1-1.7-3-1.9.6a7 7 0 0 0-1.7-1L15.1 5h-3.4l-.4 2.6a7 7 0 0 0-1.7 1L7.7 8l-1.7 3 1.7 1a7 7 0 0 0 0 2l-1.7 1 1.7 3 1.9-.6a7 7 0 0 0 1.7 1l.4 2.6h3.4l.4-2.6a7 7 0 0 0 1.7-1l1.9.6 1.7-3-1.7-1a7 7 0 0 0 0-2Z" /></>,
    logout: <><path d="M10.5 4.5H5.8A1.8 1.8 0 0 0 4 6.3v11.4a1.8 1.8 0 0 0 1.8 1.8h4.7" /><path d="M13.5 8.2 17.3 12l-3.8 3.8M8.8 12h8.1" /></>,
  };
  return <svg className="profile-overlay__icon" viewBox="0 0 24 24" aria-hidden="true">{paths[name]}</svg>;
}
