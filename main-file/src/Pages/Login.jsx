import brandLogo from '../Components/Assets/ligtas-logo.png';
import React from 'react'
import { useNavigate } from 'react-router-dom'
//Login.css connection.
import '../Components/Login.css'

//Importing the Icons from the components assets folder.
import interrogation from '../Components/Assets/interrogation.png'
import eye_visible from '../Components/Assets/eye_visible.png'
import eye_private from '../Components/Assets/eye_private.png'
import login from '../Components/Assets/login.jpg'
import Request_Access from './Request_Access.jsx'
import { getPasswordInputType, toggleBoolean } from '../Functions/Login.js'
import { databasePaths, getAccessToken, optionalDatabaseRequest, setAccessToken, setSessionUser } from '../api/client.js'

const Login = () => {
    //Password visibility state.
    const [passwordVisible, setPasswordVisible] = React.useState(false);
    const [requestAccessOpen, setRequestAccessOpen] = React.useState(false);
    const [helpOpen, setHelpOpen] = React.useState(false);
    const helpButtonRef = React.useRef(null);
    const helpCloseRef = React.useRef(null);
    React.useEffect(() => {
        if (!helpOpen) return;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        helpCloseRef.current?.focus();
        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                setHelpOpen(false);
            }
            // Close is the modal's only interactive control.
            if (event.key === 'Tab') {
                event.preventDefault();
                helpCloseRef.current?.focus();
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', handleKeyDown);
            helpButtonRef.current?.focus();
        };
    }, [helpOpen]);
    const [fieldErrors, setFieldErrors] = React.useState({});
    const [identifier, setIdentifier] = React.useState('');
    const [forgotPasswordOpen, setForgotPasswordOpen] = React.useState(false);
    const [resetSubmitting, setResetSubmitting] = React.useState(false);
    const [resetMessage, setResetMessage] = React.useState('');
    const [resetError, setResetError] = React.useState('');
    const identifierInputRef = React.useRef(null);
    const resetEmailRef = React.useRef(null);
    React.useEffect(() => {
        const input = forgotPasswordOpen ? resetEmailRef.current : identifierInputRef.current;
        input?.focus();
    }, [forgotPasswordOpen]);
    const navigate = useNavigate();
    const [submitting, setSubmitting] = React.useState(false);
    React.useEffect(() => { if (typeof getAccessToken === 'function' && getAccessToken()) void optionalDatabaseRequest('auth/logout',{method:'POST',timeoutMs:8000}).catch(()=>{});setAccessToken(null); }, []);
    const signIn = async (event) => {
        event.preventDefault();
        if (submitting) return;
        const credentials = Object.fromEntries(new FormData(event.currentTarget));
        const errors = {};
        if (!identifier.trim()) errors.identifier = 'Enter your email address.';
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier.trim())) errors.identifier = 'Enter a valid email address.';
        if (!credentials.password) errors.password = 'Enter your password.';
        setFieldErrors(errors);
        if (Object.keys(errors).length) {
            document.getElementById(errors.identifier ? 'identifier' : 'password')?.focus();
            return;
        }
        setSubmitting(true);
        try {
            const session = await optionalDatabaseRequest(databasePaths.auth.login, { method: 'POST', body: credentials });
            if (!session?.accessToken && !session?.token) throw new Error('The server did not return a valid session.');
            setAccessToken(session?.accessToken || session?.token);
            setSessionUser(session?.user || null);
            navigate('/Dashboard');
        } catch (error) {
            const message = error.message || 'Unable to sign in. Please try again.';
            const invalidCredentials = error.status === 401 && /email or password|credentials/i.test(message);
            setFieldErrors(invalidCredentials ? { identifier: message, password: message } : { identifier: message });
            document.getElementById(invalidCredentials ? 'password' : 'identifier')?.focus();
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
            setResetMessage('A reset link has been sent to your registered email. Check your inbox and spam folder.');
        } catch (error) {
            setResetError(error.message || 'Unable to send a password reset link. Please try again.');
        } finally { setResetSubmitting(false); }
    };
  return (
    //Login page structure.
    <div className={`Login-page${forgotPasswordOpen ? ' is-resetting-password' : ''}`}>
        <header className="navbar">
            <h1 className="logo"><img src={brandLogo} alt="LigTAS" /></h1>
            <div className="nav-icons">
                <button ref={helpButtonRef} type="button" className="login-help-trigger" aria-label="Login help" aria-haspopup="dialog" onClick={() => setHelpOpen(true)}><img src={interrogation} alt="" /></button>
            </div>
        </header>
        <main className="login-container">
            <div className="login-card">
                <div className="login-left" style={{ backgroundImage: `url(${login})` }}>
                    <div className="overlay">
                        <h2>Stay Alert. Stay Safe with LigTAS</h2>
                        <p>
                            Flood monitoring and emergency coordination for Balagtas.
                        </p>
                    </div>
                </div>
                <div className="login-right">
                    <h2>{forgotPasswordOpen ? 'Reset your password' : 'LigTAS LGU Dashboard'}</h2>
                    <p className={forgotPasswordOpen ? 'reset-intro' : 'subtext'}>{forgotPasswordOpen ? 'Enter your account email to receive a reset link.' : 'BALAGTAS, BULACAN'}</p>
                    {!forgotPasswordOpen && <form className="login-signin-form" onSubmit={signIn} noValidate>
                       <label htmlFor="identifier">EMAIL ADDRESS</label>
                       <div className="input-group">
                            <input ref={identifierInputRef} type="email" id="identifier" value={identifier} onChange={(event) => { setIdentifier(event.target.value); setFieldErrors({}); }} aria-invalid={Boolean(fieldErrors.identifier)} aria-describedby={fieldErrors.identifier ? "identifier-error" : undefined}
                            name="identifier" autoComplete="username"
                            placeholder="Enter your email" required />
                       </div>
                       {fieldErrors.identifier && <p id="identifier-error" className="login-field-error" role="alert">{fieldErrors.identifier}</p>}
                          <label htmlFor="password">PASSWORD</label>
                          <div className="input-group">
                          <input type={getPasswordInputType(passwordVisible)} id="password"
                          name="password" autoComplete="current-password" aria-invalid={Boolean(fieldErrors.password)} aria-describedby={fieldErrors.password ? "password-error" : undefined} onChange={() => setFieldErrors({})}
                          placeholder="Enter your password" required />
                          <button type="button" className="eye-toggle" aria-label={passwordVisible ? 'Hide password' : 'Show password'} aria-pressed={passwordVisible} onClick={() => setPasswordVisible(toggleBoolean)}><img src={passwordVisible ? eye_visible : eye_private} alt="" /></button>
                        </div>
                        {fieldErrors.password && <p id="password-error" className="login-field-error" role="alert">{fieldErrors.password}</p>}
                        <button type="button" className="forgot" onClick={() => { setForgotPasswordOpen((open) => !open); setResetMessage(''); setResetError(''); }}>Forgot Password?</button>
                        <button type="submit" className="login-button" disabled={submitting} aria-busy={submitting}>
                            {submitting ? 'Signing in...' : 'Login'}
                        </button>
                    </form>}
                    {forgotPasswordOpen && <section className="forgot-password-panel" aria-label="Reset your password">
                        <form onSubmit={sendPasswordReset}>
                            <label htmlFor="reset-email">EMAIL ADDRESS</label>
                            <input ref={resetEmailRef} type="email" id="reset-email" value={identifier} onChange={(event) => { setIdentifier(event.target.value); setResetError(''); setResetMessage(''); }} aria-invalid={Boolean(resetError)} aria-describedby={resetError ? "reset-email-error" : undefined} placeholder="name@example.com" autoComplete="email" required />
                            {resetError && <p id="reset-email-error" className="forgot-error login-field-error" role="alert">{resetError}</p>}
                            <button type="submit" disabled={resetSubmitting} aria-busy={resetSubmitting}>{resetSubmitting ? 'Sending...' : 'Send reset link'}</button>
                            <button type="button" className="forgot-back" onClick={() => setForgotPasswordOpen(false)}>Back to login</button>
                        </form>
                        {resetMessage && <p className="forgot-success" role="status">{resetMessage}</p>}
                    </section>}
                    {!forgotPasswordOpen && <p className="request-access">
                        New Official? <button type="button" className="request-access-trigger" onClick={() => setRequestAccessOpen(true)}>Request Access</button>
                    </p>}
                </div>
            </div>
        </main>
        {helpOpen && <div className="login-help-backdrop">
            <section className="login-help-dialog" role="dialog" aria-modal="true" aria-labelledby="login-help-title">
                <h2 id="login-help-title">Login help</h2>
                <section>
                    <h3>Signing in</h3>
                    <p>Enter your registered email address and password, then select Login. New officials can select Request Access to apply for an account.</p>
                </section>
                <section>
                    <h3>Password recovery</h3>
                    <p>Select Forgot Password?, enter your account email, and choose Send reset link. Check your inbox and spam folder, then follow the link to reset your password.</p>
                </section>
                <section>
                    <h3>Account assistance</h3>
                    <p>Contact your LGU system administrator for account approval, sign-in issues, or help accessing your registered email. Provide your name, barangay or office, and registered email so they can identify your account.</p>
                </section>
                <footer><button ref={helpCloseRef} type="button" onClick={() => setHelpOpen(false)}>Close</button></footer>
            </section>
        </div>}
        {requestAccessOpen && <Request_Access onClose={() => setRequestAccessOpen(false)} onSubmit={requestAccess} />}
    </div>
  );
};
export default Login;
//Main Login page component.
