export function recordedReporterRole(report) {
  const role = typeof report?.createdByRole === 'string' ? report.createdByRole.trim().toUpperCase() : '';
  return ['BARANGAY_OFFICIAL', 'RESIDENT'].includes(role) ? role : null;
}
