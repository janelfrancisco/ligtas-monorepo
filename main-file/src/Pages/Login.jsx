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
import { databasePaths, optionalDatabaseRequest, setAccessToken, setSessionUser } from '../api/client.js'

const Login = () => {
    //Password visibility state.
    const [passwordVisible, setPasswordVisible] = React.useState(false);
    const [requestAccessOpen, setRequestAccessOpen] = React.useState(false);
    const [formError, setFormError] = React.useState('');
    const [identifier, setIdentifier] = React.useState('');
    const [forgotPasswordOpen, setForgotPasswordOpen] = React.useState(false);
    const [resetSubmitting, setResetSubmitting] = React.useState(false);
    const [resetMessage, setResetMessage] = React.useState('');
    const [resetError, setResetError] = React.useState('');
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
            setSessionUser(session?.user || null);
            navigate(session?.user?.role === 'SUPER_ADMIN' ? '/User_Management' : '/Dashboard');
        } catch (error) {
            setFormError(error.message || 'Unable to sign in. Please try again.');
        } finally { setSubmitting(false); }
    };
    const requestAccess = (request) => optionalDatabaseRequest(databasePaths.auth.accessRequests, { method: 'POST', body: request });
    const sendPasswordReset = async (event) => {
        event.preventDefault();
        if (resetSubmitting) return;
        setResetSubmitting(true);
        setResetMessage('');
        setResetError('');
        try {
            await optionalDatabaseRequest(databasePaths.auth.passwordReset, { method: 'POST', body: { email: identifier.trim() } });
            setResetMessage('If an account matches that email, Firebase will send a password reset link. Check your inbox and spam folder.');
        } catch (error) {
            setResetError(error.message || 'Unable to send a password reset link. Please try again.');
        } finally { setResetSubmitting(false); }
    };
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
                            <input type="email" id="identifier" value={identifier} onChange={(event) => setIdentifier(event.target.value)}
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
                        <button type="button" className="forgot" onClick={() => { setForgotPasswordOpen((open) => !open); setResetMessage(''); setResetError(''); }}>Forgot Password?</button>
                        <button type="submit" className="login-button" disabled={submitting} aria-busy={submitting}>
                            {submitting ? 'SIGNING IN…' : 'LOGIN'} <img src={arrow_right} alt="Arrow Right Icon" className="arrow-icon" />
                        </button>
                        {formError && <p role="alert">{formError}</p>}
                    </form>
                    {forgotPasswordOpen && <section className="forgot-password-panel" aria-label="Reset your password">
                        <p>Enter your official email and we’ll send a reset link if it matches an account.</p>
                        <form onSubmit={sendPasswordReset}>
                            <label htmlFor="reset-email">EMAIL ADDRESS</label>
                            <input type="email" id="reset-email" value={identifier} onChange={(event) => setIdentifier(event.target.value)} placeholder="name@example.com" autoComplete="email" required />
                            <button type="submit" disabled={resetSubmitting}>{resetSubmitting ? 'SENDING…' : 'SEND RESET LINK'}</button>
                            <button type="button" className="forgot-back" onClick={() => setForgotPasswordOpen(false)}>Back to login</button>
                        </form>
                        {resetError && <p className="forgot-error" role="alert">{resetError}</p>}
                        {resetMessage && <p className="forgot-success" role="status">{resetMessage}</p>}
                    </section>}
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
