import React from 'react'
//Login.css connection.
import './Login.css'

//Importing the Icons from the assets folder.
import id_badge from '../Assets/id_badge.png'
import lock from '../Assets/lock.png'
import globe from '../Assets/globe.png'
import interrogation from '../Assets/interrogation.png'
import eye_visible from '../Assets/eye_visible.png'
import eye_private from '../Assets/eye_private.png'
import arrow_right from '../Assets/arrow_right.png'
import login from '../Assets/login.jpg'

const Login = () => {
    //Password visibility state.
    const [passwordVisible, setPasswordVisible] = React.useState(false);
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
                <div className="login-left"style={{ backgroundImage: `url(${login})` }}>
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
                    <form>
                       <label htmlFor="identifier">OFFICIAL IDENTIFIER</label>
                       <div className="input-group">
                            <img src={id_badge} alt="ID Badge Icon" className="input-icon" />
                            <input type="text" id="identifier" 
                            name="identifier" 
                            placeholder="Enter your email" required />
                       </div>
                          <label htmlFor="password">SECURE KEY</label>
                          <div className="input-group"><img src={lock} alt="Lock" className="input-icon" />
                          <input type={passwordVisible ? "text" : "password"} id="password" 
                          name="password" 
                          placeholder="Enter your password" required />
                          <img src={passwordVisible ? eye_visible : eye_private} 
                          alt="Toggle Password Visibility" 
                          className="eye-toggle" 
                          onClick={() => setPasswordVisible(!passwordVisible)} />
                        </div>
                        <a href="#" className="forgot">Forgot Password?</a>
                        <button type="submit" className="login-button">
                            LOGIN <img src={arrow_right} alt="Arrow Right Icon" className="arrow-icon" />
                        </button>
                    </form>
                    <p className="request-access">
                        New Offical? <a href="#">Request Control Access</a>
                    </p>
                </div>
            </div>
        </main>
    </div>
  );
};
export default Login;
//Main Login page component.