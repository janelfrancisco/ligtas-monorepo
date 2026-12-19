import Pagination from "../Components/Pagination";
import RefreshButton from '../Components/RefreshButton';
import { formatPhilippineTimestamp, formatTimestampFields } from '../data/monitoring.js'
import { sortRows } from '../data/table.js'
import '../Components/FunctionalData.css'
import { apiRequest } from '../api/client';
import { auditActionLabel, auditModule, auditRoleLabel, manilaDateRange } from '../data/auditPresentation';
import React, { useRef, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import '../Components/Dashboard.css'
import '../Components/Audit_Logs.css'
import Profile_Overlay from './Profile_Overlay.jsx'
import Notification from './Notification.jsx'
import shield from '../Components/Assets/ligtas-logo-on-dark.png'
import layout from '../Components/Assets/layoutfluid.png'
import map from '../Components/Assets/map.png'
import documentIcon from '../Components/Assets/document.png'
import stats from '../Components/Assets/stats.png'
import bell from '../Components/Assets/bell.png'
import apartment from '../Components/Assets/apartment.png'
import users from '../Components/Assets/users.png'
import clipboard from '../Components/Assets/clipboard.png'
import settings from '../Components/Assets/settings.png'
import exit from '../Components/Assets/exit.png'
import user from '../Components/Assets/user.png'
import { filterAuditLogs, paginateItems } from '../Functions/Audit_logs.js'
import { useDatabaseResource } from '../data/useDatabaseResource.js'
import { useEmergencyMode } from '../api/useEmergencyMode.js'
import EmergencyModeToggle from '../Components/EmergencyModeToggle.jsx'

const nav = [[layout, 'Dashboard', '/Dashboard'], [map, 'Map Monitoring', '/Map_Monitoring'], [documentIcon, 'Reports Management', '/Reports_Management'], [stats, 'Reports & Analytics', '/Reports_Analytics'], [bell, 'Alerts Management', '/Alerts_Management'], [apartment, 'Evacuation Centers', '/Evacuation_Centers'], [users, 'User Management', '/User_Management'], [clipboard, 'Audit Logs', '/Audit_Logs']]
const PAGE_SIZE = 10
const placeholderLogs = []
const Glyph = ({ type = 'Report' }) => {
  const shapes = {
    search: <><circle cx='10.5' cy='10.5' r='5.5' /><path d='m15 15 4 4' /></>,
    filter: <path d='M4 5h16l-6 7v5l-4 2v-7L4 5Z' />,
    download: <><path d='M12 4v10m0 0 3-3m-3 3-3-3M5 16v3h14v-3' /></>,
    person: <><circle cx='10' cy='9' r='2.5' /><path d='M5 18c.4-3 2.2-4.8 5-4.8s4.6 1.8 5 4.8M17 8.2a2.4 2.4 0 0 1 0 4.6' /></>,
    Alert: <><path d='M7.2 15.7h9.6l-1-1.6v-3.8a3.8 3.8 0 1 0-7.6 0v3.8l-1 1.6Z' /><path d='M10.2 18h3.6' /></>,
    Evacuation: <><path d='M5.5 19V8.6h13V19M8 8.6V5h8v3.6M8.5 12h1M12 12h1M15.5 12h1M8.5 15.2h1M12 15.2h1M15.5 15.2h1' /></>,
    Map: <><path d='M12 20s5-4.7 5-9a5 5 0 1 0-10 0c0 4.3 5 9 5 9Z' /><circle cx='12' cy='11' r='1.6' /></>,
    User: <><circle cx='10' cy='9' r='2.5' /><path d='M4.8 18c.4-3 2.3-4.8 5.2-4.8s4.8 1.8 5.2 4.8M16.5 8a2.2 2.2 0 0 1 0 4.4' /></>,
    System: <><circle cx='12' cy='12' r='3' /><path d='M12 4v2M12 18v2M20 12h-2M6 12H4m13.7-5.7-1.4 1.4M7.7 16.3l-1.4 1.4m11.4 0-1.4-1.4M7.7 7.7 6.3 6.3' /></>
  }
  return <svg viewBox='0 0 24 24' aria-hidden='true'>{shapes[type] || <><path d='M7 4.5h7l3 3V19H7Z' /><path d='M14 4.5v3h3M10 11h4m-4 3h4' /></>}</svg>
}

const detailLabel = key => String(key).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').replace(/^./, letter => letter.toUpperCase())
const detailValue = (value, key = '') => {
  if (value === null || value === undefined || value === '') return 'Not recorded'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (Array.isArray(value)) return value.length ? value.map(entry => detailValue(entry, key)).join(', ') : 'None'
  if (typeof value === 'object') {
    if (typeof value.toDate === 'function' || typeof value.seconds === 'number' || typeof value._seconds === 'number') {
      return formatPhilippineTimestamp(value)
    }
    return Object.entries(value).map(([childKey, entry]) => detailLabel(childKey) + ': ' + detailValue(entry, childKey)).join(' · ')
  }
  if (key && /timestamp|(?:At|Date|_date|_time|time)$/i.test(key)) return formatTimestampFields(value, key)
  return String(value).replace(/^(LGU_ADMIN|BARANGAY_OFFICIAL|RESIDENT)$/, role => ({ LGU_ADMIN: 'LGU admin', BARANGAY_OFFICIAL: 'Barangay official', RESIDENT: 'Resident' }[role]))
}
function AuditDetails({ value }) {
  let parsed = value
  try { parsed = JSON.parse(value) } catch { /* Older records may contain plain text. */ }
  const entries = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? Object.entries(parsed) : []
  if (!entries.length) return <span className='al-detail-preview'>{value ? detailValue(parsed) : 'No additional details'}</span>
  return <details className='al-record-details'><summary><span className='al-detail-preview'>{entries.slice(0, 2).map(([key, entry]) => detailLabel(key) + ': ' + detailValue(entry)).join(' · ')}</span><span className='al-details-link'>View details</span></summary><dl>{entries.map(([key, entry]) => <div key={key}><dt>{detailLabel(key)}</dt><dd>{detailValue(entry)}</dd></div>)}</dl></details>
}

export default function Audit_Logs() {
  const navigate = useNavigate()
  const emergencyMode = useEmergencyMode()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All Categories')
  const [role, setRole] = useState('All Roles')
  const [page, setPage] = useState(1)
  const [from,setFrom]=useState(''),[to,setTo]=useState(''),[action,setAction]=useState(''),[person,setPerson]=useState('');
  const [older,setOlder]=useState({scope:'',items:[],cursor:null}),[moreLoading,setMoreLoading]=useState(false),[moreError,setMoreError]=useState('');
  const dates=manilaDateRange(from,to);
  const roleCodes={'Super Admin':'SUPER_ADMIN','LGU Admin':'LGU_ADMIN','Barangay Official':'BARANGAY_OFFICIAL','Resident':'RESIDENT'};
  const params=new URLSearchParams(Object.entries({q:query,module:category==='All Categories'?'':category,role:roleCodes[role] || '',action,user:person,from:dates.from || '',to:dates.to || '',limit:'200'}).filter(([,value])=>value));
  const resourcePath='audit-logs/search?'+params.toString();
  const currentScope=useRef(resourcePath);currentScope.current=resourcePath;
  const {data:logsBackendData,loading,error,refresh}=useDatabaseResource(resourcePath,placeholderLogs);
  const initialItems=Array.isArray(logsBackendData)?logsBackendData:logsBackendData?.items || [];
  const matchingOlder=older.scope===resourcePath?older:null;
  const records=[...new Map([...initialItems,...(matchingOlder?.items || [])].filter(item=>String(item.actorRole || '').toUpperCase()!=='RESIDENT').map(item=>[item.id || JSON.stringify(item),item])).values()];
  const cursor=matchingOlder?matchingOlder.cursor:logsBackendData?.nextCursor;
  const loadOlder=async()=>{
    if(!cursor || moreLoading)return;
    const scope=resourcePath;setMoreLoading(true);setMoreError('');
    try{const result=await apiRequest(resourcePath+'&cursor='+encodeURIComponent(cursor));if(currentScope.current===scope)setOlder(previous=>({scope,items:[...(previous.scope===scope?previous.items:[]),...(result.items || [])],cursor:result.nextCursor}));}
    catch(error){if(currentScope.current===scope)setMoreError(error.message || 'Unable to load older activities.');}
    finally{setMoreLoading(false);}
  };
  const transformLog=item=>Array.isArray(item)?item:[formatPhilippineTimestamp(item.timestamp),item.actorName || 'Not recorded',auditRoleLabel(item.actorRole),auditModule(item),auditActionLabel(item.action),item.details?JSON.stringify(formatTimestampFields(item.details)):'',item.outcome || 'not_recorded',{actorId:item.actorId || '',barangayId:item.actorBarangayId || '',targetId:item.targetId || '',action:item.action || '',timestamp:item.timestamp}];
  const logs=records.map(transformLog);
  const [sort, setSort] = useState({column: -1, direction: 'asc'})
  const filtered = filterAuditLogs(logs, query, category, role).filter(row=>(!action || row[7]?.action===action) && (!person || row[7]?.actorId===person))
  const rows = sort.column < 0 ? filtered : sortRows(filtered, sort.column, sort.direction)
  const sortBy = column => { setSort(current => ({column, direction: current.column === column && current.direction === 'asc' ? 'desc' : 'asc'})); setPage(1) }
  const { currentPage, pageItems: pageLogs } = paginateItems(rows, page, PAGE_SIZE)
  return <div className='audit-logs-page'>
    <aside className='sidebar'>
      <div>
        <NavLink className='brand' to='/Dashboard'><img className="app-brand-logo" src={shield} alt="LigTAS" /></NavLink>
        <nav className='nav-menu'><ul>{nav.map(([icon, label, path]) => <li key={label}><NavLink to={path}><img src={icon} alt='' /><span>{label}</span></NavLink></li>)}</ul></nav>
      </div>
      <div className='sidebar-footer'>

        <NavLink to="/Settings" aria-label="Settings"><img src={settings} alt='' />Settings</NavLink>
        <button type="button" aria-label="Logout" onClick={() => navigate('/Login')}><img src={exit} alt='' />Logout</button>
      </div>
    </aside>
    <header className='header'><h1 className="module-header-title">Audit Logs</h1>

      <div className='header-right'>
        <RefreshButton label="Refresh logs" loading={loading} onClick={refresh} /><EmergencyModeToggle className="emergency emergency-toggle" mode={emergencyMode} />
        <Notification><button className='notification' type='button'><img src={bell} alt='' /><i>2</i></button></Notification>
        <Profile_Overlay onLogout={() => navigate('/Login')}><img className='avatar' src={user} alt='Admin User' /><span className='admin'><b>Admin User</b><small>System Administrator</small></span></Profile_Overlay>
      </div>
    </header>
    <main className='al-main'>
    <section className='al-summary'>
      <article className='actions'><i><Glyph /></i><p>Total Actions</p><b>{logs.length}</b></article>
      <article className='admins'><i><Glyph type='User' /></i><p>Admin Actions</p><b>{logs.filter(row => row[2] === 'LGU Admin' || row[2] === 'Super Admin').length}</b></article>
      <article className='alerts'><i><Glyph type='Alert' /></i><p>Alert Actions</p><b>{logs.filter(row => row[3] === 'Alert').length}</b></article>
      <article className='reports'><i><Glyph type='System' /></i><p>Reports Actioned</p><b>{logs.filter(row => row[3] === 'Report').length}</b></article>
    </section>
    {error && <p className="data-error" role="alert">{error.message}</p>}<div className="data-toolbar al-actions" role="group" aria-label="Audit log actions"><button type="button" className="al-export" onClick={() => window.print()}><Glyph type="download" />Export PDF</button><button type="button" className="al-reset" onClick={() => { setQuery(''); setCategory('All Categories'); setRole('All Roles'); setFrom('');setTo('');setAction('');setPerson('');setOlder({scope:'',items:[],cursor:null});setSort({column: -1, direction: 'asc'}); setPage(1) }}>Reset Filter</button></div>
    <section className='al-directory'>
      <div className='al-controls'>
        <label><Glyph type='search' /><input value={query} onChange={event => { setQuery(event.target.value); setPage(1) }} placeholder='Search by user, action, or details...' /></label>
        <Glyph type='filter' />
        <select aria-label="Module" value={category} onChange={event => { setCategory(event.target.value); setPage(1) }}>
          <option value="All Categories">All Modules</option>{['Authentication','User Management','Reports','Alerts','Emergency Mode','Evacuation Centers','Administration'].map(value=><option key={value}>{value}</option>)}
        </select>
        <select aria-label="Role" value={role} onChange={event => { setRole(event.target.value); setPage(1) }}>
          <option>All Roles</option><option>Super Admin</option><option>LGU Admin</option><option>Barangay Official</option>
        </select>
      </div>
      <div className="al-extra-filters">
        <label>From<input aria-label="From date" type="date" max={to || undefined} value={from} onChange={event=>{setFrom(event.target.value);setPage(1)}}/></label>
        <label>To<input aria-label="To date" type="date" min={from || undefined} value={to} onChange={event=>{setTo(event.target.value);setPage(1)}}/></label>
        <label>Action<select aria-label="Action" value={action} onChange={event=>{setAction(event.target.value);setPage(1)}}><option value="">All Actions</option>{[...new Set(['login_succeeded','login_failed','logout','password_changed','password_reset_requested','user_created','user_updated','user_role_changed','user_activated','user_deactivated','report_submitted','report_submitted_by_official','report_verified','report_rejected','report_resolved','reports_bulk_resolved','alert_created_draft','alert_created_and_published','alert_published','alert_updated','alert_deactivated','emergency_mode_activated','emergency_mode_deactivated','evacuation_center_created','evacuation_center_updated','evacuation_center_deactivated','evacuee_checked_in','evacuee_checked_out','evacuees_transferred','settings_updated','data_exported','partial_backup_exported',...records.map(item=>item.action).filter(Boolean)])].sort().map(code=><option key={code} value={code}>{auditActionLabel(code)}</option>)}</select></label>
        <label>User<select aria-label="User" value={person} onChange={event=>{setPerson(event.target.value);setPage(1)}}><option value="">All Users</option>{[...new Map(records.filter(item=>item.actorId).map(item=>[item.actorId,item.actorName || 'Not recorded'])).entries()].map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
      </div>
      {loading && !logs.length && <p role="status" className="al-empty">Loading activities...</p>}
            <div className='al-scroll'><table aria-label='Audit logs'><colgroup>{[17, 19, 15, 18, 21, 10].map((width, index) => <col key={index} style={{width: width + '%'}} />)}</colgroup>
        <thead><tr><th>Timestamp</th>{[[1,'User'],[3,'Module'],[4,'Action'],[5,'Details']].map(([column,label]) => <th key={label} aria-sort={sort.column === column ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'}><button className="sort-button" onClick={() => sortBy(column)}>{label} {sort.column === column ? (sort.direction === 'asc' ? '↑' : '↓') : '↕'}</button></th>)}<th>Outcome</th></tr></thead>
        <tbody>{pageLogs.map(([time, name, userRole, type, action, details, outcome, identity], index) => <tr key={(identity?.actorId || name) + time + action + index}>
          <td><span className='al-date'>{String(time).split(',')[0]}</span><span className='al-time'>{String(time).split(',').slice(1).join(',').trim()}</span></td>
          <td><div className='al-person'><b>{name}</b><small>{identity?.barangayId ? identity.barangayId.replace(/^barangay_/, '').replace(/_/g, ' ') : 'Not recorded'}</small><em className={userRole === 'Barangay Official' ? 'responder' : userRole.toLowerCase()}><Glyph type='person' />{userRole}</em></div></td>
          <td><span className={'al-category-chip ' + type.toLowerCase()}><Glyph type={type} />{type}</span></td>
          <td className='al-action-cell'><span className='al-action-text' title={action}>{action}</span></td><td><AuditDetails value={details} />{identity?.targetId && <small className="al-target" title={identity.targetId}>Record: #{identity.targetId.slice(0,8)}{identity.targetId.length>8?'…':''}</small>}</td><td><span className={'al-outcome '+outcome}>{outcome==='success'?'Success':outcome==='failure'?'Failed':'Not recorded'}</span></td>
        </tr>)}</tbody>
      </table>{!loading && !rows.length && <p className='al-empty'>No audit logs match the selected filters.</p>}</div>
      <Pagination total={rows.length} page={currentPage} pageSize={PAGE_SIZE} onPageChange={setPage} noun="audit logs" />
      {moreError && <p role="alert" className="data-error">{moreError}</p>}{cursor && <div className="al-load-older"><button type="button" disabled={moreLoading} onClick={loadOlder}>{moreLoading?'Loading...':'Load older activities'}</button></div>}
    </section>
    </main>
  </div>
}
