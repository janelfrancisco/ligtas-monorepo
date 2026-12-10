import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api/client';
import './UserDetail_Window.css';
import './EndEmergencyDialog.css';

export default function EndEmergencyDialog({ onClose, onEnded }) {
  const [summary,setSummary]=useState(null),[error,setError]=useState(''),[selected,setSelected]=useState([]);
  const [confirming,setConfirming]=useState(false),[busy,setBusy]=useState(false),[attempt,setAttempt]=useState(0);
  const cancel=useRef(null),pending=useRef(false);
  useEffect(()=>{
    const controller=new AbortController();cancel.current?.focus();
    apiRequest('emergency-mode/summary',{signal:controller.signal}).then(value=>{if(!controller.signal.aborted){setSummary(value);setError('');}})
      .catch(reason=>{if(!controller.signal.aborted)setError(reason.message||'Emergency operations could not be verified.');});
    return()=>controller.abort();
  },[attempt]);
  const end=async()=>{
    if(pending.current||!summary?.active)return;
    pending.current=true;setBusy(true);setError('');
    try{
      const result=await apiRequest('emergency-mode/end',{method:'POST',body:{expectedRevision:summary.revision,reviewToken:summary.reviewToken,alertIds:selected}});
      if(result?.active!==false)throw new Error('Emergency closure was not confirmed. Refresh before retrying.');
      window.dispatchEvent(new Event('ligtas:resource-changed'));
      await onEnded();onClose();
    }catch(reason){setError(reason.message||'Unable to end emergency operations.');setConfirming(false);if(reason.status===409){setSummary(null);setSelected([]);setAttempt(value=>value+1);}}
    finally{pending.current=false;setBusy(false);}
  };
  return <div className="udw-backdrop end-emergency-backdrop"><section className="udw-window end-emergency" role="alertdialog" aria-modal="true" aria-labelledby="end-emergency-title" onKeyDown={event=>{if(event.key==='Escape'&&!busy)onClose();}}>
    <header className="end-emergency__header">
    <h2 id="end-emergency-title">End Emergency</h2>
    <p>Review outstanding operations. Reports, household information, attendance history and Activity Logs will be retained. Evacuated members will remain checked in.</p>
    </header><div className="end-emergency__body">
    {error&&<p role="alert" className="data-error">{error}</p>}
    {!summary&&!error&&<p role="status">Verifying emergency operations…</p>}
    {summary&&<>
      <p>{summary.activeFloodReports} active flood reports · {summary.activeAlertCount} active alerts · {summary.checkedInMembers} checked-in members</p>
      <ul className="end-emergency__centers">{summary.centers.map(center=><li key={center.id}>
        {center.name} · {center.confirmedOccupancy ?? center.checkedInMembers} {center.confirmedOccupancy == null ? 'recorded' : 'confirmed'} checked in
        {center.available != null ? ' · ' + center.available + ' available' : ''}
        {center.occupancyState && center.occupancyState !== 'matched' ? ' · occupancy needs review (saved ' + (center.savedOccupancy ?? 'unknown') + ')' : ''}
      </li>)}</ul>
      <fieldset disabled={busy||confirming}><legend>Choose active alerts to close (optional)</legend>
        <div className="end-emergency__alerts">{summary.alerts.map(alert=><label key={alert.id} className="end-emergency__alert"><input type="checkbox" checked={selected.includes(alert.id)} onChange={event=>setSelected(current=>event.target.checked?[...current,alert.id]:current.filter(id=>id!==alert.id))}/><span>{alert.displayId||alert.id} · {alert.title}</span></label>)}</div>
      </fieldset>
      {confirming&&<p role="status">Confirm ending Emergency Mode and closing {selected.length} selected alerts? Unresolved reports and all active check-ins will remain unchanged.</p>}
      {!summary.active&&<p role="status">Emergency Mode has already ended.</p>}
    </>}
    </div><footer className="udw-actions end-emergency__footer"><button type="button" ref={cancel} disabled={busy} onClick={onClose}>Cancel</button>
      {!summary&&error&&<button type="button" onClick={()=>{setError('');setAttempt(value=>value+1);}}>Retry summary</button>}
      {summary?.active&&(confirming?<button type="button" className="danger" disabled={busy} onClick={end}>{busy?'Ending…':'Confirm End Emergency'}</button>:<button type="button" className="danger" disabled={!!error} onClick={()=>setConfirming(true)}>End Emergency</button>)}
    </footer>
  </section></div>;
}
