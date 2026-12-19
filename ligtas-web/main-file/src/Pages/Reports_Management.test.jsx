import { apiRequest, setSessionUser } from '../api/client';
import React from 'react';
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react';
import Reports from './Reports_Management';
import { useDatabaseResource } from '../data/useDatabaseResource';
import { downloadCsv } from '../data/table';
let mockSearchParams = new URLSearchParams();
jest.mock('react-router-dom',()=>({useNavigate:()=>jest.fn(),useSearchParams:()=>[mockSearchParams],NavLink:({children})=><span>{children}</span>}));
jest.mock('./Profile_Overlay',()=>()=>null);
jest.mock('./Notification',()=>()=>null);
jest.mock('../api/useEmergencyMode',()=>({useEmergencyMode:()=>({isEmergencyActive:false,toggleEmergency:jest.fn()})}));
jest.mock('../data/useDatabaseResource',()=>({useDatabaseResource:jest.fn()}));
jest.mock('../data/table',()=>({...jest.requireActual('../data/table'),downloadCsv:jest.fn()}));
jest.mock('../api/client',()=>({...jest.requireActual('../api/client'),apiRequest:jest.fn()}));
const save=jest.fn(),refresh=jest.fn();
beforeEach(()=>{mockSearchParams = new URLSearchParams();setSessionUser({id:'admin',role:'LGU_ADMIN'});jest.clearAllMocks();apiRequest.mockResolvedValue([]);useDatabaseResource.mockImplementation(path=>({data:path==='alerts'?[{id:'alert-1',title:'Saved alert',message:'Message',status:'active'}]:[{id:'road-1',type:'road',location:'Wawa',verification:'Verified',status:'passable',submittedAt:'2026-10-01T00:00:00Z'},{id:'road-2',type:'road',location:'Dalig',status:'Pending'},{id:'evac-1',type:'evacuation',location:'Hall',status:'Pending'}],request:save,refresh,loading:false,error:null}));});

test('list and cards preserve newest-first chronology across priorities and statuses before pagination',()=>{
 const data=[{id:'old',displayId:'RP-00001',type:'flood',reporterName:'Old critical',priority:'Critical',status:'Verified',createdAt:{_seconds:100}},
 {id:'new',displayId:'RP-00002',type:'flood',reporterName:'Newest resolved',priority:'Normal',status:'Resolved',createdAt:{_seconds:300}},
 {id:'middle',displayId:'RP-00003',type:'flood',reporterName:'Middle pending',priority:'High',status:'Pending',createdAt:{_seconds:200}}];
 useDatabaseResource.mockReturnValue({data,request:save,refresh,loading:false,error:null});
 render(<Reports/>);
 const rows=screen.getAllByRole('row').slice(1);expect(rows[0]).toHaveTextContent('Newest resolved');expect(rows[1]).toHaveTextContent('Middle pending');
 fireEvent.click(screen.getByRole('button',{name:'View as cards'}));
 expect(within(screen.getByRole('region',{name:'Report cards'})).getAllByRole('article').map(card=>card.textContent)).toEqual([expect.stringContaining('Newest resolved'),expect.stringContaining('Middle pending'),expect.stringContaining('Old critical')]);
});

test('dashboard road-category link opens Reports Management filtered to roads', () => {
 mockSearchParams.set('category','road');
 render(<Reports />);
 expect(screen.getByRole('combobox', {name:'Report category'})).toHaveValue('road');
 expect(screen.getAllByRole('button', {name:'View report'})).toHaveLength(2);
 expect(screen.getByRole('combobox', {name:'Report status'})).toHaveValue('all');
});
test('admin retains filters, cards and exports without report verification or directions',()=>{
 render(<Reports/>);fireEvent.change(screen.getByRole('combobox',{name:'Report category'}),{target:{value:'road'}});
 fireEvent.change(screen.getByRole('combobox',{name:'Report status'}),{target:{value:'approved'}});
 expect(screen.getAllByRole('button',{name:'View report'})).toHaveLength(1);
 fireEvent.click(screen.getByRole('button',{name:'Export CSV'}));expect(downloadCsv.mock.calls[0][1][1][0]).toBe('Reference pending');
 fireEvent.change(screen.getByRole('combobox',{name:'Report status'}),{target:{value:'pending'}});
 expect(screen.getByRole('button',{name:'View as list'})).toHaveAttribute('aria-pressed','true');fireEvent.click(screen.getByRole('button',{name:'View as cards'}));expect(screen.getByRole('button',{name:'View as cards'})).toHaveAttribute('aria-pressed','true');expect(screen.getByRole('button',{name:'View as list'})).toHaveAttribute('aria-pressed','false');fireEvent.click(screen.getByRole('button',{name:'View'}));
 const details=within(screen.getByRole('dialog'));
 expect(details.queryByRole('button',{name:/verify|approve/i})).not.toBeInTheDocument();
 expect(details.queryByText('Manage grouping')).not.toBeInTheDocument();
 expect(details.queryByRole('button',{name:'Get Directions'})).not.toBeInTheDocument();
 expect(details.queryByRole('link',{name:'Get Directions'})).not.toBeInTheDocument();
 expect(screen.queryByRole('button',{name:'Deny Report'})).not.toBeInTheDocument();
 expect(save).not.toHaveBeenCalled();
});
test('only flood and road categories appear between search and review status, replacing the four tabs',()=>{
 render(<Reports/>);const category=screen.getByRole('combobox',{name:'Report category'});expect(within(category).getAllByRole('option').map(option=>option.textContent)).toEqual(['Flood Reports','Road Conditions Reports']);expect(screen.queryByRole('navigation',{name:'Report categories'})).not.toBeInTheDocument();const search=screen.getByPlaceholderText('Search by name, location, or report ID...');expect(search.closest('label').nextElementSibling.contains(category)).toBe(true);expect(category.closest('label').nextElementSibling.contains(screen.getByRole('combobox',{name:'Report status'}))).toBe(true);expect(useDatabaseResource.mock.calls.some(([path])=>path==='alerts')).toBe(false);
 fireEvent.change(search,{target:{value:'old query'}});fireEvent.change(screen.getByRole('combobox',{name:'Report status'}),{target:{value:'pending'}});fireEvent.change(category,{target:{value:'road'}});expect(search).toHaveValue('');expect(screen.getByRole('combobox',{name:'Report status'})).toHaveValue('all');expect(screen.getAllByRole('button',{name:'View report'})).toHaveLength(2);
});

test('viewing and closing resident reports never sends a status mutation',()=>{
 render(<Reports/>);fireEvent.change(screen.getByRole('combobox',{name:'Report category'}),{target:{value:'road'}});
 fireEvent.change(screen.getByRole('combobox',{name:'Report status'}),{target:{value:'pending'}});fireEvent.click(screen.getByRole('button',{name:'View report'}));
 fireEvent.click(screen.getByRole('button',{name:'Close report details'}));
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument();expect(save).not.toHaveBeenCalled();
});

test('an open report reflects later mobile review changes', () => {
 let status = 'Pending';
 useDatabaseResource.mockImplementation(path => ({ data: path === 'reports' ? [{ id: 'flood-sync', type: 'flood', location: 'Borol', verification: status }] : [], request: save, refresh, loading: false, error: null }));
 const { rerender } = render(<Reports />);
 fireEvent.click(screen.getByRole('button', { name: 'View report' }));
 expect(within(screen.getByRole('dialog')).getByText('Pending')).toBeInTheDocument();
 status = 'Verified'; rerender(<Reports />);
 expect(within(screen.getByRole('dialog')).getByText('Verified')).toBeInTheDocument();
 expect(within(screen.getByRole('dialog')).queryByText('Pending')).not.toBeInTheDocument();
});
test('LGU can resolve approved reports without approving or rejecting them',async()=>{
 render(<Reports/>);fireEvent.change(screen.getByRole('combobox',{name:'Report category'}),{target:{value:'road'}});
 fireEvent.change(screen.getByRole('combobox',{name:'Report status'}),{target:{value:'approved'}});
 fireEvent.click(screen.getByRole('button',{name:'View report'}));
 expect(screen.queryByRole('button',{name:'Approve Report'})).not.toBeInTheDocument();
 expect(screen.queryByRole('button',{name:'Deny Report'})).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Mark Resolved'}));fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button',{name:'Resolve report',exact:true}));
 await waitFor(()=>expect(save).toHaveBeenCalledWith('/road-1',{method:'PATCH',body:{status:'Resolved'}}));
 await waitFor(()=>expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});
test('resolved status takes precedence over a legacy verification flag and prevents another resolve action',()=>{
 useDatabaseResource.mockImplementation(path=>({data:path==='reports'?[{id:'done',type:'flood',location:'Wawa',status:'Resolved',verification:'Verified'}]:[],request:save,refresh,loading:false,error:null}));
 render(<Reports/>);fireEvent.click(screen.getByRole('button',{name:'View report'}));
 expect(within(screen.getByRole('dialog')).getByText('Resolved')).toBeInTheDocument();expect(screen.queryByRole('button',{name:'Mark Resolved'})).not.toBeInTheDocument();
});

test('four summary cards count only flood reports using current review statuses and ignore table filters',()=>{
 const reports=[{id:'p',type:'flood',status:'Pending'},{id:'v',type:'flood',status:'Verified'},{id:'x',type:'flood',status:'Rejected',verification:'Verified'},{id:'r',type:'flood',status:'Resolved',verification:'Verified'},{id:'u',type:'flood',status:'Unknown'},{id:'road',type:'road',status:'Verified'}];
 useDatabaseResource.mockImplementation(path=>({data:path==='reports'?reports:[],request:save,refresh,loading:false,error:null}));render(<Reports/>);
 const summary=screen.getByRole('region',{name:'Flood report summary'});const value=title=>within(within(summary).getByRole('heading',{name:title}).closest('article')).getByText(title==='Total Reports'?'5':'1');
 for(const title of ['Total Reports','Pending Verification','Verified Reports','Rejected Reports'])expect(value(title)).toBeInTheDocument();
 fireEvent.change(screen.getByRole('combobox',{name:'Report category'}),{target:{value:'road'}});fireEvent.change(screen.getByRole('combobox',{name:'Report status'}),{target:{value:'pending'}});fireEvent.change(screen.getByPlaceholderText('Search by name, location, or report ID...'),{target:{value:'no match'}});
 for(const title of ['Total Reports','Pending Verification','Verified Reports','Rejected Reports'])expect(value(title)).toBeInTheDocument();expect(screen.queryByText(/Resolved and other review statuses are included in Total Reports/)).not.toBeInTheDocument();
});
test('summary distinguishes initial loading and unavailable data from genuine zero reports',()=>{
 let reportState={data:[],request:save,refresh,loading:true,error:null};useDatabaseResource.mockImplementation(path=>path==='reports'?reportState:{data:[],request:save,refresh,loading:false,error:null});const {rerender}=render(<Reports/>);
 const cards=()=>within(screen.getByRole('region',{name:'Flood report summary'}));expect(cards().getAllByText('\u2014')).toHaveLength(4);
 reportState={...reportState,loading:false,error:new Error('Offline')};rerender(<Reports/>);expect(cards().getAllByText('\u2014')).toHaveLength(4);
 reportState={...reportState,error:null};rerender(<Reports/>);expect(cards().getAllByText('0')).toHaveLength(4);
 reportState={...reportState,error:new Error('Refresh failed')};rerender(<Reports/>);expect(cards().getAllByText('0')).toHaveLength(4);expect(screen.getByText(/Showing the last successfully loaded totals/)).toBeInTheDocument();
});

test('reporter roles appear consistently in the table and details, without labeling unknown reporters',()=>{
 useDatabaseResource.mockImplementation(path=>({data:path==='reports'?[{id:'official',type:'flood',reporterName:'Recorded official',createdByRole:'BARANGAY_OFFICIAL'},{id:'resident',type:'flood',reporterName:'Recorded resident',createdByRole:'RESIDENT'},{id:'unknown',type:'flood',reporterName:'Unknown role',submittedByOfficial:false}]:[],request:save,refresh,loading:false,error:null}));
 render(<Reports/>);const table=within(screen.getByRole('region',{name:'Report table'})).getByRole('table');expect(within(table).getByText('BO')).toBeInTheDocument();expect(within(table).queryByText('Resident')).not.toBeInTheDocument();
 const unknown=within(table).getByText('Unknown role').closest('tr');expect(unknown.querySelector('.reporter-role-badge')).toBeNull();
 const official=within(table).getByText('Recorded official').closest('tr');fireEvent.click(within(official).getByRole('button',{name:'View report'}));expect(within(screen.getByRole('dialog')).getByText('BO')).toBeInTheDocument();expect(within(screen.getByRole('dialog')).getByText('Recorded official')).toBeInTheDocument();expect(save).not.toHaveBeenCalled();
});

test('reporter filtering composes with search, sorting, status and pagination without changing totals',()=>{
 const reports=[...Array.from({length:12},(_,i)=>({id:'resident-'+String(i).padStart(2,'0'),type:'flood',reporterName:'Resident '+String(i).padStart(2,'0'),createdByRole:'RESIDENT',status:i===0?'Pending':'Verified'})),{id:'official',type:'flood',reporterName:'Official',createdByRole:'BARANGAY_OFFICIAL',status:'Verified'},{id:'unknown',type:'flood',reporterName:'Unrecorded role',status:'Pending'}];
 useDatabaseResource.mockImplementation(path=>({data:path==='reports'?reports:[],request:save,refresh,loading:false,error:null}));render(<Reports/>);
 const filter=screen.getByRole('combobox',{name:'Reporter Type'});expect(within(filter).getAllByRole('option').map(el=>el.textContent)).toEqual(['All Reports','Barangay Officials','Residents']);
 fireEvent.change(filter,{target:{value:'RESIDENT'}});expect(screen.getAllByRole('button',{name:'View report'})).toHaveLength(10);fireEvent.click(screen.getByRole('button',{name:'Next',exact:true}));expect(screen.getAllByRole('button',{name:'View report'})).toHaveLength(2);
 fireEvent.change(filter,{target:{value:'BARANGAY_OFFICIAL'}});expect(screen.getByText('Page 1 of 1')).toBeInTheDocument();expect(screen.getAllByRole('button',{name:'View report'})).toHaveLength(1);
 fireEvent.change(filter,{target:{value:'RESIDENT'}});fireEvent.change(screen.getByRole('combobox',{name:'Report status'}),{target:{value:'approved'}});fireEvent.change(screen.getByPlaceholderText('Search by name, location, or report ID...'),{target:{value:'Resident 01'}});expect(screen.getAllByRole('button',{name:'View report'})).toHaveLength(1);fireEvent.click(screen.getByRole('button',{name:/Reporter/}));expect(within(screen.getByRole('region',{name:'Report table'})).getByText('Resident 01')).toBeInTheDocument();
 const summary=screen.getByRole('region',{name:'Flood report summary'});expect(within(summary).getByText('14')).toBeInTheDocument();expect(save).not.toHaveBeenCalled();
});

test('report public references are searchable and exported without exposing internal document IDs',()=>{
 const row={id:'private-firestore-id',reportDisplayId:'RPT0007',type:'flood',status:'Pending',reporterName:'Resident',location:'Wawa',description:'Flood observation'};
 useDatabaseResource.mockImplementation(path=>({data:path==='reports'?[row]:[],request:save,refresh,loading:false,error:null}));render(<Reports/>);
 expect(screen.getAllByText('RP-00007').length).toBeGreaterThan(0);
 fireEvent.change(screen.getByPlaceholderText('Search by name, location, or report ID...'),{target:{value:'RP-00007'}});
 expect(screen.getAllByRole('button',{name:'View report'})).toHaveLength(1);
 fireEvent.click(screen.getByRole('button',{name:'Export CSV'}));
 expect(downloadCsv.mock.calls[0][1][1][0]).toBe('RP-00007');
 expect(screen.queryByText('private-firestore-id')).not.toBeInTheDocument();
});

const bulkRecords = () => [
  {id:'v1',displayId:'RP-00001',type:'flood',reporterName:'Verified one',status:'Verified'},
  {id:'v2',displayId:'RP-00002',type:'flood',reporterName:'Verified two',status:'Verified'},
  {id:'p1',displayId:'RP-00003',type:'flood',reporterName:'Pending one',status:'Pending'},
];
test('bulk resolution selects only verified reports and preserves the existing per-record API',async()=>{
 const records=bulkRecords();useDatabaseResource.mockImplementation(()=>({data:records,request:save,refresh,loading:false,error:null}));save.mockResolvedValue({});render(<Reports/>);
 expect(screen.getByRole('checkbox',{name:'Select report RP-00003'})).toBeDisabled();
 fireEvent.click(screen.getByRole('checkbox',{name:'Select verified reports on this page'}));expect(screen.getByText('2 selected')).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Mark as resolved'}));fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button',{name:'Resolve reports',exact:true}));
 await waitFor(()=>expect(save).toHaveBeenCalledTimes(2));expect(save).toHaveBeenNthCalledWith(1,'/v1',{method:'PATCH',body:{status:'Resolved'}});expect(save).toHaveBeenNthCalledWith(2,'/v2',{method:'PATCH',body:{status:'Resolved'}});
 await waitFor(()=>expect(screen.getByText('2 report(s) resolved.')).toBeInTheDocument());expect(screen.getByText('0 selected')).toBeInTheDocument();
});
test('partial failures keep only failed records selected and show the actual error',async()=>{
 useDatabaseResource.mockImplementation(()=>({data:bulkRecords(),request:save,refresh,loading:false,error:null}));save.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('Report changed.'));
 render(<Reports/>);fireEvent.click(screen.getByRole('checkbox',{name:'Select verified reports on this page'}));fireEvent.click(screen.getByRole('button',{name:'Mark as resolved'}));fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button',{name:'Resolve reports',exact:true}));
 await waitFor(()=>expect(screen.getByRole('alert')).toHaveTextContent('1 failed and remain selected. Report changed.'));
 expect(screen.getByRole('checkbox',{name:'Select report RP-00001'})).not.toBeChecked();expect(screen.getByRole('checkbox',{name:'Select report RP-00002'})).toBeChecked();
});
test('card pagination and selection work across pages and reset when filters change',()=>{
 const records=Array.from({length:12},(_,i)=>({id:'v'+i,displayId:'RP-'+String(i+1).padStart(5,'0'),type:'flood',reporterName:'Reporter '+i,status:'Verified'}));useDatabaseResource.mockImplementation(()=>({data:records,request:save,refresh,loading:false,error:null}));render(<Reports/>);
 fireEvent.click(screen.getByRole('button',{name:'View as cards'}));const cards=()=>within(screen.getByRole('region',{name:'Report cards'}));expect(cards().getAllByRole('button',{name:'View',exact:true})).toHaveLength(10);
 fireEvent.click(cards().getByRole('checkbox',{name:'Select verified reports on this page'}));fireEvent.click(cards().getByRole('button',{name:'Next',exact:true}));expect(cards().getAllByRole('button',{name:'View',exact:true})).toHaveLength(2);fireEvent.click(cards().getByRole('checkbox',{name:'Select verified reports on this page'}));expect(screen.getByText('12 selected')).toBeInTheDocument();
 fireEvent.change(screen.getByRole('combobox',{name:'Report status'}),{target:{value:'pending'}});expect(screen.getByText('0 selected')).toBeInTheDocument();fireEvent.change(screen.getByRole('combobox',{name:'Report status'}),{target:{value:'all'}});expect(screen.getByText('0 selected')).toBeInTheDocument();expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();
 fireEvent.change(screen.getByRole('combobox',{name:'Cards per page'}),{target:{value:'25'}});expect(cards().getAllByRole('button',{name:'View',exact:true})).toHaveLength(12);
});
test('barangay officials cannot use municipality-only bulk resolution',()=>{
 setSessionUser({id:'bo',role:'BARANGAY_OFFICIAL'});useDatabaseResource.mockImplementation(()=>({data:bulkRecords(),request:save,refresh,loading:false,error:null}));render(<Reports/>);expect(screen.queryByRole('button',{name:'Mark as resolved'})).not.toBeInTheDocument();expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();fireEvent.click(screen.getAllByRole('button',{name:'View report'})[0]);expect(screen.queryByRole('button',{name:'Mark Resolved'})).not.toBeInTheDocument();expect(save).not.toHaveBeenCalled();
});
test('PDF uses the export label and icon, and report details omit vehicle safety',()=>{
 useDatabaseResource.mockImplementation(()=>({data:bulkRecords(),request:save,refresh,loading:false,error:null}));render(<Reports/>);expect(screen.getByRole('button',{name:'Export PDF'}).querySelector('svg')).not.toBeNull();expect(screen.queryByRole('button',{name:'Print / Save PDF'})).not.toBeInTheDocument();fireEvent.click(screen.getAllByRole('button',{name:'View report'})[0]);expect(within(screen.getByRole('dialog')).queryByText('VEHICLE SAFETY')).not.toBeInTheDocument();
});

test('Reset filters restores defaults, clears search and selection, and does not mutate records',()=>{
 useDatabaseResource.mockImplementation(()=>({data:[...bulkRecords(),{id:'road',type:'road',status:'Verified',reporterName:'Road Resident',createdByRole:'RESIDENT'}],request:save,refresh,loading:false,error:null}));render(<Reports/>);fireEvent.click(screen.getByRole('checkbox',{name:'Select verified reports on this page'}));fireEvent.change(screen.getByRole('combobox',{name:'Report category'}),{target:{value:'road'}});fireEvent.change(screen.getByRole('combobox',{name:'Report status'}),{target:{value:'approved'}});fireEvent.change(screen.getByRole('combobox',{name:'Reporter Type'}),{target:{value:'RESIDENT'}});fireEvent.change(screen.getByPlaceholderText('Search by name, location, or report ID...'),{target:{value:'Road'}});fireEvent.click(screen.getByRole('button',{name:'Reset filters'}));expect(screen.getByRole('combobox',{name:'Report category'})).toHaveValue('flood');expect(screen.getByRole('combobox',{name:'Report status'})).toHaveValue('all');expect(screen.getByRole('combobox',{name:'Reporter Type'})).toHaveValue('all');expect(screen.getByPlaceholderText('Search by name, location, or report ID...')).toHaveValue('');expect(screen.getByText('0 selected')).toBeInTheDocument();expect(save).not.toHaveBeenCalled();
});
test('Reset filters returns an unchanged card filter to the first page',()=>{
 useDatabaseResource.mockImplementation(()=>({data:Array.from({length:12},(_,i)=>({id:String(i),type:'flood',status:'Verified',reporterName:'Reporter '+i})),request:save,refresh,loading:false,error:null}));render(<Reports/>);fireEvent.click(screen.getByRole('button',{name:'View as cards'}));fireEvent.click(screen.getByRole('button',{name:'Next',exact:true}));expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'Reset filters'}));expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();expect(screen.getByRole('button',{name:'View as cards'})).toHaveAttribute('aria-pressed','true');
});

test('grouped reports show support counts and resolve the entire incident',async()=>{
 useDatabaseResource.mockImplementation(()=>({data:[{id:'group-a',type:'flood',location:'Wawa',status:'Verified',verification:'Verified',incidentId:'incident-full',incidentReportCount:2,incidentReportIds:['group-a','group-b']}],request:save,refresh,loading:false,error:null}));
 render(<Reports/>);expect(screen.getByText(/Incident #INCIDE/)).toHaveTextContent('2 reports');fireEvent.click(screen.getByRole('button',{name:'View report'}));
 fireEvent.click(screen.getByRole('button',{name:'Resolve Incident'}));fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button',{name:'Resolve incident',exact:true}));
 await waitFor(()=>expect(save).toHaveBeenCalledWith('/group-a/incident',{method:'POST',body:{operation:'resolve'}}));
});

test('bulk resolution sends grouped records through the incident endpoint',async()=>{
 useDatabaseResource.mockImplementation(()=>({data:[{id:'bulk-group',type:'flood',location:'Wawa',status:'Verified',verification:'Verified',incidentId:'incident-full',incidentReportCount:2,incidentReportIds:['bulk-group','support']}],request:save,refresh,loading:false,error:null}));
 render(<Reports/>);fireEvent.click(screen.getByRole('checkbox',{name:'Select verified reports on this page'}));
 fireEvent.click(screen.getByRole('button',{name:'Mark as resolved'}));expect(screen.getByText(/including all linked incident reports/)).toBeInTheDocument();
 fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button',{name:'Resolve reports',exact:true}));
 await waitFor(()=>expect(save).toHaveBeenCalledWith('/bulk-group/incident',{method:'POST',body:{operation:'resolve'}}));
});

test('opening a supporting report keeps the exact original record and does not submit a review',()=>{
 const records=[{id:'main-original',type:'flood',status:'Verified',verification:'Verified',location:'Wawa main',incidentId:'saved-group',incidentReportCount:2,incidentReportIds:['main-original','support-original']},{id:'support-original',type:'flood',status:'Verified',verification:'Verified',location:'Wawa supporting',description:'Original supporting evidence.',incidentId:'saved-group',incidentReportCount:2,incidentReportIds:['main-original','support-original']}];
 useDatabaseResource.mockImplementation(()=>({data:records,request:save,refresh,loading:false,error:null}));render(<Reports/>);fireEvent.click(screen.getAllByRole('button',{name:'View report',exact:true})[0]);
 fireEvent.click(within(screen.getByRole('dialog')).getByRole('button',{name:'View report',exact:true}));expect(within(screen.getByRole('dialog')).getByRole('heading',{name:'RP-ID-support-original'})).toBeInTheDocument();expect(within(screen.getByRole('dialog')).getByText('Original supporting evidence.')).toBeInTheDocument();expect(save).not.toHaveBeenCalled();expect(records[1].id).toBe('support-original');
});
