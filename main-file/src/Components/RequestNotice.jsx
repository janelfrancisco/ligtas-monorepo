import './RequestNotice.css';
import { useEffect, useState } from 'react';
export default function RequestNotice() {
 const [message,setMessage] = useState('');
 useEffect(() => { const receive=event=>setMessage(event.detail); window.addEventListener('ligtas:notice',receive); return ()=>window.removeEventListener('ligtas:notice',receive); },[]);
 return message ? <div className="app-status-banner" role="status">{message}<button type="button" aria-label="Dismiss message" onClick={()=>setMessage('')}>Dismiss</button></div> : null;
}
