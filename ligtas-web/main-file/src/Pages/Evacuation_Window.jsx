import useConfirmation from '../hooks/useConfirmation';
import { timestamp, centerStatus } from '../data/monitoring';
import { centerInformation } from '../Functions/centerDirectory';
import PhoneInput from '../Components/PhoneInput';
import { useEffect, useRef, useState } from 'react';
import '../Components/Evacuation_Window.css';
import { apiRequest } from '../api/client.js';
import {
  getEvacuationWindowData,
  isEscapeKey,
} from '../Functions/Evacuation_Window.js';
import { centerEditInitialValues, centerEditPayload, validateCenterEdit } from '../Functions/Evacuation_Center_Edit.js';
import { barangayOptions, formatBarangay } from '../data/barangays.js';

const iconPaths = {
  building: (
    <path d="M4.5 20.5h15M6.5 20.5V6.8c0-.7.4-1.2 1.1-1.5l3.4-1.4c.7-.3 1.5.2 1.5 1v15.6M13.5 8h4v12.5M9 8.5h1M9 12h1M9 15.5h1M15.4 11h.8M15.4 14h.8M15.4 17h.8" />
  ),
  pin: (
    <path d="M12 20.2s6-5.3 6-11a6 6 0 1 0-12 0c0 5.7 6 11 6 11Zm0-8.2a2.2 2.2 0 1 1 0-4.4 2.2 2.2 0 0 1 0 4.4Z" />
  ),
  clear: <path d="M4 5h10v14H4zM8 12h13m-4-4 4 4-4 4" />,
  close: <path d="m7 7 10 10M17 7 7 17" />,
  person: (
    <>
      <circle cx="12" cy="8" r="3.1" />
      <path d="M5.8 20c.7-3.7 3-5.6 6.2-5.6s5.5 1.9 6.2 5.6" />
    </>
  ),
  phone: <path d="M7 3.8h2.6l1.2 3.8-1.8 1.5a14.6 14.6 0 0 0 5.8 5.8l1.5-1.8 3.9 1.2v2.6c0 .8-.6 1.4-1.4 1.4C11.1 18.3 5.7 12.9 5.7 5.2c0-.8.6-1.4 1.3-1.4Z" />,
};

const WindowIcon = ({ name, className = '' }) => (
  <svg
    className={'evacuation-window__icon ' + className}
    viewBox="0 0 24 24"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {iconPaths[name]}
  </svg>
);

const Evacuation_Window = ({ center, onClose, canEdit = false, onSaveCenter, startInEditMode = false, confirmClose, onViewMap, canManageAttendance = canEdit }) => {
  const closeButtonRef = useRef(null);
  const checkoutPending = useRef(false);
  const [attendanceSnapshot, setAttendanceSnapshot] = useState(null);
  const [confirmCheckout, checkoutDialog] = useConfirmation();
  const [checkoutBusy,setCheckoutBusy] = useState(false);
  const [checkoutError,setCheckoutError] = useState('');
  const [checkoutNotice, setCheckoutNotice] = useState('');
  const [refreshToken, setRefreshToken] = useState(0);
  const liveCenter = [...center];
  if (attendanceSnapshot?.center?.id === center[8]) {
    const source = attendanceSnapshot.center;
    const state = attendanceSnapshot.reconciliation.state;
    const occupancySummary = attendanceSnapshot.occupancy ?? (state === 'matched'
      ? center[10]?.occupancySummary
      : { confirmed: attendanceSnapshot.activeOccupancy ?? null, available: null, state });
    liveCenter[0] = source.name || center[0]; liveCenter[1] = source.address || center[1];
    liveCenter[2] = source.capacity ?? source.maxCapacity;
    liveCenter[3] = source.occupied ?? source.currentOccupancy ?? source.occupancyCount;
    liveCenter[10] = {...source, occupancySummary};
    liveCenter[4]=centerStatus(liveCenter[10]);liveCenter[5]=({AVAILABLE:'available',FULL:'full','NEARLY FULL':'nearly-full',CLOSED:'closed'})[liveCenter[4]]||'unknown';
    liveCenter[6]=source.facilities||[];liveCenter[7]={person:source.contactPerson||'Not recorded',phone:source.contactNumber||'Not recorded'};liveCenter[9]=source.displayId||center[9];
  }
  const details = getEvacuationWindowData(liveCenter);
  const info = centerInformation(liveCenter);
  const capacityStatus=info.availability;
  const occupancyRate=info.percent;
  const [occupants, setOccupants] = useState([]);
  const [occupantsLoading, setOccupantsLoading] = useState(Boolean(details.id));
  const [occupantsError, setOccupantsError] = useState('');
  const [editing, setEditing] = useState(Boolean(startInEditMode));
  const [editSource, setEditSource] = useState(details.source);
  const [form, setForm] = useState(() => centerEditInitialValues(details.source));
  const [formErrors, setFormErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  const households = Object.values(occupants.reduce((groups,record)=>{
    const key=record.householdId||record.id;
    if(!groups[key])groups[key]={id:key,householdId:record.householdId,name:record.household,displayId:record.householdDisplayId||record.householdId||record.id,members:[],recorders:[]};
    const group=groups[key];
    if(record.recordedByName&&!group.recorders.includes(record.recordedByName))group.recorders.push(record.recordedByName);
    (record.members||[]).forEach((member,index)=>{const id=member.id||record.id+':'+index;if(!group.members.some(item=>item.key===id))group.members.push({...member,key:id,centerId:details.id,recordId:record.id,checkedInAt:record.checkedInAt});});
    return groups;
  },Object.create(null)));
  const activeCount=households.reduce((total,household)=>total+household.members.length,0);
  const checkout = async operation => {
    if (!canManageAttendance || checkoutPending.current || saving || occupantsLoading) return;
    checkoutPending.current = true;
    setCheckoutBusy(true);
    setCheckoutError('');
    setCheckoutNotice('');
    try {
      if (await operation()) {
        setOccupantsLoading(true);
        setRefreshToken(value => value + 1);
        window.dispatchEvent(new Event('ligtas:resource-changed'));
      }
    } catch (error) {
      setCheckoutError(error.message || 'Unable to complete checkout.');
      if (error.status === 409) setRefreshToken(value => value + 1);
    } finally {
      checkoutPending.current = false;
      setCheckoutBusy(false);
    }
  };
  const checkoutMember = member => checkout(async () => {
    if (!member?.id || !member.recordId || !member.centerId) return false;
    if (!await confirmCheckout({ title: 'Check out evacuee?', message: 'Check out only ' + member.name + '? Other household members will remain checked in.', confirmLabel: 'Check out' })) return false;
    await apiRequest('evacuation-centers/' + encodeURIComponent(member.centerId) + '/attendance/' + encodeURIComponent(member.recordId) + '/checkout',
      { method: 'POST', body: { memberIds: [member.id] } });
    return true;
  });
  const checkoutHousehold = household => checkout(async () => {
    const path = 'evacuation-centers/' + encodeURIComponent(details.id) + '/attendance/households/' + encodeURIComponent(household.householdId) + '/checkout';
    const preview = await apiRequest(path);
    if (preview?.householdId !== household.householdId || typeof preview.confirmation !== 'string' || !preview.members?.length) {
      throw new Error('The active household attendance could not be confirmed. Refresh before trying again.');
    }
    const accepted = await confirmCheckout({ title: 'Check out household?', confirmLabel: 'Check out household',
      message: <>Review the currently checked-in members. Attendance history will be kept.
        {preview.members.map(member => <span className="evacuation-window__checkout-member" key={member.memberId}>{member.name} · {member.centerName}</span>)}</> });
    if (!accepted) return false;
    const result = await apiRequest(path, { method: 'POST', body: { confirmation: preview.confirmation } });
    if (!['checked_out', 'already_processed'].includes(result?.status)) throw new Error('Checkout was not confirmed. Refresh before trying again.');
    return true;
  });
  const reliableAttendance = attendanceSnapshot?.center?.id === details.id
    && attendanceSnapshot.reconciliation.state === 'matched'
    && !info.needsReview
    && (attendanceSnapshot.occupancy?.confirmed ?? attendanceSnapshot.activeOccupancy) === activeCount
    && attendanceSnapshot.reconciliation.recordedMembers === activeCount
    && attendanceSnapshot.reconciliation.activeMembers === activeCount;
  const canClearCenter = canManageAttendance && activeCount > 0 && reliableAttendance
    && !occupantsLoading && !occupantsError && !checkoutBusy && !saving;
  const clearCenter = () => {
    if (!canClearCenter) return;
    return checkout(async () => {
      const path = 'evacuation-centers/' + encodeURIComponent(details.id) + '/attendance/clear';
      const preview = await apiRequest(path);
      if (preview?.centerId !== details.id || typeof preview.centerName !== 'string'
        || !Number.isSafeInteger(preview.householdCount) || preview.householdCount < 1
        || !Number.isSafeInteger(preview.memberCount) || preview.memberCount < 1
        || typeof preview.confirmation !== 'string' || !/^[0-9a-f]{64}$/.test(preview.confirmation)) {
        throw new Error('Active attendance could not be confirmed. Refresh the center before trying again.');
      }
      const accepted = await confirmCheckout({
        title: 'Clear Evacuation Center?', confirmLabel: 'Confirm Clear',
        message: <span className="evacuation-window__clear-preview">
          <strong data-no-translate>{preview.centerName}</strong>
          <span>Affected households: <b>{preview.householdCount}</b></span>
          <span>Members to check out: <b>{preview.memberCount}</b></span>
          <span>Household information and attendance history will be preserved.</span>
        </span>,
      });
      if (!accepted) return false;
      const result = await apiRequest(path, { method: 'POST', body: { confirmation: preview.confirmation } });
      if (!['checked_out', 'already_processed'].includes(result?.status)
        || result.checkedOutCount !== preview.memberCount || result.householdCount !== preview.householdCount) {
        throw new Error('The server did not confirm the center checkout. Refresh and retry.');
      }
      setCheckoutNotice('Evacuation center cleared. ' + result.checkedOutCount + ' members checked out.');
      return true;
    });
  };
  const memberCheckoutTarget = (household, member) => {
    if (!canManageAttendance || member.requiresReview || member.status !== 'Checked In') return null;
    const here = household.members.find(active => active.id === member.id);
    if (here || !canEdit) return here;
    const stay = member.history?.find(item => item.active);
    return stay && { id: member.id, name: member.name, recordId: stay.recordId, centerId: stay.centerId };
  };

  const startEditing = () => {
    setEditSource(details.source);
    setForm(centerEditInitialValues(details.source));
    setFormErrors({});
    setSaveError('');
    setEditing(true);
  };

  const saveChanges = async (event) => {
    event.preventDefault();
    if (saving || !details.id || !onSaveCenter) return;
    const currentStatus = centerEditInitialValues(editSource).status;
    const nextErrors = validateCenterEdit(form, details.occupied, currentStatus);
    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    if (form.status === 'CLOSED' && currentStatus !== 'CLOSED') {
      const confirmed = confirmClose ? await confirmClose() : window.confirm('Close this evacuation center? It will no longer accept new check-ins.');
      if (!confirmed) return;
    }

    setSaving(true);
    setSaveError('');
    try {
      await onSaveCenter(details.id, centerEditPayload(form, editSource));
      setEditing(false);setAttendanceSnapshot(null);setRefreshToken(value=>value+1);
    } catch (error) {
      setSaveError(error?.message || 'Unable to save evacuation center changes.');
    } finally {
      setSaving(false);
    }
  };

  const closeFromBackdrop = (event) => {
    if (!saving && !checkoutBusy && event.target === event.currentTarget) onClose();
  };

  useEffect(() => {
    let controller=null,disposed=false;
    setOccupants([]);setAttendanceSnapshot(null);setOccupantsError('');setOccupantsLoading(Boolean(details.id));
    if(!details.id)return undefined;
    const refresh=async()=>{
      if(controller||document.visibilityState==='hidden')return;
      controller=new AbortController();
      try {
        const result=await apiRequest('evacuation-centers/'+encodeURIComponent(details.id)+'/occupants?summary=1',{signal:controller.signal});
        if(!disposed){
          if(!result?.center||!Array.isArray(result.records)||!result.reconciliation)throw new Error('Update the backend to load active evacuee records.');
          setAttendanceSnapshot(result);setOccupants(result.records);setOccupantsError('');
        }
      }catch(error){if(!disposed&&error.name!=='AbortError')setOccupantsError(error.message||'Unable to load active records.');}
      finally{controller=null;if(!disposed)setOccupantsLoading(false);}
    };
    refresh();const timer=window.setInterval(refresh,15000);window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);
    return()=>{disposed=true;controller?.abort();window.clearInterval(timer);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);};
  },[details.id,refreshToken]);

  useEffect(() => {
    const previousBodyOverflow = document.body.style.overflow;
    const previousDocumentOverflow = document.documentElement.style.overflow;
    const handleKeyDown = (event) => {
      if (event.target?.closest?.('.ec-action-dialog')) return;
      if (isEscapeKey(event) && !saving && !checkoutBusy) {
        onClose();
      }
    };

    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousDocumentOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose,saving,checkoutBusy]);

  return (
    <div className="evacuation-window-backdrop" onMouseDown={closeFromBackdrop}>
      <section
        className="evacuation-window"
        role="dialog"
        aria-modal="true"
        aria-labelledby="evacuation-window-title"
        onMouseDown={event => event.stopPropagation()}
      >
        {checkoutDialog}<header className="evacuation-window__header">
          <div className="evacuation-window__heading">
            <p className="evacuation-window__eyebrow">
              <WindowIcon name="building" />
              Evacuation Center
            </p>
            <h2 id="evacuation-window-title" data-no-translate>{details.name}</h2>
            <p className="evacuation-window__record-id" data-no-translate>{details.displayId || details.id || 'ID not assigned'}</p>
            <span className={'evacuation-window__status evacuation-window__operational--' + info.operational.toLowerCase()}>
              {info.operational}
            </span>
          </div>

          <button
            ref={closeButtonRef}
            className="evacuation-window__close"
            type="button"
            onClick={onClose} disabled={saving||checkoutBusy}
            aria-label="Close evacuation center details"
          >
            <WindowIcon name="close" />
          </button>
        </header>

        {!editing && <div className="evacuation-window__body">
          <section className="evacuation-window__location-info" aria-label="Center location"><p><span>Address</span><strong>{details.location}</strong></p><p><span>Barangay</span><strong>{info.barangay}</strong></p><p><span>Last updated</span><strong>{info.updated||'Not recorded'}</strong></p></section>
          <section className="evacuation-window__section">
            <h3>Occupancy <span className={'ec-status-pill ec-tone-'+capacityStatus.toLowerCase().replaceAll(' ','-')} title='Capacity status is calculated from occupancy. Closed centers do not accept check-ins.'>{capacityStatus}</span></h3>
            <div className="evacuation-window__occupancy-card">
              {details.status === 'CLOSED' && details.source.deactivationReason && <p className="ec-deactivation-note" data-no-translate>{details.source.deactivationReason}</p>}
              <div className="evacuation-window__metrics">
                <div className="evacuation-window__metric">
                  <strong className="evacuation-window__metric--capacity">
                    {info.capacity ?? 'Not recorded'}
                  </strong>
                  <span>Capacity</span>
                </div>
                <div className="evacuation-window__metric">
                  <strong>{info.occupied ?? 'Unknown'}</strong>
                  <span>{info.needsReview ? 'Confirmed checked in' : 'Occupied'}</span>
                </div>
                <div className="evacuation-window__metric">
                  <strong className="evacuation-window__metric--available">
                    {info.spaces ?? 'Unknown'}
                  </strong>
                  <span>Available</span>
                </div>
              </div>

              <div className="evacuation-window__rate">
                <span>Occupancy rate</span>
                <strong>{occupancyRate === null ? 'Unknown' : occupancyRate+'%'}</strong>
              </div>
              {info.percent !== null && <div
                className={"evacuation-window__progress evacuation-window__progress--" + details.tone}
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={info.percent}
                aria-label={info.percent + '% occupied'}
              >
                <span style={{ width: info.percent + '%' }} />
              </div>}
            </div>
          </section>

          <section className="evacuation-window__section" aria-label="Active Evacuees">
            <div className="evacuation-window__records-heading"><h3>Active Evacuees {attendanceSnapshot&&<span className="evacuation-window__occupant-count">{activeCount}</span>}</h3><div className="evacuation-window__records-actions"><small>{households.length} {households.length===1?'household':'households'}</small>
              {canManageAttendance && activeCount > 0 && <button type="button" className="evacuation-window__clear-center" disabled={!canClearCenter}
                title={reliableAttendance ? 'Check out all active members at this center' : 'Attendance and occupancy must be confirmed before clearing this center'}
                onClick={clearCenter}><WindowIcon name="clear" />Clear Evacuation</button>}
            </div></div>
            {checkoutNotice && <p role="status" className="evacuation-window__occupant-note">{checkoutNotice}</p>}
            {checkoutError&&<p role="alert" className="evacuation-window__occupant-note">{checkoutError}</p>}
            {occupantsLoading&&<p className="evacuation-window__occupant-note" role="status">Loading active check-ins...</p>}
            {occupantsError&&<p role="alert" className="evacuation-window__occupant-note">{occupantsError}{attendanceSnapshot?' Showing the last successfully retrieved records.':''}</p>}
            {!occupantsLoading&&!occupantsError&&!occupants.length&&<p className="evacuation-window__occupant-note">No active household check-ins recorded.</p>}
            {attendanceSnapshot?.reconciliation.state==='legacy_or_unlinked'&&<p role="status" className="evacuation-window__reconciliation">Saved occupancy of {attendanceSnapshot.reconciliation.savedOccupancy} has no linked active check-in records. It may include legacy or unlinked occupants. The saved count is preserved pending reconciliation.</p>}
            {attendanceSnapshot&&['review_required','unknown'].includes(attendanceSnapshot.reconciliation.state)&&<p role="status" className="evacuation-window__reconciliation">Occupancy and attendance require review. {attendanceSnapshot.reconciliation.aliasMismatch?'Saved occupancy totals differ. ':''}Saved occupancy: {attendanceSnapshot.reconciliation.savedOccupancy??'Not recorded'}; recorded members: {attendanceSnapshot.reconciliation.recordedMembers}; active household members: {attendanceSnapshot.reconciliation.activeMembers}. No counts have been changed.</p>}
            <div className="evacuation-window__occupant-list">{households.map(household => {
              const roster = attendanceSnapshot?.households?.find(item => item.id === household.id);
              const barangay = roster?.barangayId ? formatBarangay(roster.barangayId) : '';
              const disabled = checkoutBusy || saving || occupantsLoading || Boolean(occupantsError);
              return <div className="evacuation-window__household-card" key={household.id} data-no-translate>
                <details>
                  <summary><span><strong>{roster?.name || household.name}</strong><small title={household.id}>{roster?.displayId || household.displayId}{barangay ? ' · ' + barangay : ''}</small></span>
                    <b>{household.members.length} at this center</b></summary>
                  {roster && <>
                    <div className="evacuation-window__household-meta"><span>{roster.head ? 'Household head: ' + roster.head : 'Household head not recorded'}</span>
                      <span>{roster.checkedInCount} of {roster.totalMembers} members checked in across all centers</span></div>
                    {roster.members.map(member => {
                      const target = memberCheckoutTarget(household, member);
                      return <div key={member.id} className="evacuation-window__member">
                        <div className="evacuation-window__occupant-person"><span><strong>{member.name}</strong><small>{member.status}</small>
                          {member.centerName && <small>{member.status === 'Checked In' ? 'Current center: ' : 'Previous center: '}{member.centerName}</small>}
                          <small>{member.checkedInAt != null ? 'Check-in: ' + timestamp(member.checkedInAt) : ''}{member.checkedOutAt != null ? ' · Check-out: ' + timestamp(member.checkedOutAt) : ''}</small>
                          {member.requiresReview && <small role="status">Attendance needs administrator review.</small>}</span>
                          {target && <button type="button" disabled={disabled} aria-label={'Check out '+member.name} onClick={() => checkoutMember(target)}>Check out</button>}
                        </div>
                        {member.history?.length > 0 && <details className="evacuation-window__member-history"><summary>{'Attendance history for ' + member.name}</summary>
                          {member.history.map(stay => <div key={stay.recordId + ':' + stay.centerId}><strong>{stay.centerName}</strong><small>Check-in: {timestamp(stay.checkedInAt)}</small>
                            <small>{stay.active ? 'Currently checked in' : 'Check-out: ' + timestamp(stay.checkedOutAt)}</small></div>)}</details>}
                      </div>;
                    })}
                  </>}
                  {household.members.filter(member => !roster?.members.some(item => item.id === member.id)).map(member =>
                    <div className="evacuation-window__occupant-person" key={member.key}><span>{member.name}{member.relationship && <small>{member.relationship}</small>}
                      <small>Checked In · Current center: {details.name}</small><small>Check-in: {timestamp(member.checkedInAt)}</small></span>
                      {canManageAttendance && member.id && <button type="button" disabled={disabled} aria-label={'Check out ' + member.name} onClick={() => checkoutMember(member)}>Check out</button>}
                    </div>)}
                  {household.recorders.length > 0 && <small>Checked in by: {household.recorders.join(', ')}</small>}
                </details>
                {canEdit && canManageAttendance && household.householdId && household.members.some(member => member.id) &&
                  <button type="button" className="evacuation-window__household-checkout" disabled={disabled} aria-label={'Check out household ' + household.name} onClick={() => checkoutHousehold(household)}>Check Out Household</button>}
              </div>;
            })}</div>
            <details className="evacuation-window__checkout-history">
              <summary>Check-out history</summary>
              {attendanceSnapshot?.checkoutHistory?.map(stay=><div className="evacuation-window__occupant-person" key={stay.recordId+':'+stay.memberId} data-no-translate><span>{stay.name}<small>{stay.household} · {stay.centerName}</small><small>Checked Out · Check-in: {timestamp(stay.checkedInAt)} · Check-out: {timestamp(stay.checkedOutAt)}</small></span></div>)}
              {!attendanceSnapshot?.checkoutHistory?.length&&<p className="evacuation-window__occupant-note">No check-out history recorded.</p>}
            </details>
          </section>

          <section className="evacuation-window__section">
            <h3>Contact</h3>
            <div className="evacuation-window__contact-card">
              <div className="evacuation-window__contact-row">
                <span className="evacuation-window__contact-icon evacuation-window__contact-icon--person">
                  <WindowIcon name="person" />
                </span>
                <div>
                  <span className="evacuation-window__contact-label">
                    Contact person
                  </span>
                  <strong>{details.contact.person}</strong>
                </div>
              </div>
              <div className="evacuation-window__contact-row">
                <span className="evacuation-window__contact-icon evacuation-window__contact-icon--phone">
                  <WindowIcon name="phone" />
                </span>
                <div>
                  <span className="evacuation-window__contact-label">
                    Contact number
                  </span>
                  <strong>{details.contact.phone}</strong>
                </div>
              </div>
            </div>
          </section>
        </div>}

        {editing && <form className="evacuation-window__edit-form" onSubmit={saveChanges} noValidate>
          <div className="evacuation-window__edit-grid">
            <label>Center name<input aria-label="Center name" value={form.name} onChange={event => setForm(current => ({ ...current, name: event.target.value }))} maxLength={200} /></label>
            {formErrors.name && <p className="evacuation-window__edit-error">{formErrors.name}</p>}
            <label>Complete address<input aria-label="Complete address" value={form.address} onChange={event => setForm(current => ({ ...current, address: event.target.value }))} maxLength={500} /></label>
            {formErrors.address && <p className="evacuation-window__edit-error">{formErrors.address}</p>}
            <label>Barangay<select aria-label="Center barangay" value={form.barangayId} onChange={event => setForm(current => ({ ...current, barangayId: event.target.value }))}><option value="">Select barangay</option>{barangayOptions.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
            {formErrors.barangayId && <p className="evacuation-window__edit-error">{formErrors.barangayId}</p>}
            <div className="evacuation-window__edit-pair">
              <label>Latitude<input aria-label="Center latitude" inputMode="decimal" value={form.latitude} onChange={event => setForm(current => ({ ...current, latitude: event.target.value }))} /></label>
              <label>Longitude<input aria-label="Center longitude" inputMode="decimal" value={form.longitude} onChange={event => setForm(current => ({ ...current, longitude: event.target.value }))} /></label>
            </div>
            {formErrors.coordinates && <p className="evacuation-window__edit-error">{formErrors.coordinates}</p>}
            <label>Total capacity<input aria-label="Total capacity" type="number" min="1" step="1" value={form.capacity} onChange={event => setForm(current => ({ ...current, capacity: event.target.value }))} /></label>
            <p className="evacuation-window__edit-hint">Current occupancy: {details.occupied}. Occupancy is managed by check-in and check-out records.</p>
            {formErrors.capacity && <p className="evacuation-window__edit-error">{formErrors.capacity}</p>}
            <label>Operational status<select aria-label="Operational status" value={form.status} onChange={event => setForm(current => ({ ...current, status: event.target.value }))}><option value="OPEN">Open</option><option value="CLOSED">Deactivated</option></select></label>
            {form.status === 'CLOSED' && <label>Deactivation reason<textarea maxLength={1500} readOnly={details.status === 'CLOSED'} required={details.status !== 'CLOSED'} value={form.deactivationReason} onChange={event => setForm(current => ({ ...current, deactivationReason: event.target.value }))} /></label>}
            {formErrors.deactivationReason && <p className="evacuation-window__edit-error">{formErrors.deactivationReason}</p>}
            {formErrors.status && <p className="evacuation-window__edit-error">{formErrors.status}</p>}
            <p className="evacuation-window__edit-hint">Full and nearly full availability is calculated from capacity and current occupancy.</p>
            <label>Contact person<input aria-label="Contact person" value={form.contactPerson} onChange={event => setForm(current => ({ ...current, contactPerson: event.target.value }))} maxLength={500} /></label>
            <label>Contact number<PhoneInput aria-label="Contact number" value={form.contactNumber} onChange={event => setForm(current => ({ ...current, contactNumber: event.target.value }))} /></label>
            {formErrors.contact && <p className="evacuation-window__edit-error">{formErrors.contact}</p>}

          </div>
          {saveError && <p className="evacuation-window__edit-error" role="alert">{saveError}</p>}
          <div className="evacuation-window__edit-actions"><button type="button" onClick={() => { setEditing(false); setFormErrors({}); setSaveError(''); }} disabled={saving||checkoutBusy}>Cancel</button><button className="primary" type="submit" disabled={saving||checkoutBusy}>{saving ? 'Saving…' : 'Save Changes'}</button></div>
        </form>}

        {!editing && <footer className="evacuation-window__actions">{onViewMap && <button type="button" onClick={onViewMap}>View on Map</button>}{canEdit && details.id && <button type="button" onClick={startEditing}>Edit Center</button>}</footer>}
      </section>
    </div>
  );
};

export default Evacuation_Window;
