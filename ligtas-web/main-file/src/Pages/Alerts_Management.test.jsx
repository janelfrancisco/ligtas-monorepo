import { getSessionUser } from '../api/client.js';
import React from 'react';
import { fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import AlertsManagement from './Alerts_Management';
import { useDatabaseResource } from '../data/useDatabaseResource';
let mockSearchParams = new URLSearchParams();
jest.mock('react-router-dom', () => ({ useNavigate: () => jest.fn(), useSearchParams: () => [mockSearchParams], NavLink: ({ children }) => <span>{children}</span> }));
jest.mock('../Components/LiveMap', () => () => null);
jest.mock('./Profile_Overlay', () => () => null);
jest.mock('./Notification', () => ({ children }) => children);
jest.mock('../api/useEmergencyMode', () => ({ useEmergencyMode: () => ({ isEmergencyActive: false, toggleEmergency: jest.fn() }) }));
jest.mock('../data/useDatabaseResource', () => ({ useDatabaseResource: jest.fn() }));
jest.mock('../api/client.js', () => ({ getSessionUser: jest.fn(() => ({ role: 'LGU_ADMIN' })) }));
const save = jest.fn();
const resource = data => ({ data, loading: false, error: null, request: save, refresh: jest.fn() });
beforeEach(() => { mockSearchParams = new URLSearchParams(); getSessionUser.mockReturnValue({role: 'LGU_ADMIN'}); save.mockReset(); useDatabaseResource.mockClear(); });

test('resident alert publication stays with the LGU and uses the live feed data', () => {
  useDatabaseResource.mockImplementation(path => resource(path === 'alerts/automation'
    ? { enabled: true, started: true, reportsReady: true, pushDeliveryEnabled: true }
    : [{ id: 'a', title: 'Verified flood warning', category: 'Flood Warning', priority: 'High', message: 'Avoid the affected street.', automatic: true, status: 'active', affectedAreas: ['Dalig'], publishedAt: '2026-10-27T00:00:00Z' }]));
  render(<AlertsManagement />);
  expect(screen.queryByText('Resident Alert Delivery')).not.toBeInTheDocument();

  expect(screen.getByText('Avoid the affected street.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'View alert: Verified flood warning' }));
  expect(screen.getByText(/Automatic · active/)).toBeInTheDocument();

  expect(save).not.toHaveBeenCalled();
});

test('feed-only Expo Go setup never claims push delivery is enabled', () => {
  useDatabaseResource.mockImplementation(path => resource(path === 'alerts/automation' ? { enabled: false, pushDeliveryEnabled: false } : []));
  render(<AlertsManagement />);
  expect(screen.queryByText('Resident Alert Delivery')).not.toBeInTheDocument();
  expect(useDatabaseResource.mock.calls.some(([path]) => path === 'alerts/automation')).toBe(false);

  expect(screen.getByRole('heading', { name: /Create Resident Alert/ })).toBeInTheDocument();
});

test('long history entries are compact and open the full saved alert without writes',()=>{
 const message='Official instructions. '.repeat(25)+'Final instruction.';
 useDatabaseResource.mockImplementation(path=>resource(path==='alerts'?[{id:'saved-alert',displayId:'ALT-001',title:'Long advisory',message,priority:'Critical',status:'active',affectedAreas:['Santol'],recommendations:['Use the assigned evacuation center.']}]:{}));render(<AlertsManagement/>);
 const entry=screen.getByRole('button',{name:'View alert: Long advisory'});expect(entry).not.toHaveTextContent('Final instruction.');expect(entry).not.toHaveTextContent('ALT-001');entry.focus();fireEvent.click(entry);const dialog=screen.getByRole('dialog');expect(dialog).toHaveTextContent(message);expect(dialog).toHaveTextContent('Santol');expect(dialog).toHaveTextContent('ALT-001');expect(dialog).toHaveTextContent('Use the assigned evacuation center.');expect(within(dialog).getByRole('button',{name:'Close alert details'})).toHaveFocus();fireEvent.keyDown(document,{key:'Escape'});expect(screen.queryByRole('dialog')).not.toBeInTheDocument();expect(entry).toHaveFocus();expect(save).not.toHaveBeenCalled();
});
test('history pagination changes pages and page size without removing records',()=>{
 const records=Array.from({length:16},(_,i)=>({id:'a'+i,title:'Alert '+i,message:'Saved message '+i,priority:'Normal',status:'active'}));useDatabaseResource.mockImplementation(path=>resource(path==='alerts'?records:{}));render(<AlertsManagement/>);expect(screen.getAllByRole('button',{name:/^View alert:/})).toHaveLength(10);expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'Next',exact:true}));expect(screen.getAllByRole('button',{name:/^View alert:/})).toHaveLength(6);fireEvent.click(screen.getByRole('button',{name:'View alert: Alert 15'}));expect(screen.getByRole('dialog')).toHaveTextContent('Saved message 15');fireEvent.click(within(screen.getByRole('dialog')).getByRole('button',{name:'Close',exact:true}));fireEvent.change(screen.getByRole('combobox',{name:'Alerts per page'}),{target:{value:'25'}});expect(screen.getAllByRole('button',{name:/^View alert:/})).toHaveLength(16);expect(screen.getByText('Page 1 of 1')).toBeInTheDocument();expect(save).not.toHaveBeenCalled();
});
test('an open history dialog follows record updates and handles a removed record',()=>{
 let records=[{id:'a',title:'Advisory',message:'Original message',status:'active'}];useDatabaseResource.mockImplementation(path=>resource(path==='alerts'?records:{}));const{rerender}=render(<AlertsManagement/>);fireEvent.click(screen.getByRole('button',{name:'View alert: Advisory'}));records=[{...records[0],message:'Updated official instructions'}];rerender(<AlertsManagement/>);expect(screen.getByRole('dialog')).toHaveTextContent('Updated official instructions');records=[];rerender(<AlertsManagement/>);expect(screen.getByRole('dialog')).toHaveTextContent('This alert is no longer available.');
});

const draft = { id: 'draft-1', title: 'Draft advisory', category: 'Flood Warning', priority: 'High', message: 'Stay prepared.', status: 'draft', locationScope: { type: 'barangay', barangayIds: ['barangay_dalig'] } };
test('history row cells and keyboard open details while action buttons stay independent',()=>{
 useDatabaseResource.mockImplementation(()=>resource([draft]));
 render(<AlertsManagement/>);
 const row=screen.getByRole('row',{name:'View alert details: Draft advisory'});
 fireEvent.click(within(row).getByText('Draft',{exact:true}));
 expect(screen.getByRole('dialog')).toHaveTextContent('Stay prepared.');
 fireEvent.click(within(screen.getByRole('dialog')).getByRole('button',{name:'Close',exact:true}));
 fireEvent.keyDown(row,{key:'Enter'});
 expect(screen.getByRole('dialog')).toHaveTextContent('Stay prepared.');
 fireEvent.click(within(screen.getByRole('dialog')).getByRole('button',{name:'Close',exact:true}));
 screen.getByLabelText(/Alert Title/).closest('form').scrollIntoView=jest.fn();
 fireEvent.click(within(row).getByRole('button',{name:'Edit',exact:true}));
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
 expect(screen.getByLabelText(/Alert Title/)).toHaveValue(draft.title);
 expect(save).not.toHaveBeenCalled();
});
test('save a draft, reload history, and edit its saved fields and targets', async () => {
 useDatabaseResource.mockImplementation(() => resource([]));
 const { unmount } = render(<AlertsManagement />);
 fireEvent.change(screen.getByLabelText(/Alert Type/), { target: { value: 'Flood Warning' } });
 fireEvent.change(screen.getByLabelText(/Alert Title/), { target: { value: draft.title } });
 fireEvent.change(screen.getByLabelText(/Alert Message/), { target: { value: draft.message } });
 fireEvent.click(screen.getByLabelText('Barangay Dalig'));
 fireEvent.change(screen.getByLabelText('Alert Validity'),{target:{value:'manual'}});
 fireEvent.click(screen.getByRole('button', { name: 'Save as Draft' }));
 await waitFor(() => expect(save).toHaveBeenCalledWith('', expect.objectContaining({method:'POST',body:expect.objectContaining({publish:false,barangayIds:['barangay_dalig']})})));
 unmount();
 useDatabaseResource.mockImplementation(() => resource([draft]));
 render(<AlertsManagement />);
 expect(within(screen.getByRole('button', {name:'View alert: Draft advisory'}).closest('tr')).getByText('Draft', {exact:true})).toBeInTheDocument();
 const alertForm = screen.getByLabelText(/Alert Title/).closest('form');
 alertForm.scrollIntoView = jest.fn();
 fireEvent.click(screen.getByRole('button', {name:'Edit',exact:true}));
 expect(screen.getByLabelText(/Alert Title/)).toHaveValue(draft.title);
 expect(screen.getByLabelText(/Alert Type/)).toHaveValue(draft.category);
 expect(screen.getByLabelText(/Severity Level/)).toHaveValue('Warning');
 expect(screen.getByLabelText(/Alert Message/)).toHaveValue(draft.message);
 expect(screen.getByRole('heading', {name:/Edit Draft Alert/})).toBeInTheDocument();
 expect(screen.getByLabelText(/Alert Title/)).toHaveFocus();
 expect(alertForm.scrollIntoView).toHaveBeenCalledWith({behavior:'smooth',block:'start'});
 expect(screen.getByLabelText('Barangay Dalig')).toBeChecked();
 fireEvent.change(screen.getByLabelText(/Alert Message/), {target:{value:'Updated instructions'}});
 fireEvent.click(screen.getByRole('button',{name:'Save as Draft'}));
 await waitFor(()=>expect(save).toHaveBeenCalledWith('/draft-1',expect.objectContaining({method:'PATCH',body:expect.objectContaining({message:'Updated instructions',publish:false})})));
});
test.each([['Publish','/publish','PATCH'],['Delete','','DELETE']])('draft history supports %s',async(action,suffix,method)=>{
 useDatabaseResource.mockImplementation(()=>resource([draft]));render(<AlertsManagement/>);
 fireEvent.click(screen.getByRole('button',{name:action,exact:true}));
 expect(save).not.toHaveBeenCalled();
 fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button',{name:action+' draft',exact:true}));
 await waitFor(()=>expect(save).toHaveBeenCalledWith('/draft-1'+suffix,{method}));
});
test('publishing edited draft saves changes before publication',async()=>{
 useDatabaseResource.mockImplementation(()=>resource([draft]));render(<AlertsManagement/>);
 fireEvent.click(screen.getByRole('button',{name:'Edit',exact:true}));
 fireEvent.click(screen.getByRole('button',{name:'Publish Alert'}));
 fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button',{name:'Publish alert',exact:true}));
 await waitFor(()=>expect(save).toHaveBeenCalledTimes(2));
 expect(save.mock.calls[0][0]).toBe('/draft-1');expect(save.mock.calls[1]).toEqual(['/draft-1/publish',{method:'PATCH'}]);
});

test('unauthorized officials cannot use draft controls',()=>{
 getSessionUser.mockReturnValue({role:'BARANGAY_OFFICIAL'});
 useDatabaseResource.mockImplementation(()=>resource([draft]));render(<AlertsManagement/>);
 expect(screen.getByRole('button',{name:'Save as Draft'})).toBeDisabled();
 expect(screen.getByRole('button',{name:'Publish Alert'})).toBeDisabled();
 expect(screen.queryByRole('button',{name:'Edit',exact:true})).not.toBeInTheDocument();
});

const filterRecords = [
 {id:'d1',title:'Flood preparation',message:'Draft instructions',status:'draft',priority:'High',locationScope:{type:'barangay',barangayIds:['barangay_dalig','barangay_wawa']}},
 {id:'p1',title:'Flood response',message:'Published instructions',status:'published',priority:'Critical',affectedAreas:['Dalig']},
 {id:'a1',title:'Weather update',message:'Flood in message only',status:'active',priority:'Normal',coverageArea:'municipality'},
 {id:'d2',title:'Road preparation',message:'Road instructions',status:'draft',priority:'High',barangayId:'barangay_santol'},
 {id:'m1',title:'Flood monitoring',message:'Monitoring instructions',status:'monitoring',priority:'High',affectedAreas:['Barangay Borol 1st']},
];
const historyEntries = () => screen.queryAllByRole('button',{name:/^View alert:/}).map(button=>button.getAttribute('aria-label').replace('View alert: ',''));
const changeHistoryFilter = (label,value) => fireEvent.change(within(screen.getByRole('group',{name:'Alert history filters'})).getByLabelText(label),{target:{value}});
test('history filters combine status, severity, barangay and title; reset restores all records',()=>{
 useDatabaseResource.mockImplementation(()=>resource(filterRecords));render(<AlertsManagement/>);
 changeHistoryFilter('Status','draft');expect(historyEntries()).toEqual(['Flood preparation','Road preparation']);
 changeHistoryFilter('Severity','Warning');changeHistoryFilter('Barangay','Barangay Dalig');
 changeHistoryFilter('Search by title','  FLOOD  ');expect(historyEntries()).toEqual(['Flood preparation']);
 expect(screen.getByRole('button',{name:'Edit',exact:true})).toBeInTheDocument();
 changeHistoryFilter('Status','published');expect(historyEntries()).toEqual([]);expect(screen.getByText('No alerts match your filters.')).toBeInTheDocument();
 changeHistoryFilter('Severity','Critical');expect(historyEntries()).toEqual(['Flood response']);
 fireEvent.click(screen.getByRole('button',{name:'Reset Filters'}));
 expect(historyEntries()).toEqual(['Flood response','Flood preparation','Road preparation','Flood monitoring','Weather update']);
 const filters=within(screen.getByRole('group',{name:'Alert history filters'}));
 expect(filters.getByLabelText('Search by title')).toHaveValue('');
 for(const label of ['Status','Severity','Barangay']) expect(filters.getByLabelText(label)).toHaveValue('');
 expect(save).not.toHaveBeenCalled();
});
test('published filter includes legacy active and monitoring alerts and all severity levels work',()=>{
 useDatabaseResource.mockImplementation(()=>resource(filterRecords));render(<AlertsManagement/>);
 changeHistoryFilter('Status','published');expect(historyEntries()).toEqual(['Flood response','Flood monitoring','Weather update']);
 changeHistoryFilter('Severity','Information');expect(historyEntries()).toEqual(['Weather update']);
 changeHistoryFilter('Severity','Warning');expect(historyEntries()).toEqual(['Flood monitoring']);
 changeHistoryFilter('Severity','Critical');expect(historyEntries()).toEqual(['Flood response']);
});
test('barangay filter matches multiple targets, legacy area names and municipality alerts',()=>{
 useDatabaseResource.mockImplementation(()=>resource([...filterRecords,{id:'all',title:'All-area advisory',status:'published',affectedAreas:['All barangays in Balagtas']}]));render(<AlertsManagement/>);
 changeHistoryFilter('Barangay','Barangay Wawa');expect(historyEntries()).toEqual(['Flood preparation','Weather update','All-area advisory']);
 changeHistoryFilter('Barangay','Barangay Borol 1st');expect(historyEntries()).toEqual(['Flood monitoring','Weather update','All-area advisory']);
 changeHistoryFilter('Barangay','Barangay Santol');expect(historyEntries()).toEqual(['Road preparation','Weather update','All-area advisory']);
 changeHistoryFilter('Barangay','');expect(historyEntries()).toHaveLength(6);
});
test('title search excludes matching messages and metadata and keeps details available',()=>{
 useDatabaseResource.mockImplementation(()=>resource(filterRecords));render(<AlertsManagement/>);
 changeHistoryFilter('Search by title','flood');expect(historyEntries()).toEqual(['Flood response','Flood preparation','Flood monitoring']);
 fireEvent.click(screen.getByRole('button',{name:'View alert: Flood response'}));expect(screen.getByRole('dialog')).toHaveTextContent('Published instructions');
 fireEvent.click(within(screen.getByRole('dialog')).getByRole('button',{name:'Close',exact:true}));
 changeHistoryFilter('Search by title','published instructions');expect(historyEntries()).toEqual([]);
});
test('filter changes reset pagination and live updates reapply the selected filters',()=>{
 let records=Array.from({length:24},(_,i)=>({id:'p'+i,title:'Saved alert '+i,status:i%2?'published':'draft',priority:'Normal',coverageArea:'municipality'}));
 useDatabaseResource.mockImplementation(()=>resource(records));const {rerender}=render(<AlertsManagement/>);
 fireEvent.click(screen.getByRole('button',{name:'Next',exact:true}));expect(screen.getByText('Page 2 of 3')).toBeInTheDocument();
 changeHistoryFilter('Status','draft');expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();expect(historyEntries()).toHaveLength(10);
 records=records.map(record=>({...record,status:'published'}));rerender(<AlertsManagement/>);expect(historyEntries()).toEqual([]);
 fireEvent.click(screen.getByRole('button',{name:'Reset Filters'}));expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();
});

test('deleting a draft requires confirmation and cancel preserves it without a write',()=>{
 useDatabaseResource.mockImplementation(()=>resource([draft]));render(<AlertsManagement/>);
 fireEvent.click(screen.getByRole('button',{name:'Delete',exact:true}));expect(save).not.toHaveBeenCalled();
 fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button',{name:'Cancel'}));expect(save).not.toHaveBeenCalled();
 expect(screen.getByRole('button',{name:'View alert: Draft advisory'})).toBeInTheDocument();
 expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
});


test('new alerts require validity and scheduled expiration is sent in Manila time',async()=>{
 useDatabaseResource.mockImplementation(()=>resource([]));render(<AlertsManagement/>);
 fireEvent.change(screen.getByLabelText(/Alert Type/),{target:{value:'Flood Warning'}});fireEvent.change(screen.getByLabelText(/Alert Title/),{target:{value:'Scheduled advisory'}});fireEvent.change(screen.getByLabelText(/Alert Message/),{target:{value:'Follow official guidance.'}});fireEvent.click(screen.getByLabelText('Barangay Dalig'));
 fireEvent.click(screen.getByRole('button',{name:'Save as Draft'}));expect(save).not.toHaveBeenCalled();expect(screen.getByText(/Select alert validity and a future/)).toBeInTheDocument();
 fireEvent.change(screen.getByLabelText('Alert Validity'),{target:{value:'scheduled'}});fireEvent.change(screen.getByLabelText('Expiration (Asia/Manila)'),{target:{value:'2099-01-01T12:00'}});fireEvent.click(screen.getByRole('button',{name:'Save as Draft'}));
 await waitFor(()=>expect(save).toHaveBeenCalledWith('',expect.objectContaining({body:expect.objectContaining({validityMode:'scheduled',expiresAt:'2099-01-01T04:00:00.000Z'})})));
});

test('published alerts allow controlled editing and deactivation with a required reason',async()=>{
 const alert={...draft,id:'published-1',status:'published',validityMode:'manual',revision:3,publishedAt:new Date().toISOString()};useDatabaseResource.mockImplementation(()=>resource([alert]));render(<AlertsManagement/>);
 fireEvent.click(screen.getByRole('button',{name:'Edit',exact:true}));expect(screen.getByRole('heading',{name:/Edit Active Alert/})).toBeInTheDocument();expect(screen.getByLabelText(/Alert Type/)).toBeDisabled();expect(screen.queryByRole('button',{name:'Save as Draft'})).not.toBeInTheDocument();
 fireEvent.change(screen.getByLabelText(/Alert Message/),{target:{value:'Updated safety guidance.'}});fireEvent.click(screen.getByRole('button',{name:'Save Changes'}));await waitFor(()=>expect(save).toHaveBeenCalledWith('/published-1',expect.objectContaining({method:'PATCH',body:expect.objectContaining({message:'Updated safety guidance.',expectedRevision:3,validityMode:'manual'})})));
 fireEvent.click(screen.getByRole('button',{name:'Deactivate',exact:true}));const dialog=screen.getByRole('alertdialog');expect(within(dialog).getByRole('button',{name:'Deactivate alert',exact:true})).toBeDisabled();fireEvent.change(within(dialog).getByLabelText('Reason for deactivation'),{target:{value:'Superseded by a newer advisory.'}});fireEvent.click(within(dialog).getByRole('button',{name:'Deactivate alert',exact:true}));await waitFor(()=>expect(save).toHaveBeenCalledWith('/published-1/deactivate',{method:'PATCH',body:{reason:'Superseded by a newer advisory.'}}));
});

test('expired and deactivated records remain visible as read-only history',()=>{
 const endedRecords=[{...draft,id:'expired',status:'published',title:'Expired alert',validityMode:'scheduled',expiresAt:new Date(Date.now()-1000).toISOString()},{...draft,id:'cancelled',status:'deactivated',title:'Cancelled alert'}];useDatabaseResource.mockImplementation(()=>resource(endedRecords));render(<AlertsManagement/>);
 expect(screen.getByRole('button',{name:'View alert: Expired alert'})).toBeInTheDocument();expect(screen.queryByRole('button',{name:'Edit',exact:true})).not.toBeInTheDocument();expect(screen.queryByRole('button',{name:'Deactivate',exact:true})).not.toBeInTheDocument();changeHistoryFilter('Status','expired');expect(historyEntries()).toEqual(['Expired alert']);
});

test('manual expiry uses the expiration endpoint and keeps deactivation separate',async()=>{
 const published={...draft,id:'active-alert',status:'published',validityMode:'manual'};
 useDatabaseResource.mockImplementation(()=>resource([published]));save.mockResolvedValue({...published,status:'expired'});
 render(<AlertsManagement/>);
 expect(screen.getByRole('option',{name:'Until Manually Expired'})).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Expire',exact:true}));
 const dialog=screen.getByRole('alertdialog');
 fireEvent.change(within(dialog).getByLabelText('Reason for expiration'),{target:{value:'Conditions improved'}});
 fireEvent.click(within(dialog).getByRole('button',{name:'Expire alert',exact:true}));
 await waitFor(()=>expect(save).toHaveBeenCalledWith('/active-alert/expire',{method:'PATCH',body:{reason:'Conditions improved'}}));
 expect(await screen.findByText('Alert expired successfully.')).toBeInTheDocument();
 expect(screen.getByRole('button',{name:'Deactivate',exact:true})).toBeInTheDocument();
});

test('dashboard create link scrolls to the module top without focusing the form into view',async()=>{
 mockSearchParams = new URLSearchParams('create=1');useDatabaseResource.mockImplementation(()=>resource([]));
 const scroll=jest.fn();const previous=Element.prototype.scrollIntoView;Element.prototype.scrollIntoView=scroll;
 try {render(<AlertsManagement/>);await waitFor(()=>expect(scroll).toHaveBeenCalled());expect(scroll.mock.instances[0]).toHaveClass('alerts-main');expect(screen.getByLabelText(/Alert Title/)).toHaveFocus();}
 finally {Element.prototype.scrollIntoView=previous;}
});
