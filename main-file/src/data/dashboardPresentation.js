// Presentation only: original action codes and document IDs remain untouched.
export function shortRecordId(value) {
  if (typeof value !== 'string' || !value) return 'ID not recorded';
  return '#' + (value.length > 8 ? value.slice(0, 6).toUpperCase() + '…' : value.toUpperCase());
}
const sentence = value => {
  const text = String(value || '').replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  return text ? text[0].toUpperCase() + text.slice(1) : 'Recorded activity';
};
export function activityLabel(item, reports = []) {
  const action = String(item.action || '');
  const reportActions = { report_verified: 'verified', report_rejected: 'rejected', report_pending: 'returned to pending review', report_resolved: 'resolved', report_submitted_by_official: 'submitted by an official' };
  if (reportActions[action]) {
    const linked = reports.find(report => report.id === item.targetId);
    const type = String(item.details?.type || linked?.type || linked?.reportType || '').toLowerCase();
    const subject = type.includes('flood') ? 'Flood report' : type.includes('road') ? 'Road report' : 'Report';
    return subject + ' ' + reportActions[action];
  }
  const labels = {
    alert_published: 'Alert published', alert_created_and_published: 'Alert created and published', alert_created_draft: 'Alert draft created',
    automatic_alert_published: 'Automatic alert published', automatic_alert_resolved: 'Automatic alert resolved',
    user_created: 'User account created', user_updated: 'User account updated', user_deleted: 'User account deleted',
    access_request_approved: 'Access request approved', access_request_rejected: 'Access request rejected',
  };
  return labels[action] || (typeof item.description === 'string' && item.description.trim() ? item.description.trim() : sentence(action));
}
export function relatedRecordLabel(type) {
  return ({ report: 'report', alert: 'alert', evacuationCenter: 'evacuation center', roadCondition: 'road condition', user: 'user account', accessRequest: 'access request' })[type] || 'record';
}
