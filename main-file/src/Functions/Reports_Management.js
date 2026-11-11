import { reportDisplayLabel } from '../data/reportDisplayId';

const iconPaths = {
  pin: <><path d="M12 21s6-5.2 6-11a6 6 0 1 0-12 0c0 5.8 6 11 6 11Z" /><circle cx="12" cy="10" r="2" /></>,
  clock: <><circle cx="12" cy="12" r="8" /><path d="M12 7v5l3 2" /></>,
  drop: <path d="M12 3.2S6.8 9.1 6.8 13.4A5.2 5.2 0 0 0 12 18.6a5.2 5.2 0 0 0 5.2-5.2C17.2 9.1 12 3.2 12 3.2Z" />,
  eye: <><path d="M2.8 12s3.3-5 9.2-5 9.2 5 9.2 5-3.3 5-9.2 5-9.2-5-9.2-5Z" /><circle cx="12" cy="12" r="2.2" /></>,
  check: <><circle cx="12" cy="12" r="8.5" /><path d="m8.5 12 2.3 2.3 4.8-5" /></>,
  close: <><circle cx="12" cy="12" r="8.5" /><path d="m9.3 9.3 5.4 5.4m0-5.4-5.4 5.4" /></>,
  image: <><rect x="4" y="4" width="16" height="16" rx="2" /><circle cx="9" cy="9" r="1.2" /><path d="m5.6 17 4.4-4.4 2.7 2.7 2.2-2.2 3.5 4" /></>,
  download: <><path d="M12 3v10m0 0 3.5-3.5M12 13 8.5 9.5M4 15v4h16v-4" /></>,
};
export const ReportIcon = ({ name, className = '' }) => <svg className={`rm-icon ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{iconPaths[name]}</svg>;
export const displayReportStatus = (status) => (status === 'sent' ? 'Sent' : status[0].toUpperCase() + status.slice(1));
export const getActiveReportGroup = (reportTabs, activeTab) => reportTabs.find((tab) => tab.id === activeTab) || reportTabs[0];
export const filterReports = (reports, searchTerm, status) => {
  const query = searchTerm.trim().toLowerCase();
  return reports.filter((report) => {
    const searchable = `${report.displayId || ''} ${report.id} ${report.name} ${report.location} ${report.summary}`.toLowerCase();
    return (!query || searchable.includes(query)) && (status === 'all' || report.status === status);
  });
};
export const ReportVisual = ({ report }) => <div className="rm-report-placeholder"><span className={`rm-level ${report.level}`}>{report.level}</span><ReportIcon name="image" /><span className={`rm-review-tag ${report.status}`}>{displayReportStatus(report.status)}</span></div>;
export const ReportCard = ({ report }) => <article className={`rm-report-card ${report.status}`}><ReportVisual report={report} /><div className="rm-report-body"><h2>{reportDisplayLabel(report.displayId)}</h2><p className="rm-reporter">{report.name}</p><div className="rm-report-meta"><span><ReportIcon name="pin" />{report.location}</span><span><ReportIcon name="clock" />{report.time}</span><span className="rm-metric"><ReportIcon name="drop" />{report.metric}</span></div><p className="rm-summary">{report.summary}</p><footer className="rm-report-actions"><button type="button"><ReportIcon name="eye" />View</button>{report.status === 'pending' && <button type="button" className="rm-approve"><ReportIcon name="check" />Approve</button>}{report.status === 'pending' && <button type="button" className="rm-reject" aria-label={`Reject ${reportDisplayLabel(report.displayId)}`}><ReportIcon name="close" /></button>}</footer></div></article>;
