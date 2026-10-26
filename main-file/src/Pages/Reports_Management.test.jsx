import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import Reports from './Reports_Management';
import { useDatabaseResource } from '../data/useDatabaseResource';
import { downloadCsv } from '../data/table';
jest.mock('react-router-dom',()=>({useNavigate:()=>jest.fn(),NavLink:({children})=><span>{children}</span>}));
jest.mock('./Profile_Overlay',()=>()=>null);
jest.mock('./Notification',()=>()=>null);
jest.mock('../api/useEmergencyMode',()=>({useEmergencyMode:()=>({isEmergencyActive:false,toggleEmergency:jest.fn()})}));
jest.mock('../data/useDatabaseResource',()=>({useDatabaseResource:jest.fn()}));
jest.mock('../data/table',()=>({...jest.requireActual('../data/table'),downloadCsv:jest.fn()}));
const save=jest.fn(),refresh=jest.fn();
beforeEach(()=>{jest.clearAllMocks();useDatabaseResource.mockImplementation(path=>({data:path==='alerts'?[{id:'alert-1',title:'Saved alert',message:'Message',status:'active'}]:[{id:'road-1',type:'road',location:'Wawa',verification:'Verified',status:'passable',submittedAt:'2026-10-01T00:00:00Z'},{id:'road-2',type:'road',location:'Dalig',status:'Pending'},{id:'evac-1',type:'evacuation',location:'Hall',status:'Pending'}],request:save,refresh,loading:false,error:null}));});
test('road filters, cards, CSV and approve send the correct report and status',async()=>{
 render(<Reports/>);fireEvent.click(screen.getByRole('button',{name:/Roads Conditions Reports/}));
 fireEvent.change(screen.getByRole('combobox',{name:'Report status'}),{target:{value:'approved'}});
 expect(screen.getAllByRole('button',{name:'View report'})).toHaveLength(1);
 fireEvent.click(screen.getByRole('button',{name:'Export CSV'}));expect(downloadCsv.mock.calls[0][1][1][0]).toBe('road-1');
 fireEvent.change(screen.getByRole('combobox',{name:'Report status'}),{target:{value:'pending'}});
 fireEvent.click(screen.getByRole('button',{name:'Cards'}));fireEvent.click(screen.getByRole('button',{name:'View'}));
 fireEvent.click(screen.getByRole('button',{name:'Approve Report'}));
 await waitFor(()=>expect(save).toHaveBeenCalledWith('/road-2',{method:'PATCH',body:{status:'Verified'}}));
 await waitFor(()=>expect(screen.queryByRole('dialog')).not.toBeInTheDocument());expect(refresh).toHaveBeenCalled();
});
test('alert history loads actual alerts and cannot approve them as reports; evacuation tab uses records',()=>{
 render(<Reports/>);fireEvent.click(screen.getByRole('button',{name:/Announcement\/Alert History/}));fireEvent.click(screen.getByRole('button',{name:'View report'}));
 expect(screen.getByRole('button',{name:'Approve Report'})).toBeDisabled();expect(screen.getByRole('button',{name:'Deny Report'})).toBeDisabled();
 expect(within(screen.getByRole('dialog')).getByText('Saved alert — Message')).toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'Close report details'}));
 fireEvent.click(screen.getByRole('button',{name:/Evacuation Reports/}));expect(screen.getAllByRole('button',{name:'View report'})).toHaveLength(1);
});
test('failed review keeps the dialog open and shows the error',async()=>{
 save.mockRejectedValueOnce(new Error('Could not save'));render(<Reports/>);fireEvent.click(screen.getByRole('button',{name:/Roads Conditions Reports/}));
 fireEvent.change(screen.getByRole('combobox',{name:'Report status'}),{target:{value:'pending'}});fireEvent.click(screen.getByRole('button',{name:'View report'}));fireEvent.click(screen.getByRole('button',{name:'Deny Report'}));
 expect(await screen.findByRole('alert')).toHaveTextContent('Could not save');expect(screen.getByRole('dialog')).toBeInTheDocument();expect(refresh).not.toHaveBeenCalled();
});

test('an open report reflects later mobile review changes', () => {
 let status = 'Pending';
 useDatabaseResource.mockImplementation(path => ({ data: path === 'reports' ? [{ id: 'flood-sync', type: 'flood', location: 'Borol', verification: status }] : [], request: save, refresh, loading: false, error: null }));
 const { rerender } = render(<Reports />);
 fireEvent.click(screen.getByRole('button', { name: 'View report' }));
 expect(within(screen.getByRole('dialog')).getByText('Pending')).toBeInTheDocument();
 status = 'Verified'; rerender(<Reports />);
 expect(within(screen.getByRole('dialog')).getByText('Approved')).toBeInTheDocument();
 expect(within(screen.getByRole('dialog')).queryByText('Pending')).not.toBeInTheDocument();
});
test('approved reports expose Mark Resolved and submit the actual resolution status',async()=>{
 render(<Reports/>);fireEvent.click(screen.getByRole('button',{name:/Roads Conditions Reports/}));
 fireEvent.change(screen.getByRole('combobox',{name:'Report status'}),{target:{value:'approved'}});
 fireEvent.click(screen.getByRole('button',{name:'View report'}));
 fireEvent.click(screen.getByRole('button',{name:'Mark Resolved'}));
 await waitFor(()=>expect(save).toHaveBeenCalledWith('/road-1',{method:'PATCH',body:{status:'Resolved'}}));
});
test('resolved status takes precedence over a legacy verification flag and prevents another resolve action',()=>{
 useDatabaseResource.mockImplementation(path=>({data:path==='reports'?[{id:'done',type:'flood',location:'Wawa',status:'Resolved',verification:'Verified'}]:[],request:save,refresh,loading:false,error:null}));
 render(<Reports/>);fireEvent.click(screen.getByRole('button',{name:'View report'}));
 expect(screen.getByRole('button',{name:'Resolved'})).toBeDisabled();expect(screen.queryByRole('button',{name:'Mark Resolved'})).not.toBeInTheDocument();
});
