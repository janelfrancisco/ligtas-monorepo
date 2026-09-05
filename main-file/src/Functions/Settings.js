export const updateField = (values, field, value) => ({ ...values, [field]: value });
export const toggleOption = (value) => !value;
export const toggleNamedOption = (options, name) => ({ ...options, [name]: !options[name] });
export const getPasswordUpdateMessage = (password) => {
  if (!password.current || !password.next || !password.confirm) return 'Enter all password fields.';
  if (password.next !== password.confirm) return 'New passwords do not match.';
  return 'Password updated successfully.';
};
export const isPasswordUpdateValid = (password) => Boolean(password.current && password.next && password.confirm && password.next === password.confirm);

export function SettingIcon({ name }) {
  const shapes = {
    profile: <><circle cx='12' cy='8.2' r='3.15' /><path d='M5.65 19.1c.72-3.03 2.84-4.64 6.35-4.64s5.63 1.61 6.35 4.64' /></>,
    lock: <><rect x='5.65' y='10.15' width='12.7' height='9.25' rx='1.55' /><path d='M8.4 10.15V7.65a3.6 3.6 0 0 1 7.2 0v2.5' /></>,
    bell: <><path d='M6.3 16.4h11.4l-1.25-1.66V10a4.45 4.45 0 0 0-8.9 0v4.74L6.3 16.4Z' /><path d='M10.05 19a2.17 2.17 0 0 0 3.9 0' /></>,
    globe: <><circle cx='12' cy='12' r='8.45' /><path d='M3.55 12h16.9M12 3.55c2.1 2.32 3.15 5.14 3.15 8.45S14.1 18.13 12 20.45C9.9 18.13 8.85 15.3 8.85 12S9.9 5.87 12 3.55Z' /></>,
    database: <><ellipse cx='12' cy='5.8' rx='6.7' ry='2.35' /><path d='M5.3 5.8v5.2c0 1.3 3 2.35 6.7 2.35s6.7-1.05 6.7-2.35V5.8M5.3 11v5.2c0 1.3 3 2.35 6.7 2.35s6.7-1.05 6.7-2.35V11' /></>,
    shield: <path d='M12 3.45 18.65 6v5.23c0 4.22-2.55 7.1-6.65 9.32-4.1-2.22-6.65-5.1-6.65-9.32V6L12 3.45Z' />,
    info: <><circle cx='12' cy='12' r='8.45' /><path d='M12 10.45v5.05M12 7.35h.01' /></>,
  };
  return <svg className='settings-icon' viewBox='0 0 24 24' aria-hidden='true'>{shapes[name]}</svg>;
}
export const SettingsToggle = ({ checked, onChange, label }) => <button type='button' className={`settings-toggle${checked ? ' is-on' : ''}`} onClick={onChange} aria-pressed={checked} aria-label={label}><span /></button>;
