import React from 'react'
import { useNavigate } from 'react-router-dom'
//Login.css connection.
import '../Components/Login.css'

//Importing the Icons from the components assets folder.
import id_badge from '../Components/Assets/id_badge.png'
import lock from '../Components/Assets/lock.png'
import globe from '../Components/Assets/globe.png'
import interrogation from '../Components/Assets/interrogation.png'
import eye_visible from '../Components/Assets/eye_visible.png'
import eye_private from '../Components/Assets/eye_private.png'
import arrow_right from '../Components/Assets/arrow_right.png'
import login from '../Components/Assets/login.jpg'
import Request_Access from './Request_Access.jsx'
import { getPasswordInputType, toggleBoolean } from '../Functions/Login.js'
import { databasePaths, optionalDatabaseRequest, setAccessToken } from '../api/client.js'

const Login = () => {
    //Password visibility state.
    const [passwordVisible, setPasswordVisible] = React.useState(false);
    const [requestAccessOpen, setRequestAccessOpen] = React.useState(false);
    const [formError, setFormError] = React.useState('');
    const navigate = useNavigate();
    const [submitting, setSubmitting] = React.useState(false);
    React.useEffect(() => { setAccessToken(null); }, []);
    const signIn = async (event) => {
        event.preventDefault();
        if (submitting) return;
        setSubmitting(true);
        setFormError('');
        try {
            const credentials = Object.fromEntries(new FormData(event.currentTarget));
            const session = await optionalDatabaseRequest(databasePaths.auth.login, { method: 'POST', body: credentials });
            if (!session?.accessToken && !session?.token) throw new Error('The server did not return a valid session.');
            setAccessToken(session?.accessToken || session?.token);
            navigate('/Dashboard');
        } catch (error) {
            setFormError(error.message || 'Unable to sign in. Please try again.');
        } finally { setSubmitting(false); }
    };
    const requestAccess = (request) => optionalDatabaseRequest(databasePaths.auth.accessRequests, { method: 'POST', body: request });
  return (
    //Login page structure.
    <div className="Login-page">
        <header className="navbar">
            <h1 className="logo">LIGTAS</h1>
            <div className="nav-icons">
                <img src={globe} alt="Globe Icon" className="icon" />
                <img src={interrogation} alt="Interrogation Icon" className="icon"/>
            </div>
        </header>
        <main className="login-container">
            <div className="login-card">
                <div className="login-left" style={{ backgroundImage: `url(${login})` }}>
                    <div className="overlay">
                        <h2>Stay Alert. Stay Safe with LigTAS</h2>
                        <p>
                            Stay proactive, stay connected, and let's face every challenge
                            with the assurance that we are prepared, protected, and united.
                        </p>
                    </div>
                </div>
                <div className="login-right">
                    <h2>LigTAS LGU Control</h2>
                    <p className="subtext">BALAGTAS, BULACAN</p>
                    <form onSubmit={signIn}>
                       <label htmlFor="identifier">OFFICIAL IDENTIFIER</label>
                       <div className="input-group">
                            <img src={id_badge} alt="ID Badge Icon" className="input-icon" />
                            <input type="text" id="identifier" 
                            name="identifier" autoComplete="username" 
                            placeholder="Enter your email" required />
                       </div>
                          <label htmlFor="password">SECURE KEY</label>
                          <div className="input-group"><img src={lock} alt="Lock" className="input-icon" />
                          <input type={getPasswordInputType(passwordVisible)} id="password" 
                          name="password" autoComplete="current-password" 
                          placeholder="Enter your password" required />
                          <img src={passwordVisible ? eye_visible : eye_private} 
                          alt="Toggle Password Visibility" 
                          className="eye-toggle" 
                          onClick={() => setPasswordVisible(toggleBoolean)} />
                        </div>
                        <a href="/forgot-password" className="forgot">Forgot Password?</a>
                        <button type="submit" className="login-button" disabled={submitting} aria-busy={submitting}>
                            {submitting ? 'SIGNING IN…' : 'LOGIN'} <img src={arrow_right} alt="Arrow Right Icon" className="arrow-icon" />
                        </button>
                        {formError && <p role="alert">{formError}</p>}
                    </form>
                    <p className="request-access">
                        New Official? <button type="button" className="request-access-trigger" onClick={() => setRequestAccessOpen(true)}>Request Control Access</button>
                    </p>
                </div>
            </div>
        </main>
        {requestAccessOpen && <Request_Access onClose={() => setRequestAccessOpen(false)} onSubmit={requestAccess} />}
    </div>
  );
};
export default Login;
//Main Login page component.
