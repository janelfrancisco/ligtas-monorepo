import warning from './Assets/warning.png';
import { useState } from 'react';
import EndEmergencyDialog from './EndEmergencyDialog';

export default function EmergencyModeToggle({ className, mode, heading = 'b' }) {
  const [ending,setEnding]=useState(false);
  const { isEmergencyActive, isModeConfirmed, canChangeMode, toggleEmergency, loading, saving, error, refresh } = mode;
  const busy = loading || saving;
  const confirmed = isModeConfirmed ?? typeof isEmergencyActive === 'boolean';
  const retry = !confirmed || Boolean(error);
  const label = loading ? 'Checking mode…'
    : saving ? 'Saving…'
      : retry ? 'Retry status'
        : canChangeMode
          ? (isEmergencyActive ? 'End Emergency' : 'Activate Emergency')
          : (isEmergencyActive ? 'Emergency Mode' : 'Regular Mode');
  const status = loading ? 'Checking status…'
    : saving ? 'Saving…'
      : retry ? 'Status unavailable · Retry'
        : '';
  const Heading = heading === 'strong' ? 'strong' : 'b';

  if (confirmed && !retry && !canChangeMode) {
    return <div className={`${className}${isEmergencyActive ? ' is-active' : ''}`} role="status">
      <img src={warning} alt="" />
      <span><Heading>{label}</Heading>{status && <small>{status}</small>}</span>
    </div>;
  }

  const handleClick = () => {
    if (retry) {
      refresh();
    } else if (canChangeMode && isEmergencyActive) {
      setEnding(true);
    } else if (canChangeMode && window.confirm(`${label} for all LigTAS users?`)) {
      toggleEmergency(!isEmergencyActive);
    }
  };

  return <><button
    type="button"
    className={`${className}${isEmergencyActive ? ' is-active' : ''}`}
    disabled={busy}
    aria-busy={busy}
    aria-label={retry ? 'Refresh emergency mode status' : label}
    onClick={handleClick}
  >
    <img src={warning} alt="" />
    <span><Heading>{label}</Heading>{status && <small>{status}</small>}</span>
  </button>{ending&&<EndEmergencyDialog onClose={()=>setEnding(false)} onEnded={refresh}/>}</>;
}
