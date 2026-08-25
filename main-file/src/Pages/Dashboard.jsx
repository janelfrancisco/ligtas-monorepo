import React from 'react'
import '../Components/Dashboard.css'

/* Importing the Icons from the components assets folder.*/
import shield from '../Components/Assets/shield.png'
import layoutfluid from '../Components/Assets/layoutfluid.png'
import map from '../Components/Assets/map.png'
import document from '../Components/Assets/document.png'
import stats from '../Components/Assets/stats.png'
import bell from '../Components/Assets/bell.png'
import apartment from '../Components/Assets/apartment.png'
import users from '../Components/Assets/users.png'
import user from '../Components/Assets/user.png'
import clipboard from '../Components/Assets/clipboard.png'
import interrogation from '../Components/Assets/interrogation.png'
import settings from '../Components/Assets/settings.png'
import exit from '../Components/Assets/exit.png'
import search from '../Components/Assets/search.png'
import warning from '../Components/Assets/warning.png'
{/*import car from '../Components/Assets/car.png'
import home from '../Components/Assets/home.png'
import maker from '../Components/Assets/marker.png'
import octagon_exclamation from '../Components/Assets/octagon_exclamation.png'
import raindrops from '../Components/Assets/raindrops.png'
import truck_moving from '../Components/Assets/truck_moving.png'*/}

const Dashboard = () => {
  return (
    <div className="dashboard">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="logo-section">
          <img src={shield} alt="icon" />
          <h2 className="logo-text">LigTAS</h2>
          <p className="subtext">Admin Panel</p>
        </div>

        <nav className="nav-menu">
          <ul>
            <li className="active">
              <img src={layoutfluid} alt="Dashboard"/> Dashboard
            </li>
            <li>
              <img src={map} alt="Map Monitoring"/> Map Monitoring
            </li>
            <li>
              <img src={document} alt="Reports Management"/> Reports Management
            </li>
            <li>
              <img src={stats} alt="Reports & Analytics"/> Reports & Analysis
            </li>
            <li>
              <img src={bell} alt="Alerts Management"/> Alerts Management
            </li>
            <li>
              <img src={apartment} alt="Evacuation Center"/> Evacuation Centers
            </li>
            <li>
              <img src={users} alt="User Management"/> User Management
            </li>
            <li>
              <img src={clipboard} alt="Audit Logs"/> Audit Logs
            </li>
          </ul>
        </nav>

        <div className="sidebar-footer">
          <button><img src={interrogation} alt="Support"/> Support</button>
          <button><img src={settings} alt="Settings"/> Settings</button>
          <button><img src={exit} alt="Logout"/> Logout</button>
        </div>
      </aside>

      {/* Header */}
      <header className="header">
        <div className="search-bar">
          <img src={search} alt="Search"/>
          <input type="text" placeholder='Search Reports, Alerts, Users, Locations...' />
        </div>
        <div className="heder-right">
          <button className="emergency-btn">
            <img src={warning} alt="Emergency"/>
            <div className="emergency-text">
              <span className="title">
                Activate Emergency
              </span>
              <span className="subtext">
                Trigger alerts and evacuation protocols
              </span>
            </div>
          </button>
          <div className="notifications">
            <img src={bell} alt="Notifications"/>
            <span className="notif-count">2</span>
          </div>
          <div className="user-profile">
            <img src={user} alt="User" className="avatar"/>
          </div>
          <h4 className="admin-user">Admin User</h4>
          <p className="user-title">System Administrator</p>
        </div>
      </header>
      {/*Main Content */}

    </div>
  )
}
export default Dashboard