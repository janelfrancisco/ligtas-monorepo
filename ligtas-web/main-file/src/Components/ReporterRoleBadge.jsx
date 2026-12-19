import './ReporterRoleBadge.css';
export default function ReporterRoleBadge({ role }) {
  return role === 'BARANGAY_OFFICIAL' ? <span className="reporter-role-badge reporter-role-badge--official" title="Barangay Official" aria-label="Barangay Official">BO</span> : null;
}
