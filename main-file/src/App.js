import { getAccessToken, getSessionUser } from './api/client';
import './App.css';
import RequestNotice from './Components/RequestNotice';
import { BrowserRouter as Router, Navigate, Routes, Route, Outlet } from 'react-router-dom';
import Login from './Pages/Login.jsx';
import Dashboard from './Pages/Dashboard.jsx';
import Map_Monitoring from './Pages/Map_Monitoring.jsx';
import Reports_Management from './Pages/Reports_Management.jsx';
import Alerts_Management from './Pages/Alerts_Management.jsx';
import Evacuation_Centers from './Pages/Evacuation_Centers.jsx';
import User_Management from './Pages/User_Management.jsx';
import Audit_Logs from './Pages/Audit_logs.jsx';
import Settings from './Pages/Settings.jsx';
import SettingsErrorBoundary from './Components/SettingsErrorBoundary.jsx';
import Reports_Analytics from './Pages/Reports_Analytics.jsx';
import './Components/UiConsistency.css';
import { PreferencesProvider } from './contexts/PreferencesContext.jsx';
import './Components/Theme.css';
import './Components/SystemPolish.css';
import './Components/KeyMetrics.css';
import './Components/TableActions.css';
import AuthenticatedActivity from './Components/AuthenticatedActivity.jsx';

function RequireSession() {
  return getAccessToken() ? <PreferencesProvider><AuthenticatedActivity /><Outlet /></PreferencesProvider> : <Navigate to="/Login" replace />;
}

function RequireAuditAccess({children}) { return ['SUPER_ADMIN','LGU_ADMIN'].includes(getSessionUser()?.role) ? children : <Navigate to="/Dashboard" replace/>; }

function App() {
  return (
    <Router>
      <RequestNotice />
      <Routes>
        <Route path="/" element={<Navigate to="/Login" replace />}/>
        <Route path="/Login" element={<Login/>}/>
        <Route element={<RequireSession />}>
          <Route path="/User_Management" element={<User_Management/>}/>
          <Route path="/Settings" element={<SettingsErrorBoundary><Settings/></SettingsErrorBoundary>}/>
          <Route path="/Dashboard" element={<Dashboard/>}/>
          <Route path="/Map_Monitoring" element={<Map_Monitoring/>}/>
          <Route path="/Reports_Management" element={<Reports_Management/>}/>
          <Route path="/Reports_Analytics" element={<Reports_Analytics/>}/>
          <Route path="/Alerts_Management" element={<Alerts_Management/>}/>
          <Route path="/Evacuation_Centers" element={<Evacuation_Centers/>}/>
          <Route path="/Audit_Logs" element={<RequireAuditAccess><Audit_Logs/></RequireAuditAccess>}/>
        </Route>
        <Route path="*" element={<Navigate to="/Login" replace />}/>
      </Routes>
    </Router>
  );
}

export default App;
