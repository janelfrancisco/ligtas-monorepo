export const isBackdropClick = (event) => event.target === event.currentTarget;

export function RequestAccessFieldIcon({ type }) {
  const iconProps = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: '1.7', strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  const icons = {
    user: <><circle cx="12" cy="8" r="3.1" /><path d="M5.4 19.1c.8-3 3.2-4.7 6.6-4.7s5.8 1.7 6.6 4.7" /></>,
    mail: <><rect x="3.4" y="5.2" width="17.2" height="13.6" rx="2" /><path d="m4.4 7 7.6 5.8L19.6 7" /></>,
    phone: <path d="M8.2 3.8 5.9 5.2c-.8.5-1.1 1.4-.8 2.3 1.6 5 5.4 8.8 10.4 10.4.9.3 1.8 0 2.3-.8l1.4-2.3-3.4-2.1-1.6 1.5c-2.3-1.1-3.3-2.1-4.4-4.4l1.5-1.6-2.1-3.4Z" />,
    briefcase: <><rect x="3.4" y="7.2" width="17.2" height="12.2" rx="2" /><path d="M8.4 7.2V5.8c0-1 .8-1.8 1.8-1.8h3.6c1 0 1.8.8 1.8 1.8v1.4M3.5 12h17M10 12v1.8h4V12" /></>,
    pin: <><path d="M19 10.1c0 5.2-7 10-7 10s-7-4.8-7-10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10.1" r="2.4" /></>,
    document: <><path d="M7 3.5h7.2L19 8.3v12.2H7z" /><path d="M14.2 3.5v4.8H19M10 12h5M10 15.2h5" /></>,
  };
  return <svg className="request-access-field-icon" {...iconProps}>{icons[type]}</svg>;
}
