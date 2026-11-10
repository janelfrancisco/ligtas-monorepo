import RefreshButton from '../Components/RefreshButton';
import { centerRegistrationPayload } from '../Functions/Register_Centers';
import LiveMap from '../Components/LiveMap.jsx'
import { monitoringRecords, centerStatus } from '../data/monitoring.js'
// Evacuation Centers static desktop layout.
import React, { useEffect, useMemo, useState } from 'react'
import { NavLink, useNavigate, useSearchParams } from 'react-router-dom'
import '../Components/Dashboard.css'
import '../Components/Evacuation_Centers.css'
import '../Components/Evacuation_Center_Edit.css'
import Profile_Overlay from './Profile_Overlay.jsx'
import Notification from './Notification.jsx'
import shield from '../Components/Assets/shield.png'
import layout from '../Components/Assets/layoutfluid.png'
import map from '../Components/Assets/map.png'
import document from '../Components/Assets/document.png'
import stats from '../Components/Assets/stats.png'
import apartment from '../Components/Assets/apartment.png'
import bell from '../Components/Assets/bell.png'
import users from '../Components/Assets/users.png'
import clipboard from '../Components/Assets/clipboard.png'
import help from '../Components/Assets/interrogation.png'
import settings from '../Components/Assets/settings.png'
import exit from '../Components/Assets/exit.png'
import search from '../Components/Assets/search.png'
import warning from '../Components/Assets/warning.png'
import user from '../Components/Assets/user.png'
import marker from '../Components/Assets/marker.png'
import Register_Centers from './Register_Centers.jsx'
import Evacuation_Window from './Evacuation_Window.jsx'
import { getAvailableCapacity, getOccupancyPercentage } from '../Functions/Evacuation_Centers.js'
import { centerEditInitialValues, centerEditPayload } from '../Functions/Evacuation_Center_Edit.js'
import { useDatabaseResource } from '../data/useDatabaseResource.js'
import { useEmergencyMode } from '../api/useEmergencyMode.js'
import { getSessionUser } from '../api/client.js'

const menu = [[layout, 'Dashboard', '/Dashboard'], [map, 'Map Monitoring', '/Map_Monitoring'], [document, 'Reports Management', '/Reports_Management'], [stats, 'Reports & Analytics', '/Reports_Analytics'], [bell, 'Alerts Management', '/Alerts_Management'], [apartment, 'Evacuation Centers', '/Evacuation_Centers'], [users, 'User Management', '/User_Management'], [clipboard, 'Audit Logs', '/Audit_Logs']]
const centers = []

const Evacuation_Centers = () => {
  const navigate = useNavigate()
  const { isEmergencyActive, toggleEmergency: setIsEmergencyActive } = useEmergencyMode()
  const canEditCenter = getSessionUser()?.role === 'SUPER_ADMIN'
  const [isRegisterOpen, setIsRegisterOpen] = useState(false)
  const [selectedCenter, setSelectedCenter] = useState(null)
  const [editingOnOpen, setEditingOnOpen] = useState(false)
  const [cardActionError, setCardActionError] = useState('')
  const [statusActionId, setStatusActionId] = useState('')
  const { data: centerBackendData, request: saveCenter, refresh: refreshCenters, loading, error } = useDatabaseResource('evacuation-centers', centers)

  const transformCenter = (item) => {
    if (Array.isArray(item)) return [...item.slice(0, 10), item[10] || {}]
    const capacity = Number(item.capacity ?? item.maxCapacity ?? 0)
    const occupancy = Number(item.occupied ?? item.currentOccupancy ?? item.occupancyCount ?? 0)
    const status = centerStatus(item)
    const tone = status === 'AVAILABLE' ? 'available' : status === 'NEARLY FULL' ? 'nearly-full' : status === 'CLOSED' ? 'closed' : 'full'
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
  })
  const mapRecords = useMemo(() => monitoringRecords({evacuationCenters: centerBackendData}).filter(item => (item.title + ' ' + item.description).toLowerCase().includes(query.trim().toLowerCase())), [centerBackendData, query])
  const summary = [['Total Centers', allCenters.length, 'blue'], ['Available', allCenters.filter(row => row[4] === 'AVAILABLE').length, 'green'], ['Nearly Full', allCenters.filter(row => row[4] === 'NEARLY FULL').length, 'yellow'], ['Full / Closed', allCenters.filter(row => ['FULL','CLOSED'].includes(row[4])).length, 'red']]

  const [savedMessage, setSavedMessage] = useState('')
  const registerCenter = async (values) => {
    const created = await saveCenter('', {method:'POST',body:centerRegistrationPayload(values)})
    await refreshCenters()
    setQuery('')
    if (created?.id) setSelectedMapId('center:' + created.id)
    setSavedMessage(values.centerName.trim() + ' registered. Its location and details are available to the mobile app.')
  }

  const updateCenter = async (id, body) => {
    try {
      const saved = await saveCenter('/' + encodeURIComponent(id), { method: 'PATCH', body })
      if (saved) {
        if (selectedCenter?.[8] === id) setSelectedCenter(transformCenter(saved))
        setSavedMessage(`${saved.name || 'Evacuation center'} updated. The saved center details are available to the website and mobile app.`)
      }
      return saved
    } catch (error) {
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
      return
    }
    if (nextStatus === 'CLOSED' && !window.confirm(`Deactivate ${center[0]}? It will no longer accept new check-ins.`)) return
    setCardActionError('')
    setStatusActionId(id)
    try {
      await updateCenter(id, centerEditPayload({ ...form, status: nextStatus }, source))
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
        <NavLink className="brand" to="/Dashboard" aria-label="LigTAS Admin Panel home"><span><img src={shield} alt="" /></span><div><h2>LigTAS</h2><p>Admin Panel</p></div></NavLink>
        <nav className="nav-menu" aria-label="Main navigation"><ul>{menu.map(([icon, label, path]) => <li key={label}><NavLink to={path}><img src={icon} alt="" /><span>{label}</span></NavLink></li>)}</ul></nav>
      </div>
      <div className="sidebar-footer"><NavLink to="/Support"><img src={help} alt="" />Support</NavLink><NavLink to="/Settings"><img src={settings} alt="" />Settings</NavLink><button type="button" onClick={() => navigate('/Login')}><img src={exit} alt="" />Logout</button></div>
    </aside>
    <header className="header">
      <label className="search-bar"><img src={search} alt="" /><input type="search" placeholder="Search shelters..." value={query} onChange={e => setQuery(e.target.value)} /></label>
      <div className="header-right"><button className={`emergency emergency-toggle${isEmergencyActive ? ' is-active' : ''}`} type="button" onClick={() => setIsEmergencyActive((current) => !current)}><img src={warning} alt="" /><span><b>{isEmergencyActive ? 'Deactivate Emergency' : 'Activate Emergency'}</b><small>Mobile App Mode</small></span></button><Notification><button className="notification" type="button" aria-label="2 unread notifications"><img src={bell} alt="" /><i>2</i></button></Notification><Profile_Overlay onLogout={() => navigate('/Login')}><img className="avatar" src={user} alt="Admin User" /><span className="admin"><b>Admin User</b><small>System Administrator</small></span></Profile_Overlay></div>
    </header>
    <main className="ec-main">
      <section className="ec-title"><div><h1>Evacuation Center Management</h1><p>View evacuation centers, capacity, and occupancy.</p></div><button className="ec-register-button" type="button" onClick={() => setIsRegisterOpen(true)}><span>+</span> Register New Center</button></section>
      <section className="ec-summary">{summary.map(([label, value, tone]) => <article className={tone} key={label}><span><img src={apartment} alt="" /></span><p>{label}</p><strong>{value}</strong></article>)}</section>
      {savedMessage && <p role="status" className="data-status">{savedMessage}</p>}{error && <p role="alert" className="data-error">{error.message}</p>}{cardActionError && <p role="alert" className="data-error">{cardActionError}</p>}<div className="data-toolbar"><input aria-label="Search shelters" placeholder="Search name or location" value={query} onChange={e => setQuery(e.target.value)} /><select aria-label="Filter evacuation centers by status" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option value="ALL">All statuses</option><option value="AVAILABLE">Available</option><option value="NEARLY FULL">Nearly full</option><option value="FULL">Full</option><option value="CLOSED">Closed</option><option value="CAPACITY UNKNOWN">Capacity unknown</option></select><RefreshButton label="Refresh centers" loading={loading} onClick={refreshCenters} /></div>
      <section className="ec-layout">
        <section className="ec-directory">
          <header>Shelter Directory</header>
          <div>{!centerDirectory.length && <p className="data-status">No centers match your search.</p>}{centerDirectory.map(([name, location, capacity, occupancy, status, tone, services, contact, id, displayId], index) => {
            const percent = getOccupancyPercentage(occupancy, capacity)
            const center = allCenters.find(item => item[8] === id) || [name, location, capacity, occupancy, status, tone, services, contact, id, displayId]
            const isClosed = String(center[10]?.status ?? (status === 'CLOSED' ? 'CLOSED' : 'OPEN')).toUpperCase() === 'CLOSED'
            const showDetails = () => openCenter(center)
            return (
              <article
                className="ec-center-card"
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
                <div className="ec-center-head"><div><h2 data-no-translate>{name}</h2><p className="ec-record-id" data-no-translate>{displayId || id || 'ID not assigned'}</p><p><img src={marker} alt="" /><span data-no-translate>{location}</span></p></div><b className={tone}>{status}</b></div>
                <div className="ec-metrics"><span><small>Capacity</small><b>{capacity}</b></span><span><small>Current Occupancy</small><b>{occupancy}</b></span><span><small>Available Space</small><b>{status === 'CLOSED' ? 0 : getAvailableCapacity(capacity, occupancy)}</b></span></div>
                <div className="ec-bar"><p><small>Occupancy</small><small>{percent}%</small></p><i><i className={tone} style={{ width: percent + '%' }} /></i></div>
                <footer>
                  <div className="ec-center-services">{services.map((service, serviceIndex) => <span data-no-translate key={service + serviceIndex}>{service}</span>)}</div>
                  <div className="ec-center-actions">
                    {canEditCenter && id && <>
                      <button className="ec-card-action ec-card-action--edit" type="button" aria-label={`Edit ${name}`} onClick={event => { event.stopPropagation(); openCenter(center, true) }}>Edit</button>
                      <button className={`ec-card-action ${isClosed ? 'ec-card-action--activate' : 'ec-card-action--deactivate'}`} type="button" disabled={statusActionId === id} aria-label={`${statusActionId === id ? 'Updating' : isClosed ? 'Activate' : 'Deactivate'} ${name}`} onClick={event => { event.stopPropagation(); changeCenterStatus(center, isClosed ? 'OPEN' : 'CLOSED') }}>{statusActionId === id ? 'Updating…' : isClosed ? 'Activate' : 'Deactivate'}</button>
                    </>}
                  </div>
                </footer>
              </article>
            )
          })}</div>
        </section>
        <aside className="ec-right">
          <section className="ec-locations"><h2><img src={marker} alt="" />Center Locations</h2><div style={{height: 380}}><LiveMap records={mapRecords} selectedId={selectedMapId} onSelect={setSelectedMapId} municipalityOnly /></div><p className="data-status">{mapRecords.filter(item => !item.position).length} centers have no recorded coordinates.</p></section>
          <section className="ec-total"><h2><img src={users} alt="" />Total Evacuees</h2><strong>{allCenters.reduce((sum, row) => sum + row[3], 0)}</strong><p>out of {allCenters.reduce((sum, row) => sum + row[2], 0)} total capacity</p></section>
        </aside>
      </section>
    </main>
    {isRegisterOpen && <Register_Centers onClose={() => setIsRegisterOpen(false)} onSubmit={registerCenter} />}
    {selectedCenter && <Evacuation_Window key={selectedCenter[8] || selectedCenter[0]} center={selectedCenter} canEdit={canEditCenter} startInEditMode={editingOnOpen} onSaveCenter={updateCenter} onClose={() => setSelectedCenter(null)} />}
  </div>
  )
}

export default Evacuation_Centers
