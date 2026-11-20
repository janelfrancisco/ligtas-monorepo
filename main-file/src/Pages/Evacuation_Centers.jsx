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
import { centerDirectorySummary, getAvailableCapacity, getOccupancyPercentage } from '../Functions/Evacuation_Centers.js'
import { centerEditInitialValues, centerEditPayload } from '../Functions/Evacuation_Center_Edit.js'
import { useDatabaseResource } from '../data/useDatabaseResource.js'
import { useEmergencyMode } from '../api/useEmergencyMode.js'
import EmergencyModeToggle from '../Components/EmergencyModeToggle.jsx'
import { getSessionUser } from '../api/client.js'

const menu = [[layout, 'Dashboard', '/Dashboard'], [map, 'Map Monitoring', '/Map_Monitoring'], [document, 'Reports Management', '/Reports_Management'], [stats, 'Reports & Analytics', '/Reports_Analytics'], [bell, 'Alerts Management', '/Alerts_Management'], [apartment, 'Evacuation Centers', '/Evacuation_Centers'], [users, 'User Management', '/User_Management'], [clipboard, 'Audit Logs', '/Audit_Logs']]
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
  const cardRefs = useRef(new Map())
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
  const centerDirectory = allCenters.filter(row => {
    const matchesQuery = `${row[0]} ${row[1]} ${row[9] || ''}`.toLowerCase().includes(query.trim().toLowerCase())
    const matchesStatus = statusFilter === 'ALL' || row[4] === statusFilter
    return matchesQuery && matchesStatus
  }).sort((a,b) => (a[4] === 'CLOSED' || a[4] === 'CAPACITY UNKNOWN' ? 2 : a[4] === 'FULL' ? 1 : 0) - (b[4] === 'CLOSED' || b[4] === 'CAPACITY UNKNOWN' ? 2 : b[4] === 'FULL' ? 1 : 0))
  const directoryIds = JSON.stringify(centerDirectory.map(row => 'center:' + row[8]))
  const mapRecords = useMemo(() => {
    const ids = new Set(JSON.parse(directoryIds))
    return monitoringRecords({ evacuationCenters: centerBackendData }).filter(item => ids.has(item.id))
  }, [centerBackendData, directoryIds])
  useEffect(() => { if (selectedMapId && !mapRecords.some(item => item.id === selectedMapId)) setSelectedMapId(null) }, [mapRecords, selectedMapId])
  const totals = centerDirectorySummary(allCenters)
  const summary = [['Total Evacuation Centers', totals.total, 'blue'], ['Available Centers', totals.available, 'green'], ['Total Capacity', totals.capacity, 'yellow'], ['Current Occupancy', totals.occupancy, 'red']]
  const summaryValue = value => (!allCenters.length && (loading || error)) || value === null ? '\u2014' : value.toLocaleString('en-PH')
  const selectFromCard = id => {
    if (!id) return
    setSelectedMapId('center:' + id)
    const bounds = mapPanel.current?.getBoundingClientRect()
    if (bounds && (bounds.bottom < 0 || bounds.top > window.innerHeight)) mapPanel.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })
  }
  const selectFromMap = id => { setSelectedMapId(id); if (id) cardRefs.current.get(id)?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }) }

  const registerCenter = async (values) => {
    try {
      const created = await saveCenter('', { method: 'POST', body: centerRegistrationPayload(values) })
      await refreshCenters()
      setQuery(''); setStatusFilter('ALL')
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
      <section className="ec-title"><button className="ec-register-button" type="button" onClick={() => setIsRegisterOpen(true)}><span>+</span> Register New Center</button></section>
      <section className="ec-summary">{summary.map(([label, value, tone]) => <article className={tone} key={label}><span><img src={apartment} alt="" /></span><p>{label}</p><strong>{summaryValue(value)}</strong></article>)}</section>
      {error && <p role="alert" className="data-error">{error.message}</p>}{cardActionError && <p role="alert" className="data-error">{cardActionError}</p>}<div className="data-toolbar"><input aria-label="Search shelters" placeholder="Search name or location" value={query} onChange={e => setQuery(e.target.value)} /><select aria-label="Filter evacuation centers by status" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option value="ALL">All statuses</option><option value="AVAILABLE">Available</option><option value="NEARLY FULL">Nearly full</option><option value="FULL">Full</option><option value="CLOSED">Deactivated</option><option value="CAPACITY UNKNOWN">Capacity unknown</option></select></div>
      <section className="ec-layout">
        <section className="ec-directory">
          <header>Evacuation Centers</header>
          <div>{!centerDirectory.length && <p className="data-status">No centers match your search.</p>}{centerDirectory.map(([name, location, capacity, occupancy, status, tone, services, contact, id, displayId], index) => {
            const percent = getOccupancyPercentage(occupancy, capacity)
            const center = allCenters.find(item => item[8] === id) || [name, location, capacity, occupancy, status, tone, services, contact, id, displayId]
            const isClosed = status === 'CLOSED'
            const showDetails = () => selectFromCard(id)
            return (
              <article
                className={'ec-center-card' + (selectedMapId === 'center:' + id ? ' is-selected' : '')}
                ref={node => { if (id) { if (node) cardRefs.current.set('center:' + id, node); else cardRefs.current.delete('center:' + id) } }}
                aria-current={selectedMapId === 'center:' + id ? 'true' : undefined}
                key={name + '-' + index}
                role="group"
                tabIndex={0}
                aria-label={`Evacuation center: ${name}`}
                onClick={showDetails}
                onKeyDown={event => {
                  if (event.target !== event.currentTarget) return
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    showDetails()
                  }
                }}
              >
                <div className="ec-center-head"><div><h2 data-no-translate>{name}</h2><p className="ec-record-id" data-no-translate>{displayId || id || 'ID not assigned'}</p><p><img src={marker} alt="" /><span data-no-translate>{location}</span></p></div><b className={tone}>{status === 'CLOSED' ? 'Deactivated' : status}</b></div>
                {isClosed && center[10]?.deactivationReason && <p className="ec-deactivation-note" data-no-translate>{center[10].deactivationReason}</p>}
                <div className="ec-metrics"><span><small>Capacity</small><b>{capacity}</b></span><span><small>Current Occupancy</small><b>{occupancy}</b></span><span><small>Available Space</small><b>{status === 'CLOSED' ? 0 : getAvailableCapacity(capacity, occupancy)}</b></span></div>
                <div className="ec-bar"><p><small>Occupancy</small><small>{percent}%</small></p><i><i className={tone} style={{ width: percent + '%' }} /></i></div>
                <footer>
                  <div className="ec-center-services">{services.map((service, serviceIndex) => <span data-no-translate key={service + serviceIndex}>{service}</span>)}</div>
                  <div className="ec-center-actions">
                    <button className="ec-card-action" type="button" aria-label={`View details for ${name}`} onClick={event => { event.stopPropagation(); openCenter(center) }}>View details</button>
                    {canEditCenter && id && <>
                      <button className="ec-card-action ec-card-action--edit" type="button" aria-label={`Edit ${name}`} onClick={event => { event.stopPropagation(); openCenter(center, true) }}>Edit</button>
                      <button className={`ec-card-action ${isClosed ? 'ec-card-action--activate' : 'ec-card-action--deactivate'}`} type="button" disabled={statusActionId === id} aria-label={`${statusActionId === id ? 'Updating' : isClosed ? 'Reactivate' : 'Deactivate'} ${name}`} onClick={event => { event.stopPropagation(); changeCenterStatus(center, isClosed ? 'OPEN' : 'CLOSED') }}>{statusActionId === id ? 'Updating…' : isClosed ? 'Reactivate' : 'Deactivate'}</button>
                    </>}
                  </div>
                </footer>
              </article>
            )
          })}</div>
        </section>
        <aside className="ec-right">
          <section className="ec-locations" ref={mapPanel}><h2><img src={marker} alt="" />Center Locations</h2><div style={{height: 380}}><LiveMap records={mapRecords} selectedId={selectedMapId} onSelect={selectFromMap} municipalityOnly fitRecords /></div><div className="ec-map-legend" aria-label="Center availability legend">{[['AVAILABLE','Available'],['NEARLY FULL','Nearly full'],['FULL','Full'],['CLOSED','Deactivated / unknown']].map(([status,label]) => <span key={status}><i style={{background:mapIssueColor({kind:'center',status})}} aria-hidden="true" />{label}</span>)}</div>{mapRecords.some(item => !item.position) && <p className="data-status">{mapRecords.filter(item => !item.position).length} centers have no recorded coordinates.</p>}</section>
          <section className="ec-total"><h2><img src={users} alt="" />Total Evacuees</h2><strong>{allCenters.reduce((sum, row) => sum + row[3], 0)}</strong><p>out of {allCenters.reduce((sum, row) => sum + row[2], 0)} total capacity</p></section>
        </aside>
      </section>
    </main>
    {isRegisterOpen && <Register_Centers onClose={() => setIsRegisterOpen(false)} onSubmit={registerCenter} />}
    {selectedCenter && <Evacuation_Window key={selectedCenter[8] || selectedCenter[0]} center={selectedCenter} canEdit={canEditCenter} startInEditMode={editingOnOpen} onSaveCenter={updateCenter} confirmClose={() => requestConfirmation({ title:'Deactivate center?', message:'This center will no longer accept new check-ins. Continue?', confirmLabel:'Deactivate center' })} onClose={() => setSelectedCenter(null)} />}
    {confirmation && <CenterActionDialog type="confirm" {...confirmation} onClose={cancelConfirmation} onConfirm={acceptConfirmation} />}
    {feedback && <CenterActionDialog key={feedback.title} {...feedback} onClose={closeFeedback} />}
  </div>
  )
}

export default Evacuation_Centers
