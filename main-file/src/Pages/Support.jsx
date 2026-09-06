import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import '../Components/Dashboard.css'
import '../Components/Support.css'
import Profile_Overlay from './Profile_Overlay.jsx'
import Notification from './Notification.jsx'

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
import { getQuickLinkHref, stripNonAscii } from '../Functions/Support.js'
import { useEmergencyMode } from '../api/useEmergencyMode.js'
import { useDatabaseResource } from '../data/useDatabaseResource.js'

const navItems = [[layout, 'Dashboard', '/Dashboard'], [map, 'Map Monitoring', '/Map_Monitoring'], [document, 'Reports Management', '/Reports_Management'], [stats, 'Reports & Analytics', '/Reports_Analytics'], [bell, 'Alerts Management', '/Alerts_Management'], [apartment, 'Evacuation Centers', '/Evacuation_Centers'], [users, 'User Management', '/User_Management'], [clipboard, 'Audit Logs', '/Audit_Logs']]

const placeholderContactOptions = [
  ['phone', 'hotline', 'Emergency Hotline', '(044) 791-1234', '24/7 Emergency Support', 'tel:+63447911234'],
  ['mail', 'email', 'Email Support', 'support@ligtas.gov.ph', 'Response within 24 hours', 'mailto:support@ligtas.gov.ph'],
  ['message', 'chat', 'Live Chat', 'Available 8AM - 6PM', 'Instant messaging support', '#live-chat'],
  ['video', 'video', 'Video Support', 'Schedule a Session', 'Remote assistance available', '#video-support'],
]

const placeholderFaqs = [
  ['How do I send an emergency alert?', 'Navigate to Alerts Management, select an alert type, fill in the required information including target areas, and click “Send Alert”. Make sure to follow the protocol requirements before sending.'],
  ['How do I approve or deny flood reports?', 'Go to Reports Management, view the report details, and use the approve or deny buttons. You can also add comments or request additional information from residents.'],
  ['What do the water level severity colors mean?', 'Blue (Low): 0-0.3m, Yellow (Medium): 0.3-0.6m, Orange (High): 0.6-1.0m, Red (Critical): 1.0m+. These indicate flood severity and vehicle safety restrictions.'],
  ['How do I register a new evacuation center?', 'Go to Evacuation Center Management and click “Register New Center”. Fill in the center details including name, location, capacity, contact information, and available facilities.'],
  ['Can I export analytics data?', 'Yes, in the Reports & Analytics module, use the “Export CSV” or “Export PDF” buttons to download comprehensive data about flood reports and trends.'],
  ['What vehicles can cross flooded roads?', 'It depends on water depth: 0-0.3m (all vehicles with caution), 0.3-0.6m (SUVs and trucks only), 0.6-1.0m (heavy trucks only), 1.0m+ (road closed to all vehicles).'],
]

const placeholderQuickLinks = [['manual', 'User Manual', 'Complete system documentation'], ['video', 'Video Tutorials', 'Step-by-step video guides'], ['status', 'System Status', 'Check system health and updates'], ['help', 'Report a Bug', 'Help us improve the system']]
const supportPlaceholders = { contactOptions: placeholderContactOptions, faqs: placeholderFaqs, quickLinks: placeholderQuickLinks }

const SupportIcon = ({ name }) => {
  const icons = {
    phone: <path d='m7.15 3.75-2.08 1.7c-1.14 1.13 1.5 6.86 4.87 10.24 3.38 3.37 9.1 6.01 10.24 4.87l1.7-2.08-3.27-2.69-2.02 1.35c-1.35-.48-3.27-1.82-4.84-3.4-1.57-1.57-2.92-3.49-3.4-4.84l1.35-2.02-2.55-3.13Z' />,
    mail: <><rect x='3.45' y='5.35' width='17.1' height='13.3' rx='1.9' /><path d='m4.4 6.8 7.6 5.75 7.6-5.75' /></>,
    message: <path d='M20.45 11.2c0 4.3-3.8 7.75-8.45 7.75a9.75 9.75 0 0 1-3.04-.48l-4.41 1.18 1.28-4.06a7.32 7.32 0 0 1-1.15-3.9c0-4.3 3.8-7.75 8.46-7.75s8.31 3.16 8.31 7.26Z' />,
    video: <><rect x='3.3' y='6.2' width='11.9' height='11.2' rx='1.7' /><path d='m15.2 10 5-2.85v9.3l-5-2.85Z' /></>,
    help: <><circle cx='12' cy='12' r='8.8' /><path d='M9.45 9.1a2.73 2.73 0 0 1 5.28.92c0 2-2.38 2.35-2.55 4.17M12.16 16.86h.01' /></>,
    clock: <><circle cx='12' cy='12' r='8.8' /><path d='M12 6.9v5.28l3.46 2.02' /></>,
    manual: <><path d='M6.1 3.6h8.05l3.74 3.73v12.1a.97.97 0 0 1-.97.97H6.1a.97.97 0 0 1-.97-.97V4.57a.97.97 0 0 1 .97-.97Z' /><path d='M14.15 3.6v3.73h3.74M8.3 12h7.4M8.3 15.2h7.4' /></>,
    status: <><circle cx='12' cy='12' r='8.8' /><path d='M12 7.55v4.83M12 16.2h.01' /></>,
  }
  return <svg className='support-icon' viewBox='0 0 24 24' aria-hidden='true'>{icons[name]}</svg>
}

const Support = () => {
  const navigate = useNavigate()
  const { isEmergencyActive, toggleEmergency: setIsEmergencyActive } = useEmergencyMode()
  const { data: supportData } = useDatabaseResource('support', supportPlaceholders)
  const { contactOptions, faqs, quickLinks } = supportData

  return (
    <div className='support-shell'>
      <aside className='sidebar'>
        <div>
          <NavLink className='brand' to='/Dashboard' aria-label='LigTAS Admin Panel home'><span><img src={shield} alt='' /></span><div><h2>LigTAS</h2><p>Admin Panel</p></div></NavLink>
          <nav className='nav-menu' aria-label='Main navigation'><ul>{navItems.map(([icon, label, href]) => <li key={label}><NavLink to={href}><img src={icon} alt='' /><span>{label}</span></NavLink></li>)}</ul></nav>
        </div>
        <div className='sidebar-footer'>
          <NavLink to='/Support'><img src={help} alt='' />Support</NavLink>
          <NavLink to='/Settings'><img src={settings} alt='' />Settings</NavLink>
          <button type='button' onClick={() => navigate('/Login')}><img src={exit} alt='' />Logout</button>
        </div>
      </aside>

      <header className='header'>
        <label className='search-bar'><img src={search} alt='' /><input type='search' placeholder='Search reports, alerts, users, locations...' /></label>
        <div className='header-right'>
          <button type='button' className={`emergency emergency-toggle${isEmergencyActive ? ' is-active' : ''}`} onClick={() => setIsEmergencyActive((current) => !current)}><img src={warning} alt='' /><span><b>{isEmergencyActive ? 'Deactivate Emergency' : 'Activate Emergency'}</b><small>Mobile App Mode</small></span></button>
          <Notification><button type='button' className='notification' aria-label='2 unread notifications'><img src={bell} alt='' /><i>2</i></button></Notification>
          <Profile_Overlay onLogout={() => navigate('/Login')}><img src={user} alt='Admin User' className='avatar' /><span className='admin'><b>Admin User</b><small>System Administrator</small></span></Profile_Overlay>
        </div>
      </header>

      <main className='support-main'>
        <section className='support-page-heading'><h1>Support Center</h1><p>Get help and support for LigTAS Emergency Management System</p></section>

        <section className='support-contact-grid' aria-label='Support contact options'>
          {contactOptions.map(([icon, tone, title, primary, description, href]) => <article className='support-contact-card' key={title}>
            <span className={`support-contact-icon ${tone}`}><SupportIcon name={icon} /></span><h2>{title}</h2><a href={href}>{primary}</a><p>{description}</p>
          </article>)}
        </section>

        <section className='support-content-grid'>
          <article className='support-panel support-faq-panel'>
            <header className='support-section-heading'><span className='support-heading-icon'><SupportIcon name='help' /></span><h2>Frequently Asked Questions</h2></header>
            <div className='support-faq-list'>{faqs.map(([question, answer]) => <article className='support-faq' key={question}><h3>{question}</h3><p>{stripNonAscii(answer)}</p></article>)}</div>
          </article>

          <aside className='support-side-panels'>
            <section className='support-panel support-hours-panel'>
              <header className='support-section-heading'><span className='support-heading-icon'><SupportIcon name='clock' /></span><h2>Support Hours</h2></header>
              <div className='support-hours-list'><div><span>Emergency Support</span><strong>24/7 Available</strong></div><div><span>Technical Support</span><strong>8:00 AM - 6:00 PM</strong></div><div><span>Training &amp; Onboarding</span><strong>Mon - Fri, 9:00 AM - 5:00 PM</strong></div></div>
            </section>
            <section className='support-panel support-links-panel'>
              <header className='support-section-heading'><h2>Quick Links</h2></header>
              <div className='support-quick-links'>{quickLinks.map(([icon, title, description]) => <a href={getQuickLinkHref(title)} key={title}><SupportIcon name={icon} /><span><strong>{title}</strong><small>{description}</small></span></a>)}</div>
            </section>
          </aside>
        </section>

        <section className='support-immediate' aria-label='Emergency assistance'>
          <h2>Need Immediate Assistance?</h2><p>For urgent flood-related emergencies or critical system issues, contact our 24/7<br className='support-wide-break' /> emergency hotline immediately.</p>
          <div><a className='support-call-button' href='tel:+63447911234'>Call Emergency Hotline</a><a className='support-request-button' href='mailto:support@ligtas.gov.ph?subject=LigTAS%20Support%20Request'>Send Support Request</a></div>
        </section>
      </main>
    </div>
  )
}

export default Support
