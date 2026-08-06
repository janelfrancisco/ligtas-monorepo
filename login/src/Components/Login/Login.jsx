import React from 'react'
//Login.css connection.
import './Login.css'

//Importing the Icons from the assets folder.
import id_badge from '../Assets/id_badge.png'
import lock from '../Assets/lock.png'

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
        <div className="forgot-password">Forgot Password?</div>
        <div className="submit-container">
            <div className="submit">Login</div>
        </div>
    </div>
  )
}
export default Login
