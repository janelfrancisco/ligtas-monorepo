import './ReporterRoleBadge.css';
const roles = {
  BARANGAY_OFFICIAL: { label: 'Barangay Official', tone: 'official' },
  RESIDENT: { label: 'Resident', tone: 'resident' },
};
export default function ReporterRoleBadge({ role }) {
  const item = roles[role];
  return item ? <span className={'reporter-role-badge reporter-role-badge--' + item.tone}>{item.label}</span> : null;
}
