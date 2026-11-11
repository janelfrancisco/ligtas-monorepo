import React from 'react';
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react';
import Reports from './Reports_Management';
import { useDatabaseResource } from '../data/useDatabaseResource';
import { downloadCsv } from '../data/table';
jest.mock('react-router-dom',()=>({useNavigate:()=>jest.fn(),useSearchParams:()=>[new URLSearchParams()],NavLink:({children})=><span>{children}</span>}));
jest.mock('./Profile_Overlay',()=>()=>null);
jest.mock('./Notification',()=>()=>null);
jest.mock('../api/useEmergencyMode',()=>({useEmergencyMode:()=>({isEmergencyActive:false,toggleEmergency:jest.fn()})}));
jest.mock('../data/useDatabaseResource',()=>({useDatabaseResource:jest.fn()}));
jest.mock('../data/table',()=>({...jest.requireActual('../data/table'),downloadCsv:jest.fn()}));
const save=jest.fn(),refresh=jest.fn();
beforeEach(()=>{jest.clearAllMocks();useDatabaseResource.mockImplementation(path=>({data:path==='alerts'?[{id:'alert-1',title:'Saved alert',message:'Message',status:'active'}]:[{id:'road-1',type:'road',location:'Wawa',verification:'Verified',status:'passable',submittedAt:'2026-10-01T00:00:00Z'},{id:'road-2',type:'road',location:'Dalig',status:'Pending'},{id:'evac-1',type:'evacuation',location:'Hall',status:'Pending'}],request:save,refresh,loading:false,error:null}));});
test('admin retains road filters, cards and CSV while resident report decisions are view-only',()=>{
 render(<Reports/>);fireEvent.change(screen.getByRole('combobox',{name:'Report category'}),{target:{value:'road'}});
 fireEvent.change(screen.getByRole('combobox',{name:'Report status'}),{target:{value:'approved'}});
 expect(screen.getAllByRole('button',{name:'View report'})).toHaveLength(1);
 fireEvent.click(screen.getByRole('button',{name:'Export CSV'}));expect(downloadCsv.mock.calls[0][1][1][0]).toBe('Reference pending');
 fireEvent.change(screen.getByRole('combobox',{name:'Report status'}),{target:{value:'pending'}});
 expect(screen.getByRole('button',{name:'View as list'})).toHaveAttribute('aria-pressed','true');fireEvent.click(screen.getByRole('button',{name:'View as cards'}));expect(screen.getByRole('button',{name:'View as cards'})).toHaveAttribute('aria-pressed','true');expect(screen.getByRole('button',{name:'View as list'})).toHaveAttribute('aria-pressed','false');fireEvent.click(screen.getByRole('button',{name:'View'}));
 expect(screen.queryByRole('button',{name:'Approve Report'})).not.toBeInTheDocument();
 expect(screen.queryByRole('button',{name:'Deny Report'})).not.toBeInTheDocument();
 expect(screen.getByText(/assigned Barangay Official/)).toBeInTheDocument();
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
 fireEvent.click(screen.getByRole('button',{name:'Mark Resolved'}));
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
 render(<Reports/>);const table=within(screen.getByRole('region',{name:'Report table'})).getByRole('table');expect(within(table).getByText('Barangay Official')).toBeInTheDocument();expect(within(table).getByText('Resident')).toBeInTheDocument();
 const unknown=within(table).getByText('Unknown role').closest('tr');expect(unknown.querySelector('.reporter-role-badge')).toBeNull();
 const official=within(table).getByText('Recorded official').closest('tr');fireEvent.click(within(official).getByRole('button',{name:'View report'}));expect(within(screen.getByRole('dialog')).getByText('Barangay Official')).toBeInTheDocument();expect(within(screen.getByRole('dialog')).getByText('Recorded official')).toBeInTheDocument();expect(save).not.toHaveBeenCalled();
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
 const row={id:'private-firestore-id',displayId:'RPT0007',type:'flood',status:'Pending',reporterName:'Resident',location:'Wawa',description:'Flood observation'};
 useDatabaseResource.mockImplementation(path=>({data:path==='reports'?[row]:[],request:save,refresh,loading:false,error:null}));render(<Reports/>);
 expect(screen.getAllByText('RP-00007').length).toBeGreaterThan(0);
 fireEvent.change(screen.getByPlaceholderText('Search by name, location, or report ID...'),{target:{value:'RP-00007'}});
 expect(screen.getAllByRole('button',{name:'View report'})).toHaveLength(1);
 fireEvent.click(screen.getByRole('button',{name:'Export CSV'}));
 expect(downloadCsv.mock.calls[0][1][1][0]).toBe('RP-00007');
 expect(screen.queryByText('private-firestore-id')).not.toBeInTheDocument();
});
