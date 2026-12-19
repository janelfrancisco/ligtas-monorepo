export const stripNonAscii = (text) => text.split('').filter((character) => character.charCodeAt(0) < 128).join('');
export const getQuickLinkHref = (title) => `#${title.toLowerCase().replaceAll(' ', '-')}`;

export function supportContacts(data) {
  const hotlines = Array.isArray(data?.hotlines) ? data.hotlines : [];
  return hotlines.filter(item => item && typeof item.name === 'string').map(item => {
    const number = typeof item.number === 'string' ? item.number.trim() : '';
    const href = /^\+?[\d\s()-]{3,30}$/.test(number) ? 'tel:' + number.replace(/[^+\d]/g, '') : null;
    return ['phone', 'hotline', item.name, number || 'Number not recorded', 'Saved emergency contact', href];
  });
}

export function SupportIcon({ name }) {
  const icons = {
    phone: <path d='m7.15 3.75-2.08 1.7c-1.14 1.13 1.5 6.86 4.87 10.24 3.38 3.37 9.1 6.01 10.24 4.87l1.7-2.08-3.27-2.69-2.02 1.35c-1.35-.48-3.27-1.82-4.84-3.4-1.57-1.57-2.92-3.49-3.4-4.84l1.35-2.02-2.55-3.13Z' />,
    mail: <><rect x='3.45' y='5.35' width='17.1' height='13.3' rx='1.9' /><path d='m4.4 6.8 7.6 5.75 7.6-5.75' /></>,
    message: <path d='M20.45 11.2c0 4.3-3.8 7.75-8.45 7.75a9.75 9.75 0 0 1-3.04-.48l-4.41 1.18 1.28-4.06a7.32 7.32 0 0 1-1.15-3.9c0-4.3 3.8-7.75 8.46-7.75s8.31 3.16 8.31 7.26Z' />,
    video: <><rect x='3.3' y='6.2' width='11.9' height='11.2' rx='1.7' /><path d='m15.2 10 5-2.85v9.3l-5-2.85Z' /></>,
    help: <><circle cx='12' cy='12' r='8.8' /><path d='M9.45 9.1a2.73 2.73 0 0 1 5.28.92c0 2-2.38 2.35-2.55 4.17M12.16 16.86h.01' /></>,
    clock: <><circle cx='12' cy='12' r='8.8' /><path d='M12 6.9v5.28l3.46 2.02' /></>,
    manual: <><path d='M6.1 3.6h8.05l3.74 3.73v12.1a.97.97 0 0 1-.97.97H6.1a.97.97 0 0 1-.97-.97V4.57a.97.97 0 0 1 .97-.97Z' /><path d='M14.15 3.6v3.73h3.74M8.3 12h7.4M8.3 15.2h7.4' /></>,
    status: <><circle cx='12' cy='12' r='8.8' /><path d='M12 7.55v4.83M12 16.2h.01' /></>,
  };
  return <svg className='support-icon' viewBox='0 0 24 24' aria-hidden='true'>{icons[name]}</svg>;
}
