import React, { useCallback, useEffect, useRef, useState } from 'react';
import CenterActionDialog from '../Components/CenterActionDialog';
export default function useConfirmation() {
  const [options, setOptions] = useState(null);
  const pending = useRef(null);
  const finish = useCallback(accepted => { const resolve = pending.current; pending.current = null; setOptions(null); resolve?.(accepted); }, []);
  const cancel = useCallback(() => finish(false), [finish]);
  const accept = useCallback(() => finish(true), [finish]);
  const confirm = useCallback(options => new Promise(resolve => { pending.current?.(false); pending.current = resolve; setOptions(options); }), []);
  useEffect(() => () => pending.current?.(false), []);
  const dialog = options && <CenterActionDialog type="confirm" {...options} onClose={cancel} onConfirm={accept} />;
  return [confirm, dialog];
}
