import { EvacueesByBarangay, CenterUtilization } from '../Components/EvacuationAnalyticsCharts';
import '../Components/EvacuationAnalytics.css';
import { centerInformation, monitoringSummary } from '../Functions/centerDirectory';
import { barangayOptions } from '../data/barangays';
import { mapIssueColor } from '../data/mapIssueColor';
import CenterActionDialog from '../Components/CenterActionDialog';
import RefreshButton from '../Components/RefreshButton';
import { centerRegistrationPayload } from '../Functions/Register_Centers';
import LiveMap from '../Components/LiveMap.jsx'
import { monitoringRecords, centerStatus } from '../data/monitoring.js'
// Evacuation Centers static desktop layout.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, useNavigate, useSearchParams } from 'react-router-dom'
import '../Components/Dashboard.css'
import '../Components/Evacuation_Centers.css'
import '../Components/Evacuation_Center_Edit.css'
import Profile_Overlay from './Profile_Overlay.jsx'
import Notification from './Notification.jsx'
import shield from '../Components/Assets/ligtas-logo-on-dark.png'
import layout from '../Components/Assets/layoutfluid.png'
import map from '../Components/Assets/map.png'
import document from '../Components/Assets/document.png'
import stats from '../Components/Assets/stats.png'
import apartment from '../Components/Assets/apartment.png'
import bell from '../Components/Assets/bell.png'
import users from '../Components/Assets/users.png'
import clipboard from '../Components/Assets/clipboard.png'
import settings from '../Components/Assets/settings.png'
import exit from '../Components/Assets/exit.png'
import user from '../Components/Assets/user.png'
import marker from '../Components/Assets/marker.png'
import Register_Centers from './Register_Centers.jsx'
import Evacuation_Window from './Evacuation_Window.jsx'

import { centerEditInitialValues, centerEditPayload } from '../Functions/Evacuation_Center_Edit.js'
import { useDatabaseResource } from '../data/useDatabaseResource.js'
import { useEmergencyMode } from '../api/useEmergencyMode.js'
import EmergencyModeToggle from '../Components/EmergencyModeToggle.jsx'
import { getSessionUser } from '../api/client.js'

const menu = [[layout, 'Dashboard', '/Dashboard'], [map, 'Map Monitoring', '/Map_Monitoring'], [document, 'Reports Management', '/Reports_Management'], [stats, 'Reports & Analytics', '/Reports_Analytics'], [bell, 'Alerts Management', '/Alerts_Management'], [apartment, 'Evacuation Centers', '/Evacuation_Centers'], [users, 'User Management', '/User_Management'], [clipboard, 'Audit Logs', '/Audit_Logs']]
const CenterActionIcon = ({ action }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{({
  details: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></>,
  map: <><path d="m9 18-6 3V6l6-3 6 3 6-3v15l-6 3-6-3ZM9 3v15m6-12v15"/></>,
  edit: <><path d="m16 3 5 5L9 20l-6 1 1-6Z"/><path d="m14 5 5 5"/></>,
  status: <><path d="M12 3v9"/><path d="M6 5a9 9 0 1 0 12 0"/></>,
  loading: <><path d="M20 12a8 8 0 1 1-8-8"/><path d="M16 4h4v4"/></>
})[action]}</svg>
const centers = []

const Evacuation_Centers = () => {
  const navigate = useNavigate()
  const emergencyMode = useEmergencyMode()
  const canEditCenter = ['SUPER_ADMIN', 'LGU_ADMIN'].includes(getSessionUser()?.role)
  const [isRegisterOpen, setIsRegisterOpen] = useState(false)
  const [selectedCenter, setSelectedCenter] = useState(null)
  const [editingOnOpen, setEditingOnOpen] = useState(false)
  const [cardActionError, setCardActionError] = useState('')
  const [statusActionId, setStatusActionId] = useState('')
  const [feedback, setFeedback] = useState(null)
  const [confirmation, setConfirmation] = useState(null)
  const confirmationResolver = useRef(null)
  const [view,setView]=useState('list')
  const [barangayFilter,setBarangayFilter]=useState('ALL')
  const [availabilityFilter,setAvailabilityFilter]=useState('ALL')
  const [sort,setSort]=useState('name')
  const [page,setPage]=useState(1)
  const mapPanel = useRef(null)
  const closeFeedback = useCallback(() => setFeedback(null), [])
  const finishConfirmation = useCallback(confirmed => { confirmationResolver.current?.(confirmed); confirmationResolver.current = null; setConfirmation(null) }, [])
  const cancelConfirmation = useCallback(() => finishConfirmation(false), [finishConfirmation])
  const acceptConfirmation = useCallback(result => finishConfirmation(result), [finishConfirmation])
  const requestConfirmation = useCallback(options => new Promise(resolve => { confirmationResolver.current = resolve; setConfirmation(options) }), [])
  useEffect(() => () => confirmationResolver.current?.(false), [])
  const { data: centerBackendData, request: saveCenter, refresh: refreshCenters, loading, error } = useDatabaseResource('evacuation-centers', centers)

  const transformCenter = (item) => {
    if (Array.isArray(item)) return [...item.slice(0, 10), item[10] || {}]
    const capacity = Number(item.capacity ?? item.maxCapacity ?? 0)
    const occupancy = Number(item.occupied ?? item.currentOccupancy ?? item.occupancyCount ?? 0)
    const status = centerStatus(item)
    const tone = status === 'AVAILABLE' ? 'available' : status === 'NEARLY FULL' ? 'nearly-full' : status === 'CLOSED' ? 'closed' : status === 'FULL' ? 'full' : 'unknown'
    return [item.name || item.centerName || 'Unnamed center', item.address || item.locationText || item.location || 'Not specified', capacity, occupancy, status, tone, Array.isArray(item.facilities) ? item.facilities : [], {person: item.contactPerson || 'Not recorded', phone: item.contactNumber || 'Not recorded'}, item.id || null, item.displayId || item.id || '', item]
  }
  const allCenters = (Array.isArray(centerBackendData) ? centerBackendData : centers).map(transformCenter)

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [searchParams] = useSearchParams()
  const incomingSearch = searchParams.get('search') || ''
  useEffect(() => { if (incomingSearch) setQuery(incomingSearch) }, [incomingSearch])
  const [selectedMapId, setSelectedMapId] = useState(null)
  useEffect(()=>setPage(1),[query,statusFilter,barangayFilter,availabilityFilter,sort])
  const centerDirectory = allCenters.filter(row=>{
    const info=centerInformation(row)
    return [row[0],row[1],row[9],info.barangay].join(' ').toLowerCase().includes(query.trim().toLowerCase()) &&
      (statusFilter==='ALL'||info.operational===statusFilter) &&
      (barangayFilter==='ALL'||row[10]?.barangayId===barangayFilter) &&
      (availabilityFilter==='ALL'||info.availability===availabilityFilter)
  }).sort((a,b)=>{
    const ai=centerInformation(a),bi=centerInformation(b)
    if(sort==='occupancy') return (bi.occupied??-1)-(ai.occupied??-1)
    if(sort==='availability') return (bi.spaces??-1)-(ai.spaces??-1)
    if(sort==='updated'){ const date=v=>typeof v==='object'?(v?.seconds??v?._seconds??0)*1000:Date.parse(v)||0; return date(bi.updatedRaw)-date(ai.updatedRaw) }
    if(sort==='name'){const rank=i=>i.operational!=='Open'?2:i.availability==='Full'?1:0;const difference=rank(ai)-rank(bi);if(difference)return difference}
    return String(sort==='barangay'?ai.barangay:a[0]).localeCompare(String(sort==='barangay'?bi.barangay:b[0]))
  })
  const pageCount=Math.max(1,Math.ceil(centerDirectory.length/10)),currentPage=Math.min(page,pageCount)
  const visibleCenters=centerDirectory.slice((currentPage-1)*10,currentPage*10)
  const directoryIds = JSON.stringify(centerDirectory.map(row => 'center:' + row[8]))
  const mapRecords = useMemo(() => {
    const ids = new Set(JSON.parse(directoryIds))
    return monitoringRecords({ evacuationCenters: centerBackendData }).filter(item => ids.has(item.id))
  }, [centerBackendData, directoryIds])
  useEffect(() => { if (selectedMapId && !mapRecords.some(item => item.id === selectedMapId)) setSelectedMapId(null) }, [mapRecords, selectedMapId])
  const evacuationResource=useDatabaseResource('analytics/evacuation'+(barangayFilter==='ALL'?'':'?barangayId='+encodeURIComponent(barangayFilter)),null)
  const evacuationData=evacuationResource.loading||evacuationResource.error?null:evacuationResource.data
  const totals=monitoringSummary(allCenters)
  const summary=[['Total Centers',totals.total,'blue'],['Open Centers',totals.open,'green'],['Current Evacuees',totals.occupants,'red'],['Available Spaces',totals.spaces,'yellow']]
  const summaryValue=value=>(!allCenters.length&&(loading||error))||value===null?'\u2014':value.toLocaleString('en-PH')
  const selectFromCard=id=>{ if(id){setSelectedMapId('center:'+id);setView('map')} }
  const selectFromMap=id=>{setSelectedMapId(id);const center=allCenters.find(row=>'center:'+row[8]===id);if(center)openCenter(center)}

  const registerCenter = async (values) => {
    try {
      const created = await saveCenter('', { method: 'POST', body: centerRegistrationPayload(values) })
      await refreshCenters()
      setQuery(''); setStatusFilter('ALL'); setBarangayFilter('ALL'); setAvailabilityFilter('ALL'); setPage(1)
      if (created?.id) setSelectedMapId('center:' + created.id)
      setFeedback({ type:'success', title:'Center registered', message:values.centerName.trim() + ' was registered successfully.' })
    } catch (error) { setFeedback({ type:'error', title:'Registration unsuccessful', message:error.message || 'Unable to register this center. Please try again.' }); throw error }
  }

  const updateCenter = async (id, body) => {
    try {
      const saved = await saveCenter('/' + encodeURIComponent(id), { method: 'PATCH', body })
      if (saved) {
        if (selectedCenter?.[8] === id) setSelectedCenter(transformCenter(saved))
        setFeedback({ type:'success', title:'Center updated', message:`${saved.name || 'Evacuation center'} was updated successfully.` })
      }
      return saved
    } catch (error) {
      setFeedback({ type:'error', title:'Update unsuccessful', message:error.message || 'Unable to save center changes. Please try again.' })
      if (error.status === 409) {
        const latestCenters = await refreshCenters()
        const latest = Array.isArray(latestCenters) ? latestCenters.find(item => item.id === id) : null
        if (latest && selectedCenter?.[8] === id) setSelectedCenter(transformCenter(latest))
      }
      throw error
    }
  }

  const openCenter = (center, edit = false) => {
    setCardActionError('')
    setEditingOnOpen(edit)
    setSelectedCenter(center)
  }

  const changeCenterStatus = async (center, nextStatus) => {
    const source = center?.[10] || {}
    const id = center?.[8]
    if (!id || !canEditCenter || statusActionId === id) return
    const form = centerEditInitialValues(source)
    if (form.status === nextStatus) return
    if (nextStatus === 'CLOSED' && Number(center[3]) > 0) {
      setCardActionError('Check out all current occupants before deactivating this center.')
      setFeedback({ type:'error', title:'Center cannot be deactivated', message:'Check out all current occupants before deactivating this center.' })
      return
    }
    const confirmationResult = await requestConfirmation({ requireReason:nextStatus === 'CLOSED', title:nextStatus === 'CLOSED' ? 'Deactivate center?' : 'Reactivate center?', message:nextStatus === 'CLOSED' ? `Deactivate ${center[0]}? It will no longer accept new check-ins.` : `Reactivate ${center[0]} to allow new check-ins?`, confirmLabel:nextStatus === 'CLOSED' ? 'Deactivate center' : 'Reactivate center' })
    if (!confirmationResult) return
    setCardActionError('')
    setStatusActionId(id)
    try {
      await updateCenter(id, centerEditPayload({ ...form, status: nextStatus, deactivationReason: nextStatus === 'CLOSED' ? confirmationResult : '' }, source))
    } catch (statusError) {
      setCardActionError(statusError?.message || 'Unable to update this center status.')
    } finally {
      setStatusActionId('')
    }
  }

  return (
  <div className="evacuation-page">
    <aside className="sidebar">
      <div>
        <NavLink className="brand" to="/Dashboard" aria-label="LigTAS Admin Panel home"><img className="app-brand-logo" src={shield} alt="LigTAS" /></NavLink>
        <nav className="nav-menu" aria-label="Main navigation"><ul>{menu.map(([icon, label, path]) => <li key={label}><NavLink to={path}><img src={icon} alt="" /><span>{label}</span></NavLink></li>)}</ul></nav>
      </div>
      <div className="sidebar-footer"><NavLink to="/Settings" aria-label="Settings"><img src={settings} alt="" />Settings</NavLink><button type="button" aria-label="Logout" onClick={() => navigate('/Login')}><img src={exit} alt="" />Logout</button></div>
    </aside>
    <header className="header"><h1 className="module-header-title">Evacuation Center Management</h1>

      <div className="header-right"><RefreshButton label="Refresh centers" loading={loading} onClick={refreshCenters} /><EmergencyModeToggle className="emergency emergency-toggle" mode={emergencyMode} /><Notification><button className="notification" type="button" aria-label="2 unread notifications"><img src={bell} alt="" /><i>2</i></button></Notification><Profile_Overlay onLogout={() => navigate('/Login')}><img className="avatar" src={user} alt="Admin User" /><span className="admin"><b>Admin User</b><small>System Administrator</small></span></Profile_Overlay></div>
    </header>
    <main className="ec-main">
      <section className="ec-title">{canEditCenter && <button className="ec-register-button" type="button" onClick={() => setIsRegisterOpen(true)}><span>+</span> Register New Center</button>}</section>
      <section className="ec-summary">{summary.map(([label, value, tone]) => <article className={tone} key={label}><span><img src={apartment} alt="" /></span><p>{label}</p><strong>{summaryValue(value)}</strong></article>)}</section>

      {error&&<p role="alert" className="data-error">{error.message}</p>}{cardActionError&&<p role="alert" className="data-error">{cardActionError}</p>}
      <div className="ec-directory-toolbar">
        <input aria-label="Search centers" placeholder="Search name, ID or location" value={query} onChange={e=>setQuery(e.target.value)}/>
        <select aria-label="Filter by barangay" value={barangayFilter} onChange={e=>setBarangayFilter(e.target.value)}><option value="ALL">All barangays</option>{barangayOptions.map(item=><option key={item.value} value={item.value}>{item.label}</option>)}</select>
        <select aria-label="Filter operational status" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="ALL">All statuses</option>{['Open','Closed','Inactive','Unknown'].map(value=><option key={value}>{value}</option>)}</select>
        <select aria-label="Filter availability" value={availabilityFilter} onChange={e=>setAvailabilityFilter(e.target.value)}><option value="ALL">All availability</option>{['Available','Nearly Full','Full','Unknown'].map(value=><option key={value}>{value}</option>)}</select>
        <select aria-label="Sort centers" value={sort} onChange={e=>setSort(e.target.value)}><option value="name">Name A-Z</option><option value="barangay">Barangay A-Z</option><option value="occupancy">Most occupants</option><option value="availability">Most available spaces</option><option value="updated">Recently updated</option></select>
      </div>
      <section className="ec-monitoring-directory">
        <header className="ec-directory-heading"><h2>Evacuation Centers <small>{centerDirectory.length}</small></h2><div className="ec-view-toggle" aria-label="Directory view"><button type="button" aria-pressed={view==='list'} onClick={()=>setView('list')}>List View</button><button type="button" aria-pressed={view==='map'} onClick={()=>setView('map')}>Map View</button></div></header>
        {loading&&<p className="data-status" role="status">Loading centers...</p>}
        {!loading&&!centerDirectory.length&&<p className="data-status">{error?'Center information unavailable.':'No centers match your search.'}</p>}
        {view==='list'?<>
          <div className="ec-table-scroll"><table className="ec-directory-table"><thead><tr>{['Center Name / ID','Barangay','Operational Status','Occupancy','Availability','Last Updated','Actions'].map(label=><th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{visibleCenters.map(center=>{
            const info=centerInformation(center),name=center[0],id=center[8],closed=center[4]==='CLOSED'
            return <tr key={id||name}>
              <td data-label="Center"><button className="ec-name-button" onClick={()=>openCenter(center)}>{name}</button><small title={id||''}>{center[9]||id||'ID not assigned'}</small></td>
              <td data-label="Barangay">{info.barangay}</td>
              <td data-label="Status"><span className={'ec-status-pill ec-tone-'+info.operational.toLowerCase()}>{info.operational}</span></td>
              <td data-label="Occupancy"><strong>{info.occupied??'\u2014'} / {info.capacity??'\u2014'}</strong>{info.needsReview ? <small>{info.occupied == null ? 'Occupancy needs review' : 'Confirmed checked in · occupancy needs review'}</small> : info.percent!==null?<><div className="ec-occupancy-track" role="progressbar" aria-label={name+' occupancy'} aria-valuenow={info.percent} aria-valuemin={0} aria-valuemax={100}><span style={{width:info.percent+'%'}}/></div><small>{info.percent}% occupied</small></>:<small>Capacity or occupancy not recorded</small>}</td>
              <td data-label="Availability"><span className={'ec-status-pill ec-tone-'+info.availability.toLowerCase().replaceAll(' ','-')}>{info.availability}</span><small>{info.spaces===null?'Spaces unknown':info.spaces+' spaces available'}</small></td>
              <td data-label="Updated">{info.updated||'Not recorded'}</td>
              <td data-label="Actions"><div className="ec-row-actions"><button title="View details" aria-label={'View details for '+name} onClick={()=>openCenter(center)}><CenterActionIcon action="details"/></button><button title="View on map" aria-label={'View '+name+' on map'} onClick={()=>selectFromCard(id)}><CenterActionIcon action="map"/></button>{canEditCenter&&id&&<><button title="Edit center" aria-label={'Edit '+name} onClick={()=>openCenter(center,true)}><CenterActionIcon action="edit"/></button><button className={closed?'ec-action-open':'ec-action-close'} title={statusActionId===id?'Updating center':closed?'Open / reactivate center':'Close / deactivate center'} disabled={statusActionId===id} aria-label={(closed?'Reactivate ':'Deactivate ')+name} onClick={()=>changeCenterStatus(center,closed?'OPEN':'CLOSED')}><CenterActionIcon action={statusActionId===id?'loading':'status'}/></button></>}</div></td>
            </tr>
          })}</tbody></table></div>
          <div className="ec-pagination"><span>{centerDirectory.length?(currentPage-1)*10+1:0}-{Math.min(currentPage*10,centerDirectory.length)} of {centerDirectory.length}</span><div><button disabled={currentPage===1} onClick={()=>setPage(currentPage-1)}>Previous</button><span>Page {currentPage} of {pageCount}</span><button disabled={currentPage===pageCount} onClick={()=>setPage(currentPage+1)}>Next</button></div></div>
        </>:<section className="ec-directory-map" ref={mapPanel}><div className="ec-map-viewport"><LiveMap records={mapRecords} selectedId={selectedMapId} onSelect={selectFromMap} municipalityOnly fitRecords/></div><div className="ec-map-legend" aria-label="Center availability legend">{[['AVAILABLE','Available'],['NEARLY FULL','Nearly full'],['FULL','Full'],['CLOSED','Closed / inactive / unknown']].map(([status,label])=><span key={status}><i style={{background:mapIssueColor({kind:'center',status})}} aria-hidden="true"/>{label}</span>)}</div>{mapRecords.some(item=>!item.position)&&<p className="data-status">{mapRecords.filter(item=>!item.position).length} centers have no recorded coordinates.</p>}</section>}
      </section>
      <section className="ec-evacuation-analytics" aria-label="Evacuation analytics">{evacuationResource.error&&<p role="alert">{evacuationResource.error.message}</p>}<EvacueesByBarangay data={evacuationData}/><CenterUtilization data={evacuationData}/></section>
    </main>
    {isRegisterOpen && <Register_Centers onClose={() => setIsRegisterOpen(false)} onSubmit={registerCenter} />}
    {selectedCenter && <Evacuation_Window key={selectedCenter[8] || selectedCenter[0]} center={selectedCenter} canEdit={canEditCenter} canManageAttendance={canEditCenter || (getSessionUser()?.role==='BARANGAY_OFFICIAL'&&getSessionUser()?.barangayId===selectedCenter[10]?.barangayId)} startInEditMode={editingOnOpen} onSaveCenter={updateCenter} onViewMap={()=>{const id=selectedCenter[8];setSelectedCenter(null);selectFromCard(id)}} confirmClose={() => requestConfirmation({ title:'Deactivate center?', message:'This center will no longer accept new check-ins. Continue?', confirmLabel:'Deactivate center' })} onClose={() => setSelectedCenter(null)} />}
    {confirmation && <CenterActionDialog type="confirm" {...confirmation} onClose={cancelConfirmation} onConfirm={acceptConfirmation} />}
    {feedback && <CenterActionDialog key={feedback.title} {...feedback} onClose={closeFeedback} />}
  </div>
  )
}

export default Evacuation_Centers
