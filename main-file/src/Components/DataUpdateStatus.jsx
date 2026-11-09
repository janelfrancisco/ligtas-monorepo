import {useEffect,useState} from 'react';
import './DataUpdateStatus.css';
export function dataConnectionState({lastSuccessfulAt,error,loading,autoRefreshEnabled}, {online=true,visible=true,now=Date.now()}={}) {
  if (!online) return 'Offline';
  if (error) return lastSuccessfulAt ? 'Connection Delayed' : 'Offline';
  if (!lastSuccessfulAt) return loading ? 'Connecting' : 'Unavailable';
  if (!visible) return 'Updates Paused';
  if (autoRefreshEnabled && now-lastSuccessfulAt > 45000) return 'Connection Delayed';
  return autoRefreshEnabled ? 'Live' : 'Updated';
}
export default function DataUpdateStatus({resource,showLocation=true}) {
  const [environment,setEnvironment] = useState(()=>({online:navigator.onLine,visible:document.visibilityState!=='hidden',now:Date.now()}));
  useEffect(()=>{
    const update=()=>setEnvironment({online:navigator.onLine,visible:document.visibilityState!=='hidden',now:Date.now()});
    const timer=window.setInterval(update,5000);
    window.addEventListener('online',update);window.addEventListener('offline',update);document.addEventListener('visibilitychange',update);
    return ()=>{window.clearInterval(timer);window.removeEventListener('online',update);window.removeEventListener('offline',update);document.removeEventListener('visibilitychange',update);};
  },[]);
  const state=dataConnectionState(resource,{...environment,now:Math.max(environment.now,Date.now())});
  const updated=resource.lastSuccessfulAt ? new Date(resource.lastSuccessfulAt) : null;
  const validTime=updated && Number.isFinite(updated.getTime());
  const time=validTime ? updated.toLocaleTimeString('en-US',{timeZone:'Asia/Manila',hour:'numeric',minute:'2-digit',hour12:true}) : null;
  const tooltip=resource.autoRefreshEnabled ? 'Data refreshes every 15 seconds while this page is visible. Time shown in Asia/Manila.' : 'Time of the last successful data retrieval in Asia/Manila.';
  return <div className="data-update-status">
    {showLocation && <span className="data-update-location">Balagtas, Bulacan</span>}
    <span className={'data-update-connection'+(state==='Live'?' is-live':'')} role="status" tabIndex={0} title={tooltip}>
      {state==='Live' && <i aria-hidden="true"/>}<span>{state}</span>
      {time && <><span aria-hidden="true"> · </span><span>Last updated: <time dateTime={updated.toISOString()}>{time}</time></span></>}
    </span>
  </div>;
}
