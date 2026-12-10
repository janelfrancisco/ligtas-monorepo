import '@testing-library/jest-dom';
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import EvacuationWindow from './Evacuation_Window';
import { apiRequest } from '../api/client.js';

jest.mock('../api/client.js', () => ({ apiRequest: jest.fn() }));

const rawCenter = {
  id: 'center-1', displayId: 'EVC0001', name: 'Balagtas Gym', address: 'Town Plaza',
  barangayId: 'barangay_borol_1st', latitude: 14.8187, longitude: 120.9054,
  capacity: 19999, occupied: 0, status: 'OPEN', facilities: ['Restrooms'], updatedAt: '2026-11-09T00:00:00.000Z',
};
const center = [rawCenter.name, rawCenter.address, rawCenter.capacity, rawCenter.occupied, 'AVAILABLE', 'available', rawCenter.facilities, { person: 'Manager', phone: '09170000000' }, rawCenter.id, rawCenter.displayId, rawCenter];

beforeEach(() => { apiRequest.mockResolvedValue({center:rawCenter,records:[],reconciliation:{state:'matched',savedOccupancy:0,recordedMembers:0,activeMembers:0}}); });

test('only the authorized caller sees Edit Center and the form is prefilled from saved center data', async () => {
  const { rerender } = render(<EvacuationWindow center={center} onClose={jest.fn()} canEdit={false} />);
  await screen.findByText('No active household check-ins recorded.');
  expect(screen.queryByRole('button', { name: 'Edit Center' })).not.toBeInTheDocument();
  rerender(<EvacuationWindow center={center} onClose={jest.fn()} canEdit />);
  fireEvent.click(screen.getByRole('button', { name: 'Edit Center' }));
  expect(screen.getByLabelText('Center name')).toHaveValue('Balagtas Gym');
  expect(screen.getByLabelText('Complete address')).toHaveValue('Town Plaza');
  expect(screen.getByLabelText('Center barangay')).toHaveValue('barangay_borol_1st');
  expect(screen.getByLabelText('Total capacity')).toHaveValue(19999);
});

test('saving a center sends configured capacity and expected update version without occupancy edits', async () => {
  const onSaveCenter = jest.fn().mockResolvedValue({ ...rawCenter, capacity: 20000, maxCapacity: 20000 });
  render(<EvacuationWindow center={center} onClose={jest.fn()} canEdit onSaveCenter={onSaveCenter} />);
  await screen.findByText('No active household check-ins recorded.');
  fireEvent.click(screen.getByRole('button', { name: 'Edit Center' }));
  fireEvent.change(screen.getByLabelText('Total capacity'), { target: { value: '20000' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
  await waitFor(() => expect(onSaveCenter).toHaveBeenCalled());
  const [id, payload] = onSaveCenter.mock.calls[0];
  expect(id).toBe('center-1');
  expect(payload.capacity).toBe(20000);
  expect(payload.expectedUpdatedAt).toBe(rawCenter.updatedAt);
  expect(payload).not.toHaveProperty('occupied');
});

test('legacy occupancy remains visible with a reconciliation notice and header metadata moves into the body',async()=>{
 apiRequest.mockResolvedValue({center:{...rawCenter,occupied:12,currentOccupancy:12,occupancyCount:12},records:[],reconciliation:{state:'legacy_or_unlinked',savedOccupancy:12,recordedMembers:0,activeMembers:0}});
 render(<EvacuationWindow center={center} onClose={jest.fn()}/>);expect(await screen.findByText(/saved occupancy of 12/i)).toHaveTextContent(/saved count is preserved pending reconciliation/);const header=document.querySelector('.evacuation-window__header');expect(header).toHaveTextContent('Balagtas Gym');expect(header).toHaveTextContent('Open');expect(header).not.toHaveTextContent('Town Plaza');expect(document.querySelector('.evacuation-window__location-info')).toHaveTextContent('Town Plaza');expect(screen.queryByText(/Currently inside/)).not.toBeInTheDocument();expect(document.querySelector('.evacuation-window__metrics')).toHaveTextContent('Unknown');expect(screen.getByRole('heading',{name:/Active Evacuees/})).toBeInTheDocument();
});
test('active records show actual household details and View Records reveals the roster without mutation',async()=>{
 apiRequest.mockResolvedValue({center:{...rawCenter,occupied:1},records:[{id:'record-original',household:'Recorded Household',householdDisplayId:'HH-00001',peopleCount:1,checkedInAt:'2026-11-21T01:00:00Z',recordedByName:'Recorded Official',members:[{id:'member',name:'Recorded Member',relationship:'Head'}]}],reconciliation:{state:'matched',savedOccupancy:1,recordedMembers:1,activeMembers:1}});
 render(<EvacuationWindow center={center} onClose={jest.fn()}/>);await screen.findByText('Recorded Household');expect(screen.getByText('Recorded Member').closest('details')).not.toHaveAttribute('open');fireEvent.click(screen.getByText('Recorded Household').closest('summary'));expect(screen.getByText('Recorded Member')).toBeInTheDocument();expect(screen.getByText('Checked in by: Recorded Official')).toBeInTheDocument();expect(screen.getByText('HH-00001')).toBeInTheDocument();expect(apiRequest.mock.calls.every(([,options])=>!options.method)).toBe(true);
});
test('open modal polls attendance and refreshes displayed occupancy without resetting source records',async()=>{
 jest.useFakeTimers();try{apiRequest.mockResolvedValueOnce({center:rawCenter,records:[],reconciliation:{state:'matched',savedOccupancy:0,recordedMembers:0,activeMembers:0}}).mockResolvedValue({center:{...rawCenter,occupied:2},records:[],reconciliation:{state:'legacy_or_unlinked',savedOccupancy:2,recordedMembers:0,activeMembers:0}});render(<EvacuationWindow center={center} onClose={jest.fn()}/>);await screen.findByText('No active household check-ins recorded.');await require('@testing-library/react').act(async()=>{jest.advanceTimersByTime(15000);});expect(apiRequest).toHaveBeenCalledTimes(2);expect(screen.getByText(/saved occupancy of 2/i)).toBeInTheDocument();expect(document.querySelector('.evacuation-window__metrics')).toHaveTextContent('Unknown');expect(rawCenter.occupied).toBe(0);}finally{jest.useRealTimers();}
});

test('attendance polling does not replace the edit version captured when editing began',async()=>{
 jest.useFakeTimers();try{
  const initial={center:rawCenter,records:[],reconciliation:{state:'matched',savedOccupancy:0,recordedMembers:0,activeMembers:0}};
  apiRequest.mockResolvedValueOnce(initial).mockResolvedValue({...initial,center:{...rawCenter,updatedAt:'2026-11-21T00:00:00Z'}});
  const save=jest.fn().mockRejectedValue(new Error('Center changed; refresh before saving.'));render(<EvacuationWindow center={center} onClose={jest.fn()} canEdit onSaveCenter={save}/>);await screen.findByText('No active household check-ins recorded.');fireEvent.click(screen.getByRole('button',{name:'Edit Center'}));fireEvent.change(screen.getByLabelText('Total capacity'),{target:{value:'20000'}});await require('@testing-library/react').act(async()=>{jest.advanceTimersByTime(15000);});fireEvent.click(screen.getByRole('button',{name:'Save Changes'}));await waitFor(()=>expect(save).toHaveBeenCalled());expect(save.mock.calls[0][1].expectedUpdatedAt).toBe(rawCenter.updatedAt);
 }finally{jest.useRealTimers();}
});

test('household cards combine partial check-ins and check out only the chosen member',async()=>{
 const first={id:'record-one',householdId:'H-ABC123',household:'Example household',householdDisplayId:'HH-00002',peopleCount:2,checkedInAt:'2026-11-21T01:00:00Z',members:[{id:'one',name:'Member One'},{id:'two',name:'Member Two'}]};
 const second={...first,id:'record-two',peopleCount:1,members:[{id:'three',name:'Member Three'}]};
 const initial={center:{...rawCenter,occupied:3},activeOccupancy:3,records:[first,second],reconciliation:{state:'matched',recordedMembers:3,activeMembers:3}};
 apiRequest.mockImplementation((path,options)=>options?.method==='POST'?Promise.resolve({status:'partially_checked_out'}):Promise.resolve(initial));
 render(<EvacuationWindow center={center} onClose={jest.fn()} canManageAttendance/>);
 await screen.findByText('Example household');expect(document.querySelectorAll('.evacuation-window__household-card')).toHaveLength(1);expect(screen.getByText('3 at this center')).toBeInTheDocument();
 fireEvent.click(screen.getByText('Example household').closest('summary'));fireEvent.click(screen.getByRole('button',{name:'Check out Member One'}));
 const dialog=await screen.findByRole('alertdialog');fireEvent.click(require('@testing-library/react').within(dialog).getByRole('button',{name:'Check out',exact:true}));
 await waitFor(()=>expect(apiRequest).toHaveBeenCalledWith('evacuation-centers/center-1/attendance/record-one/checkout',{method:'POST',body:{memberIds:['one']}}));expect(first.members).toHaveLength(2);
});

test('checkout history remains available when no household is currently checked in',async()=>{
 apiRequest.mockResolvedValue({center:rawCenter,records:[],checkoutHistory:[{recordId:'original-record',memberId:'original-member',name:'Departed Member',household:'Original Household',centerName:'Balagtas Gym',checkedInAt:1700000000000,checkedOutAt:1700001000000}],reconciliation:{state:'matched',savedOccupancy:0,recordedMembers:0,activeMembers:0}});
 render(<EvacuationWindow center={center} onClose={jest.fn()} canManageAttendance/>);
 expect(await screen.findByText('Departed Member')).toBeInTheDocument();expect(screen.getByText('Check-out history')).toBeInTheDocument();expect(screen.queryByRole('button',{name:'Check out Departed Member'})).not.toBeInTheDocument();
 expect(apiRequest).toHaveBeenCalledTimes(1);
});

test('household roster shows each member once across centers and permits checkout only at the current center',async()=>{
 const members=[{id:'one',name:'Member One',status:'Checked In',centerName:'Balagtas Gym',checkedInAt:1700000000000,checkedOutAt:null,history:[]},{id:'two',name:'Member Two',status:'Checked In',centerName:'Other center',checkedInAt:1700000000000,checkedOutAt:null,history:[]},{id:'three',name:'Member Three',status:'Not Checked In',centerName:null,checkedInAt:null,checkedOutAt:null,history:[]}];
 apiRequest.mockResolvedValue({center:{...rawCenter,occupied:1},records:[{id:'record',householdId:'h1',household:'Household',peopleCount:1,members:[members[0]]}],households:[{id:'h1',barangayId:'Wawa',checkedInCount:2,totalMembers:3,members}],reconciliation:{state:'matched',recordedMembers:1,activeMembers:1}});
 render(<EvacuationWindow center={center} onClose={jest.fn()} canManageAttendance/>);
 await screen.findByText('Member One');for(const member of members)expect(screen.getAllByText(member.name)).toHaveLength(1);
 expect(screen.getByRole('button',{name:'Check out Member One'})).toBeInTheDocument();expect(screen.queryByRole('button',{name:'Check out Member Two'})).not.toBeInTheDocument();expect(screen.getByText(/Not Checked In/)).toBeInTheDocument();
});


test('one independently expandable history belongs to each member and never repeats checkout actions',async()=>{
 const member=(id,name,centerName)=>({id,name,status:'Checked In',centerId:'center-1',centerName,checkedInAt:1000,checkedOutAt:null,history:[{recordId:id,centerId:'center-1',centerName:name+' previous center',checkedInAt:500,checkedOutAt:900,active:false}]});
 const members=[member('one','Maria','Balagtas Gym'),member('two','Juan','Other center')];
 apiRequest.mockResolvedValue({center:{...rawCenter,occupied:1},records:[{id:'arrival',householdId:'h',household:'Household',members:[members[0]]}],households:[{id:'h',displayId:'HH-00001',head:'Household Head',barangayId:'Wawa',totalMembers:2,checkedInCount:2,members}],reconciliation:{state:'matched',recordedMembers:1,activeMembers:1}});
 render(<EvacuationWindow center={center} onClose={jest.fn()} canManageAttendance/>);
 const history=await screen.findByText('Attendance history for Maria');
 expect(history.closest('details')).toHaveTextContent('Maria previous center');expect(history.closest('details')).not.toHaveTextContent('Juan previous center');
 expect(screen.getByText('Attendance history for Juan').closest('details')).toHaveTextContent('Juan previous center');
 expect(screen.getAllByRole('button',{name:'Check out Maria'})).toHaveLength(1);expect(screen.queryByRole('button',{name:'Check out Juan'})).not.toBeInTheDocument();
 expect(screen.getByText(/2 of 2 members checked in/)).toBeInTheDocument();expect(screen.getByText(/Household head: Household Head/)).toBeInTheDocument();
});

test('whole-household checkout previews members at each center and only sends the confirmation after approval', async () => {
 const household = {id:'H-ABCDE', name:'Example Household', head:'Ari', displayId:'HH-00001', barangayId:'barangay_borol_2nd',
   totalMembers:3, checkedInCount:2, members:[
     {id:'a', name:'Ari', status:'Checked In', centerName:'Balagtas Gym', history:[{recordId:'stay-a',centerId:'center-1',active:true}]},
     {id:'b', name:'Bo', status:'Checked In', centerName:'Second Center', history:[{recordId:'stay-b',centerId:'center-2',active:true}]},
     {id:'c', name:'Cal', status:'Checked Out', centerName:'Old Center', history:[]},
   ]};
 const path = 'evacuation-centers/center-1/attendance/households/H-ABCDE/checkout';
 const preview = {householdId:household.id, confirmation:'server-confirmation',
   members:[{memberId:'a',name:'Ari',centerName:'Balagtas Gym'},{memberId:'b',name:'Bo',centerName:'Second Center'}]};
 const snapshot = {center:{...rawCenter,occupied:51}, records:[{id:'stay-a',householdId:household.id,household:household.name,members:[household.members[0]]}],
   households:[household], occupancy:{confirmed:1,available:null,state:'review_required'},
   reconciliation:{state:'review_required',savedOccupancy:51,recordedMembers:1,activeMembers:1}};
 apiRequest.mockImplementation(async (request, options) => request === path ? options?.method === 'POST' ? {status:'checked_out'} : preview : snapshot);
 render(<EvacuationWindow center={center} onClose={jest.fn()} canEdit/>);
 expect(await screen.findByText(/Current center: Second Center/)).toBeInTheDocument();
 expect(screen.getByText(/Previous center: Old Center/)).toBeInTheDocument();
 expect(screen.getByText(/Barangay Borol 2nd/)).toBeInTheDocument();
 expect(document.querySelector('.evacuation-window__metrics')).toHaveTextContent('1Confirmed checked in');
 expect(document.querySelector('.evacuation-window__metrics')).toHaveTextContent('UnknownAvailable');
 fireEvent.click(screen.getByRole('button',{name:'Check out household Example Household'}));
 expect(await screen.findByText('Ari · Balagtas Gym')).toBeInTheDocument();
 expect(screen.getByText('Bo · Second Center')).toBeInTheDocument();
 expect(screen.queryByText('Cal · Old Center')).not.toBeInTheDocument();
 expect(apiRequest.mock.calls.every(([, options])=>options?.method !== 'POST')).toBe(true);
 fireEvent.click(screen.getByRole('button',{name:'Check out household',exact:true}));
 await waitFor(()=>expect(apiRequest).toHaveBeenCalledWith(path,{method:'POST',body:{confirmation:'server-confirmation'}}));
 expect(apiRequest.mock.calls.filter(([request,options])=>request===path&&options?.method==='POST')).toHaveLength(1);
});
