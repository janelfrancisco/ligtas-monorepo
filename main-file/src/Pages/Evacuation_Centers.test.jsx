import React from 'react';
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react';
import Centers from './Evacuation_Centers';
import { useDatabaseResource } from '../data/useDatabaseResource';
import { apiRequest, getSessionUser } from '../api/client';
jest.mock('react-router-dom',()=>({useNavigate:()=>jest.fn(),useSearchParams:()=>[new URLSearchParams()],NavLink:({children})=><span>{children}</span>}));
jest.mock('./Profile_Overlay',()=>()=>null);jest.mock('./Notification',()=>()=>null);
jest.mock('../api/useEmergencyMode',()=>({useEmergencyMode:()=>({isEmergencyActive:false,toggleEmergency:jest.fn()})}));
jest.mock('../api/client',()=>({getSessionUser:jest.fn(),apiRequest:jest.fn().mockResolvedValue([])}));
jest.mock('../data/useDatabaseResource',()=>({useDatabaseResource:jest.fn()}));
jest.mock('../Components/LiveMap',()=>({__esModule:true,default:({records,selectedId,onSelect,fitRecords})=><div data-testid="center-map" data-selected={selectedId||''} data-fit={String(fitRecords)}>{records.map(record=><button key={record.id} onClick={()=>onSelect(record.id)}>Marker {record.id}</button>)}</div>}));
jest.mock('./Register_Centers',()=>({__esModule:true,default:({onSubmit,onClose})=><div role="dialog"><button onClick={()=>onSubmit({centerName:'New center',barangayId:'barangay_santol',location:'Recorded address',capacity:'200',availability:'Available',latitude:'14.8187',longitude:'120.9054',facilities:[],contactPerson:'Contact',contactNumber:'09171234567'}).then(onClose).catch(()=>{})}>Submit new center</button></div>}));
const make=(id,capacity,occupied,status='OPEN')=>({id,name:'Center '+id,address:'Recorded address',capacity,occupied,status,barangayId:'barangay_santol',latitude:14.8187,longitude:120.9054,updatedAt:'2026-11-12T00:00:00Z'});
const fixtures=[make('a',100,10),make('b',200,180),make('c',50,50),make('d',120,0,'CLOSED')];
const save=jest.fn(),refresh=jest.fn();
beforeEach(()=>{apiRequest.mockResolvedValue([]);save.mockReset();refresh.mockReset();getSessionUser.mockReturnValue({role:'SUPER_ADMIN'});useDatabaseResource.mockReturnValue({data:fixtures,request:save,refresh,loading:false,error:null});});
test('summary uses all records and open capacity only, independently of filters',()=>{
 render(<Centers/>);const summary=document.querySelector('.ec-summary');
 for(const [label,value] of [['Total Centers','4'],['Open Centers','3'],['Current Evacuees','240'],['Available Spaces','110']])expect(within(summary).getByText(label).closest('article')).toHaveTextContent(value);
 expect(screen.queryByTestId('center-map')).not.toBeInTheDocument();
 fireEvent.change(screen.getByRole('combobox',{name:'Filter operational status'}),{target:{value:'Closed'}});
 expect(within(summary).getByText('Total Centers').closest('article')).toHaveTextContent('4');
 expect(screen.queryByText('Center a')).not.toBeInTheDocument();expect(screen.getByText('Center d')).toBeInTheDocument();
});
test('map mode reuses the fitted map and selecting a marker opens the correct details',async()=>{
 render(<Centers/>);fireEvent.click(screen.getByRole('button',{name:'View Center a on map'}));
 expect(screen.getByTestId('center-map')).toHaveAttribute('data-selected','center:a');
 expect(screen.getByTestId('center-map')).toHaveAttribute('data-fit','true');
 fireEvent.click(screen.getByRole('button',{name:'Marker center:b'}));
 expect(screen.getByRole('dialog')).toHaveTextContent('Center b');
 fireEvent.click(screen.getByRole('button',{name:'View on Map'}));expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
test('directory pagination, search and filters work together',()=>{
 useDatabaseResource.mockReturnValue({data:Array.from({length:12},(_,i)=>make('entry'+String(i).padStart(2,'0'),100,i)),request:save,refresh,loading:false,error:null});
 render(<Centers/>);expect(screen.queryByText('Center entry11')).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Next'}));expect(screen.getByText('Center entry11')).toBeInTheDocument();
 fireEvent.change(screen.getByRole('textbox',{name:'Search centers'}),{target:{value:'entry00'}});
 expect(screen.getByText('Center entry00')).toBeInTheDocument();expect(screen.getByRole('button',{name:'Next'})).toBeDisabled();
 fireEvent.change(screen.getByRole('combobox',{name:'Filter availability'}),{target:{value:'Full'}});expect(screen.getByText('No centers match your search.')).toBeInTheDocument();
});

test('deactivation asks for confirmation, cancels without writes, and reports success',async()=>{save.mockResolvedValue(make('d',120,0,'OPEN'));render(<Centers/>);fireEvent.click(screen.getByRole('button',{name:'Reactivate Center d'}));expect(screen.getByRole('alertdialog')).toHaveTextContent('Reactivate center?');fireEvent.click(screen.getByRole('button',{name:'Cancel',exact:true}));expect(save).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'Reactivate Center d'}));fireEvent.click(screen.getByRole('button',{name:'Reactivate center',exact:true}));await waitFor(()=>expect(save).toHaveBeenCalledWith('/d',expect.objectContaining({method:'PATCH',body:expect.objectContaining({status:'OPEN'})})));await waitFor(()=>expect(screen.getByRole('alertdialog')).toHaveTextContent('Center updated'));});
test('occupied-center deactivation is blocked and failed saves never claim success',async()=>{render(<Centers/>);fireEvent.click(screen.getByRole('button',{name:'Deactivate Center a'}));expect(screen.getByRole('alertdialog')).toHaveTextContent('Check out all current occupants');expect(save).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'Done'}));save.mockRejectedValue(new Error('Center update denied'));fireEvent.click(screen.getByRole('button',{name:'Reactivate Center d'}));fireEvent.click(screen.getByRole('button',{name:'Reactivate center',exact:true}));await waitFor(()=>expect(screen.getByRole('alertdialog')).toHaveTextContent('Update unsuccessful'));expect(screen.getByRole('alertdialog')).toHaveTextContent('Center update denied');});
test('registration success and failure each show an explicit result',async()=>{save.mockRejectedValueOnce(new Error('Registration denied'));render(<Centers/>);fireEvent.click(screen.getByRole('button',{name:/Register New Center/}));fireEvent.click(screen.getByRole('button',{name:'Submit new center'}));await waitFor(()=>expect(screen.getByRole('alertdialog')).toHaveTextContent('Registration unsuccessful'));fireEvent.click(screen.getByRole('button',{name:'Done'}));save.mockResolvedValueOnce({id:'new'});fireEvent.click(screen.getByRole('button',{name:'Submit new center'}));await waitFor(()=>expect(screen.getByRole('alertdialog')).toHaveTextContent('Center registered'));expect(screen.queryByRole('dialog')).not.toBeInTheDocument();});

test('LGU Admin can manage centers and deactivation needs a reason', async () => {
  getSessionUser.mockReturnValue({role:'LGU_ADMIN'});
  useDatabaseResource.mockReturnValue({data:[make('empty',100,0)],request:save,refresh,loading:false,error:null});
  save.mockResolvedValue({...make('empty',100,0,'CLOSED'),deactivationReason:'Building inspection'});
  render(<Centers/>);
  expect(screen.getByRole('button',{name:'Edit Center empty'})).toBeEnabled();
  fireEvent.click(screen.getByRole('button',{name:'Deactivate Center empty'}));
  const dialog=screen.getByRole('alertdialog');
  const confirm=within(dialog).getByRole('button',{name:'Deactivate center',exact:true});
  expect(confirm).toBeDisabled();
  fireEvent.change(within(dialog).getByLabelText('Deactivation reason'),{target:{value:'Building inspection'}});
  fireEvent.click(confirm);
  await waitFor(()=>expect(save).toHaveBeenCalledWith('/empty',expect.objectContaining({body:expect.objectContaining({status:'CLOSED',deactivationReason:'Building inspection'})})));
});

test('evacuation monitoring contains the moved charts with actual analytics endpoint data',()=>{
 useDatabaseResource.mockImplementation(path=>path.startsWith('analytics/evacuation')?{data:{activeAvailable:true,centersAvailable:true,totalEvacuees:3,byBarangay:[{id:'barangay_wawa',name:'Wawa',count:3}],utilization:[{id:'wc',name:'Wawa Center',occupied:3,capacity:10,percentage:30}],barangayMaximum:3,utilizationMaximum:100},loading:false,error:null}:{data:fixtures,request:save,refresh,loading:false,error:null});
 render(<Centers/>);expect(screen.getByRole('heading',{name:'Evacuees by Barangay'})).toBeInTheDocument();expect(screen.getByRole('heading',{name:'Evacuation Center Utilization'})).toBeInTheDocument();expect(screen.getByText('30%')).toBeInTheDocument();expect(screen.getByText('3 people')).toBeInTheDocument();
});
