const Icon = ({ children, className = '' }) => <svg className={`ra-icon ${className}`} viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>{children}</svg>;
export const getPercentage = (value, total) => (value / total) * 100;
export const Download = () => <Icon><path d='M12 3v11m0 0 4-4m-4 4-4-4M5 18v2h14v-2' /></Icon>;
export const Pin = () => <Icon><path d='M12 21s6-5 6-11a6 6 0 1 0-12 0c0 6 6 11 6 11Z' /><circle cx='12' cy='10' r='2' /></Icon>;
export const Clock = () => <Icon><circle cx='12' cy='12' r='8' /><path d='M12 7v5l3 2' /></Icon>;
export const Alert = () => <Icon><path d='m12 4 8 15H4L12 4Z' /><path d='M12 9v4m0 3h.01' /></Icon>;
export function MetricIcon({ name }) {
  if (name === 'bars') return <Icon><path d='M6 19v-5m6 5V5m6 14v-9' /></Icon>;
  if (name === 'stopwatch') return <Icon><circle cx='12' cy='13' r='7' /><path d='M9 3h6m-3 3v2m0 5 3-2' /></Icon>;
  if (name === 'clock') return <Clock />;
  if (name === 'trend') return <Icon><path d='m5 15 5-5 3 3 6-7M14 6h5v5' /></Icon>;
  return <Icon><circle cx='12' cy='12' r='8' /><path d='m8.5 12 2.3 2.3 4.8-5' /></Icon>;
}
export const PeakChart = () => <svg className='ra-peak-chart' viewBox='0 0 1200 160' preserveAspectRatio='none' aria-label='Hourly reporting distribution chart'><defs><linearGradient id='peakFill' x1='0' x2='0' y1='0' y2='1'><stop stopColor='#2b6cff' stopOpacity='.12' /><stop offset='1' stopColor='#2b6cff' stopOpacity='0' /></linearGradient></defs>{[16, 52, 88, 124].map((y) => <path key={y} d={`M30 ${y}H1180`} className='ra-gridline' />)}<path d='M30 140 C110 151 180 151 255 146 S360 116 430 63 S500 35 565 77 S650 80 700 102 S780 56 830 70 S900 111 960 124 S1080 133 1180 139 L1180 148H30Z' fill='url(#peakFill)' /><path d='M30 140 C110 151 180 151 255 146 S360 116 430 63 S500 35 565 77 S650 80 700 102 S780 56 830 70 S900 111 960 124 S1080 133 1180 139' className='ra-line ra-peak-line' />{['12AM','2AM','4AM','6AM','8AM','10AM','12PM','2PM','4PM','6PM','8PM','10PM'].map((label, index) => <text key={label} x={30 + index * 104} y='158'>{label}</text>)}</svg>;
export const TrendChart = () => <svg className='ra-month-chart' viewBox='0 0 760 190' preserveAspectRatio='none' aria-label='Monthly report trends chart'>{[20, 60, 100, 140].map((y) => <path key={y} d={`M32 ${y}H745`} className='ra-gridline' />)}<path d='M35 156 C140 147 215 138 320 130 S500 121 570 99 S690 38 745 18' className='ra-line ra-total-line' /><path d='M35 162 C150 153 235 147 335 139 S510 119 575 102 S680 83 745 70' className='ra-line ra-approved-line' /><path d='M35 174 C260 171 480 170 600 166 S700 142 745 119' className='ra-line ra-pending-line' /><path d='M35 175 C280 173 525 172 620 168 S704 155 745 146' className='ra-line ra-denied-line' />{['Jan','Feb','Mar','Apr','May','Jun'].map((label, index) => <text key={label} x={35 + index * 142} y='187'>{label}</text>)}</svg>;
export const ProgressRow = ({ row }) => <div className='ra-progress-row'><span>{row[0]}</span><i><b className={row[3]} style={{ width: `${row[2]}%` }} /></i><strong>{row[1]}</strong></div>;
