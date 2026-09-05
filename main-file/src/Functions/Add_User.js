export const isBackdropClick = (event) => event.target === event.currentTarget;

export const createPhotoPreview = (file, currentPreview) => {
  if (!file) return currentPreview;
  if (currentPreview) URL.revokeObjectURL(currentPreview);
  return URL.createObjectURL(file);
};

export function AddUserFieldIcon({ type }) {
  const iconProps = {
    viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: '1.8',
    strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
  };
  const icons = {
    user: <><circle cx="12" cy="8" r="3.1" /><path d="M5.4 19.1c.8-3 3.2-4.7 6.6-4.7s5.8 1.7 6.6 4.7" /></>,
    mail: <><rect x="3.4" y="5.2" width="17.2" height="13.6" rx="2" /><path d="m4.4 7 7.6 5.8L19.6 7" /></>,
    pin: <><path d="M19 10.1c0 5.2-7 10-7 10s-7-4.8-7-10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10.1" r="2.4" /></>,
    upload: <><path d="M12 16V4M8 8l4-4 4 4M5.3 13.5v4.2c0 .8.7 1.5 1.5 1.5h10.4c.8 0 1.5-.7 1.5-1.5v-4.2" /></>,
  };
  return <svg className="add-user-icon" {...iconProps}>{icons[type]}</svg>;
}
