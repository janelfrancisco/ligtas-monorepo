import React from 'react'
//Login.css connection.
import './Login.css'

//Importing the Icons from the assets folder.
import id_badge from '../assets/id_badge.png'
import lock from '../assets/lock.png'
import arrow_right from '../assets/arrow_right.png'
import eye_private from '../assets/eye_private.png'
import eye_visible from '../assets/eye_visible.png'
import globe from '../assets/globe.png'
import interrogation from '../assets/interrogation.png'
import login from '../assets/login.jpg'

const Login = () => {
  return (
    //Login page structure.
    <div className='conainer'>
        <div className="header">
            <div className="text">Login</div>
            <div className="underline"></div>
        </div>
        <div className="inputs">
            <div className="input">
                <img src={id_badge} alt="" />
                <input type="email"/>
            </div>
            <div className="input">
                <img src={lock} alt="" />
                <input type="password"/>
            </div>
        </div>
    </div>
  )
}
export default Login
