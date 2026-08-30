// Evacuation Centers static desktop layout.
import React, { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import '../Components/Dashboard.css'
import '../Components/Evacuation_Centers.css'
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
import eyePrivate from '../Components/Assets/eye_private.png'

const menu = [[layout, 'Dashboard', '/Dashboard'], [map, 'Map Monitoring', '/Map_Monitoring'], [document, 'Reports Management', '/Reports_Management'], [stats, 'Reports & Analytics', '/Reports_Analytics'], [bell, 'Alerts Management', '/Alerts_Management'], [apartment, 'Evacuation Centers', '/Evacuation_Centers'], [users, 'User Management', '/User_Management'], [clipboard, 'Audit Logs', '/Audit_Logs']]
const summary = [['Total Centers', '6', 'blue'], ['Available', '4', 'green'], ['Nearly Full', '1', 'yellow'], ['Full', '1', 'red']]
const centers = [
  ['Balagtas Municipal Gymnasium', 'Barangay San Juan, Balagtas', 500, 214, 'AVAILABLE', 'available', ['Medical Aid', 'Food Services', 'Restrooms', 'Generator']],
  ['Balagtas Central School', 'Barangay Wawa, Balagtas', 300, 245, 'NEARLY FULL', 'nearly-full', ['Medical Aid', 'Food Services', 'Restrooms']],
  ['Center Placeholder 03', 'Barangay Balagtas, Balagtas', 250, 0, 'AVAILABLE', 'available', ['Medical Aid', 'Restrooms']],
  ['Center Placeholder 04', 'Barangay Balagtas, Balagtas', 180, 0, 'AVAILABLE', 'available', ['Food Services', 'Generator']],
  ['Center Placeholder 05', 'Barangay Balagtas, Balagtas', 200, 0, 'AVAILABLE', 'available', ['Restrooms']],
  ['Center Placeholder 06', 'Barangay Balagtas, Balagtas', 150, 150, 'FULL', 'full', ['Food Services', 'Restrooms']],
]

const Evacuation_Centers = () => {
  const navigate = useNavigate()
  const [isRegisterOpen, setIsRegisterOpen] = useState(false)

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
      <label className="search-bar"><img src={search} alt="" /><input type="search" placeholder="Search reports, alerts, users, locations..." /></label>
      <div className="header-right"><button className="emergency" type="button"><img src={warning} alt="" /><span><b>Activate Emergency</b><small>Mobile App Mode</small></span></button><button className="notification" type="button" aria-label="2 unread notifications"><img src={bell} alt="" /><i>2</i></button><img className="avatar" src={user} alt="Admin User" /><div className="admin"><b>Admin User</b><small>System Administrator</small></div></div>
    </header>
    <main className="ec-main">
      <section className="ec-title"><div><h1>Evacuation Center Management</h1><p>Monitor and manage evacuation centers across Balagtas</p></div><button className="ec-register-button" type="button" onClick={() => setIsRegisterOpen(true)}><span>+</span> Register New Center</button></section>
      <section className="ec-summary">{summary.map(([label, value, tone]) => <article className={tone} key={label}><span><img src={apartment} alt="" /></span><p>{label}</p><strong>{value}</strong></article>)}</section>
      <section className="ec-layout">
        <section className="ec-directory">
          <header>Shelter Directory</header>
          <div>{centers.map(([name, location, capacity, occupancy, status, tone, services]) => {
            const percent = Math.round(occupancy / capacity * 100)
            return (
              <article key={name}>
                <div className="ec-center-head"><div><h2>{name}</h2><p><img src={marker} alt="" />{location}</p></div><b className={tone}>{status}</b></div>
                <div className="ec-metrics"><span><small>Capacity</small><b>{capacity}</b></span><span><small>Current Occupancy</small><b>{occupancy}</b></span><span><small>Available Space</small><b>{capacity - occupancy}</b></span></div>
                <div className="ec-bar"><p><small>Occupancy</small><small>{percent}%</small></p><i><i className={tone} style={{ width: percent + '%' }} /></i></div>
                <footer><div>{services.map((service) => <span key={service}>{service}</span>)}</div><button type="button"><img src={eyePrivate} alt="" />View Details</button></footer>
              </article>
            )
          })}</div>
        </section>
        <aside className="ec-right">
          <section className="ec-locations"><h2><img src={marker} alt="" />Center Locations</h2><div className="ec-map"><b><button type="button" aria-label="Zoom in">+</button><button type="button" aria-label="Zoom out">-</button></b>{[[60,18], [68,33], [51,43], [39,67], [57,70], [62,74], [46,81], [75,60], [55,55]].map(([left, top], index) => <i className={index === 1 ? 'yellow' : index === 5 ? 'red' : ''} style={{ left: left + '%', top: top + '%' }} key={index} />)}<small>Leaflet | OpenStreetMap contributors</small></div></section>
          <section className="ec-total"><h2><img src={users} alt="" />Total Evacuees</h2><strong>793</strong><p>out of 1580 total capacity</p></section>
        </aside>
      </section>
    </main>
    {isRegisterOpen && <div className="ec-modal-backdrop" onMouseDown={() => setIsRegisterOpen(false)}>
      <section className="ec-register-modal" role="dialog" aria-modal="true" aria-labelledby="register-center-title" onMouseDown={(event) => event.stopPropagation()}>
        <button className="ec-modal-close" type="button" onClick={() => setIsRegisterOpen(false)} aria-label="Close registration form">x</button>
        <div className="ec-modal-heading"><span><img src={apartment} alt="" /></span><div><p>Evacuation Centers</p><h2 id="register-center-title">Register New Center</h2></div></div>
        <form onSubmit={(event) => { event.preventDefault(); setIsRegisterOpen(false) }}>
          <label>Center name<input required type="text" placeholder="Enter center name" /></label>
          <label>Location<input required type="text" placeholder="Barangay, Balagtas" /></label>
          <label>Capacity<input required type="number" min="1" placeholder="0" /></label>
          <div className="ec-modal-actions"><button type="button" onClick={() => setIsRegisterOpen(false)}>Cancel</button><button type="submit">Save Center</button></div>
        </form>
      </section>
    </div>}
  </div>
  )
}

export default Evacuation_Centers
