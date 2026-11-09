import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import MapMonitoring from './Map_Monitoring';
import { useMonitoringResource } from '../data/useMonitoringResource';
jest.mock('react-router-dom',()=>({useNavigate:()=>jest.fn(),useSearchParams:()=>[new URLSearchParams()],NavLink:({children,to})=><a href={to}>{children}</a>}));
jest.mock('./Profile_Overlay',()=>()=>null);jest.mock('./Notification',()=>()=>null);jest.mock('../Components/GlobalSearch',()=>()=>null);
jest.mock('../api/useEmergencyMode',()=>({useEmergencyMode:()=>({isEmergencyActive:false,toggleEmergency:jest.fn()})}));
jest.mock('../data/useMonitoringResource',()=>({useMonitoringResource:jest.fn()}));
jest.mock('../Components/LiveMap',()=>({records,selectedId,onSelect})=><div aria-label="Map under test" data-records={records.map(item=>item.id).join(',')} data-selected={selectedId||''}><button onClick={()=>onSelect(null)}>Clear test selection</button></div>);
const saved={syncedAt:'2026-11-08T02:00:00Z',reportsAuthoritative:true,reports:[{id:'f',type:'flood',status:'Verified',verification:'Verified',location:'Saved flood location',waterLevel:'Knee deep',latitude:14.8187,longitude:120.9054},{id:'r',type:'road',status:'Pending',roadStatus:'Not Passable',roadName:'Saved road location'},{id:'outside',type:'flood',status:'Verified',latitude:0,longitude:0,location:'Outside municipality'}],roadConditions:[],evacuationCenters:[{id:'c',name:'Saved evacuation center',status:'Open',occupied:5,capacity:20,latitude:14.817,longitude:120.906}]};
beforeEach(()=>{useMonitoringResource.mockReturnValue({data:saved,loading:false,error:null,refresh:jest.fn()});});
test('readable location cards keep filtering, selection and the original records',()=>{
 render(<MapMonitoring/>);expect(screen.getByText('Saved flood location')).toBeInTheDocument();expect(screen.queryByText('Outside municipality')).not.toBeInTheDocument();
 const map=screen.getByLabelText('Map under test');expect(map.dataset.records.split(',')).toHaveLength(3);fireEvent.click(screen.getByText('Saved flood location'));expect(map.dataset.selected).toBe('flood:f');expect(screen.getByText('Saved flood location').closest('button')).toHaveAttribute('aria-pressed','true');
 fireEvent.change(screen.getByLabelText('Map layer'),{target:{value:'road'}});expect(screen.getByText('Saved road location')).toBeInTheDocument();expect(screen.queryByText('Saved flood location')).not.toBeInTheDocument();
 fireEvent.change(screen.getByLabelText('Map layer'),{target:{value:'all'}});fireEvent.change(screen.getByLabelText('Verification'),{target:{value:'verified'}});expect(screen.queryByText('Saved road location')).not.toBeInTheDocument();expect(screen.getByText('Saved evacuation center')).toBeInTheDocument();
 fireEvent.change(screen.getByLabelText('Search locations'),{target:{value:'flood location'}});expect(map.dataset.records).toBe('flood:f');
});
test('legend groups reuse supported statuses and unpositioned records remain explicit',()=>{
 render(<MapMonitoring/>);const legend=screen.getByRole('group',{name:'Map legend'});for(const label of ['Flood reports','Road reports','Evacuation centers','Nearby locations'])expect(within(legend).getByRole('region',{name:label})).toBeInTheDocument();
 expect(screen.queryByText('14.818700, 120.905400')).not.toBeInTheDocument();expect(screen.getByText(/1 without coordinates/)).toBeInTheDocument();expect(within(legend).getByText('Closed / capacity unknown')).toBeInTheDocument();
});
test('refresh and error states remain available',()=>{
 const refresh=jest.fn();useMonitoringResource.mockReturnValue({data:saved,loading:false,error:new Error('Read unavailable'),refresh});render(<MapMonitoring/>);expect(screen.getByRole('alert')).toHaveTextContent('Read unavailable');fireEvent.click(screen.getByRole('button',{name:'Refresh'}));expect(refresh).toHaveBeenCalledTimes(1);
});

test('cards omit coordinates while place names and raw map records remain intact',()=>{
 const title='Near MacArthur Highway, Balagtas, Bulacan (14.815531, 120.910252)';const report={id:'coordinate-title',type:'flood',status:'Verified',verification:'Verified',location:title,latitude:14.815531,longitude:120.910252};useMonitoringResource.mockReturnValue({data:{...saved,reports:[report],evacuationCenters:[]},loading:false,error:null,refresh:jest.fn()});render(<MapMonitoring/>);expect(screen.getByText('Near MacArthur Highway, Balagtas, Bulacan')).toBeInTheDocument();expect(screen.queryByText(title)).not.toBeInTheDocument();expect(screen.queryByText('14.815531, 120.910252')).not.toBeInTheDocument();expect(report.location).toBe(title);fireEvent.click(screen.getByText('Near MacArthur Highway, Balagtas, Bulacan'));expect(screen.getByLabelText('Map under test').dataset.selected).toBe('flood:coordinate-title');
});

test('fullscreen reuses the map and panel, keeps filters and selection, and exits with Escape',()=>{
 const {container}=render(<MapMonitoring/>);const map=screen.getByLabelText('Map under test');const panel=screen.getByRole('complementary',{name:'Location records'});
 fireEvent.click(screen.getByRole('button',{name:'Enter fullscreen'}));expect(container.querySelector('.mm-shell')).toHaveClass('mm-fullscreen');
 fireEvent.click(screen.getByRole('button',{name:'Hide locations'}));expect(panel).toHaveAttribute('hidden');expect(screen.getByRole('button',{name:'Show locations'})).toHaveAttribute('aria-expanded','false');
 fireEvent.click(screen.getByRole('button',{name:'Show locations'}));expect(panel).not.toHaveAttribute('hidden');expect(screen.getByLabelText('Map under test')).toBe(map);
 fireEvent.click(screen.getByText('Saved flood location'));expect(map.dataset.selected).toBe('flood:f');fireEvent.change(screen.getByLabelText('Search locations'),{target:{value:'flood location'}});expect(map.dataset.records).toBe('flood:f');
 fireEvent.keyDown(document,{key:'Escape'});expect(container.querySelector('.mm-shell')).not.toHaveClass('mm-fullscreen');expect(screen.getByLabelText('Map under test')).toBe(map);expect(map.dataset.selected).toBe('flood:f');expect(screen.getByLabelText('Search locations')).toHaveValue('flood location');
});

test('fullscreen toggle restores page scrolling and location records',()=>{
 const {container}=render(<MapMonitoring/>);const previous=document.body.style.overflow;fireEvent.click(screen.getByRole('button',{name:'Enter fullscreen'}));expect(document.body.style.overflow).toBe('hidden');fireEvent.click(screen.getByRole('button',{name:'Exit fullscreen'}));expect(document.body.style.overflow).toBe(previous);expect(container.querySelector('.mm-shell')).not.toHaveClass('mm-fullscreen');expect(screen.getByRole('complementary',{name:'Location records'})).not.toHaveAttribute('hidden');
});
