import React, { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import '../Components/Dashboard.css'
import '../Components/User_Management.css'
import shield from '../Components/Assets/shield.png'
import layout from '../Components/Assets/layoutfluid.png'
import map from '../Components/Assets/map.png'
import document from '../Components/Assets/document.png'
import stats from '../Components/Assets/stats.png'
import bell from '../Components/Assets/bell.png'
import apartment from '../Components/Assets/apartment.png'
import users from '../Components/Assets/users.png'
import clipboard from '../Components/Assets/clipboard.png'
import help from '../Components/Assets/interrogation.png'
import settings from '../Components/Assets/settings.png'
import exit from '../Components/Assets/exit.png'
import search from '../Components/Assets/search.png'
import warning from '../Components/Assets/warning.png'
import user from '../Components/Assets/user.png'

const menu = [[layout, 'Dashboard', '/Dashboard'], [map, 'Map Monitoring', '/Map_Monitoring'], [document, 'Reports Management', '/Reports_Management'], [stats, 'Reports & Analytics', '/Reports_Analytics'], [bell, 'Alerts Management', '/Alerts_Management'], [apartment, 'Evacuation Centers', '/Evacuation_Centers'], [users, 'User Management', '/User_Management'], [clipboard, 'Audit Logs', '/Audit_Logs']]
const people = [['Admin User', 'admin@ligtas.gov.ph', 'Admin', 'Municipal Hall', 'Active', '2 minutes ago'], ['Juan Dela Cruz', 'juan@gmail.com', 'Resident', 'Barangay San Juan', 'Active', '1 hour ago'], ['Maria Santos', 'maria@gmail.com', 'Resident', 'Barangay Wawa', 'Active', '3 hours ago'], ['Pedro Reyes', 'pedro@gmail.com', 'Responder', 'Emergency Response Team', 'Active', '30 minutes ago'], ['Ana Garcia', 'ana@gmail.com', 'Resident', 'Barangay Longos', 'Inactive', '2 days ago'], ['Roberto Cruz', 'roberto@gmail.com', 'Resident', 'Barangay Panginay', 'Active', '5 hours ago'], ['Lita Reyes', 'lita@gmail.com', 'Responder', 'Barangay Borol 1st', 'Active', '1 hour ago']]

export default function User_Management() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('All Roles')
  const [status, setStatus] = useState('All Status')
  const results = people.filter(([name, email, userRole, location, userStatus]) => [name, email, location].join(' ').toLowerCase().includes(query.toLowerCase()) && (role === 'All Roles' || role === userRole) && (status === 'All Status' || status === userStatus))

  return <div className="user-management-page">
    <aside className="sidebar"><div><NavLink className="brand" to="/Dashboard"><span><img src={shield} alt="" /></span><div><h2>LigTAS</h2><p>Admin Panel</p></div></NavLink><nav className="nav-menu"><ul>{menu.map(([icon, label, path]) => <li key={label}><NavLink to={path}><img src={icon} alt="" /><span>{label}</span></NavLink></li>)}</ul></nav></div><div className="sidebar-footer"><NavLink to="/Support"><img src={help} alt="" />Support</NavLink><NavLink to="/Settings"><img src={settings} alt="" />Settings</NavLink><button type="button" onClick={() => navigate('/Login')}><img src={exit} alt="" />Logout</button></div></aside>
    <header className="header"><label className="search-bar"><img src={search} alt="" /><input type="search" placeholder="Search reports, alerts, users, locations..." /></label><div className="header-right"><button className="emergency" type="button"><img src={warning} alt="" /><span><b>Activate Emergency</b><small>Mobile App Mode</small></span></button><button className="notification" type="button"><img src={bell} alt="" /><i>2</i></button><img className="avatar" src={user} alt="Admin User" /><div className="admin"><b>Admin User</b><small>System Administrator</small></div></div></header>
    <main className="um-main"><section className="um-heading"><div><h1>User Management</h1><p>Manage system administrators and responders. Residents are read-only.</p></div><button type="button">＋ Add New User</button></section><section className="um-summary">{[['Total Users', '7'], ['Administrators', '1'], ['Residents', '4'], ['Responders', '2']].map(([label, amount]) => <article key={label}><i>♧</i><p>{label}</p><b>{amount}</b></article>)}</section><div className="um-notice">♧ <span><b>Resident accounts</b> are managed by the mobile app. They can only be viewed here — not edited or deleted.</span></div><section className="um-directory"><div className="um-controls"><label>⌕<input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search by name, email, or location..." /></label><select value={role} onChange={event => setRole(event.target.value)}><option>All Roles</option><option>Admin</option><option>Resident</option><option>Responder</option></select><select value={status} onChange={event => setStatus(event.target.value)}><option>All Status</option><option>Active</option><option>Inactive</option></select></div><div className="um-scroll"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Location</th><th>Status</th><th>Last Active</th><th>Actions</th></tr></thead><tbody>{results.map(([name, email, userRole, location, userStatus, lastActive]) => <tr key={email}><td><b>{name}</b>{userRole === 'Resident' && <small>♧ View only</small>}</td><td>{email}</td><td><em className={'role ' + userRole.toLowerCase()}>{userRole}</em></td><td>{location}</td><td><em className={'status ' + userStatus.toLowerCase()}>{userStatus}</em></td><td>{lastActive}</td><td>◉ {userRole !== 'Resident' && '✎ ♙'}</td></tr>)}</tbody></table></div><footer>Showing {results.length} of 7 users</footer></section></main>
  </div>
}