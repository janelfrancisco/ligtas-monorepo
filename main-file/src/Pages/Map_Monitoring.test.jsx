import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import MapMonitoring from './Map_Monitoring';
import { useMonitoringResource } from '../data/useMonitoringResource';
jest.mock('react-router-dom',()=>({useNavigate:()=>jest.fn(),useSearchParams:()=>[new URLSearchParams()],NavLink:({children,to})=><a href={to}>{children}</a>}));
jest.mock('./Profile_Overlay',()=>()=>null);jest.mock('./Notification',()=>()=>null);jest.mock('../Components/GlobalSearch',()=>()=>null);
jest.mock('../api/useEmergencyMode',()=>({useEmergencyMode:()=>({isEmergencyActive:false,toggleEmergency:jest.fn()})}));
jest.mock('../data/useMonitoringResource',()=>({useMonitoringResource:jest.fn()}));
jest.mock('../Components/LiveMap',()=>({records,selectedId,onSelect})=><div aria-label="Map under test" data-records={records.map(item=>item.id).join(',')} data-selected={selectedId||''}><button onClick={()=>onSelect(null)}>Clear test selection</button>{records.filter(item=>item.overlapReports).map(item=><button key={item.id} onClick={()=>onSelect(item.id)}>Select test flood line</button>)}</div>);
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

test('only resolved reports are excluded from the map, locations and matching counts',()=>{
 const reports=[
  {...saved.reports[0],id:'pending',latitude:14.819,location:'Pending incident',status:'Pending',verification:'Verified'},
  {...saved.reports[1],id:'review',roadName:'Under review incident',status:'Under Review',verification:'Pending'},
  {...saved.reports[0],id:'verified',location:'Verified incident'},
  {...saved.reports[0],id:'resolved-flood',location:'Resolved flood incident',status:'Resolved',verification:'Verified'},
  {...saved.reports[1],id:'resolved-road',roadName:'Resolved road incident',status:'Resolved',verification:'Verified'},
 ];
 const data={...saved,reports};useMonitoringResource.mockReturnValue({data,loading:false,error:null,refresh:jest.fn()});
 render(<MapMonitoring/>);
 expect(screen.getByLabelText('Map under test').dataset.records).toBe('center:c,flood:pending,flood:verified,road:review');
 const panel=screen.getByRole('complementary',{name:'Location records'});
 for(const title of ['Pending incident','Under review incident','Verified incident'])expect(within(panel).getByText(title)).toBeInTheDocument();
 expect(within(panel).queryByText('Resolved flood incident')).not.toBeInTheDocument();
 expect(within(panel).queryByText('Resolved road incident')).not.toBeInTheDocument();
 expect(within(panel).getByRole('heading',{name:'Locations 4'})).toBeInTheDocument();
 expect(screen.getByText('4 matching Balagtas records · 3 map locations · 1 without coordinates')).toBeInTheDocument();
 expect(data.reports).toHaveLength(5);expect(data.reports[3].status).toBe('Resolved');
});

test('resolving and reopening a report updates map rows, sidebar and counts without manual refresh',()=>{
 let data={...saved,reports:[saved.reports[0]],evacuationCenters:[]};const refresh=jest.fn();
 useMonitoringResource.mockImplementation(()=>({data,loading:false,error:null,refresh}));
 const {rerender}=render(<MapMonitoring/>);
 fireEvent.click(screen.getByText('Saved flood location'));
 expect(screen.getByLabelText('Map under test').dataset.records).toBe('flood:f');
 data={...data,reports:[{...data.reports[0],status:'Resolved',verification:'Verified'}]};rerender(<MapMonitoring/>);
 expect(screen.getByLabelText('Map under test').dataset.records).toBe('');
 expect(screen.queryByText('Saved flood location')).not.toBeInTheDocument();
 expect(screen.getByText('0 matching Balagtas records · 0 map locations · 0 without coordinates')).toBeInTheDocument();
 expect(screen.getByText('No locations match the filters.')).toBeInTheDocument();
 data={...data,reports:[{...data.reports[0],status:'Under Review',verification:'Pending'}]};rerender(<MapMonitoring/>);
 expect(screen.getByLabelText('Map under test').dataset.records).toBe('flood:f');
 expect(screen.getByText('Saved flood location')).toBeInTheDocument();
 expect(screen.getByText('1 matching Balagtas records · 1 map locations · 0 without coordinates')).toBeInTheDocument();
 expect(refresh).not.toHaveBeenCalled();
});

test('the map and Locations share consolidated selection, report links, counts and filtering', () => {
 const flood = (id, start, end, createdAt, extra = {}) => ({ ...saved.reports[0], id, displayId:'RP-0000'+id, location:'Tennessee Street', latitude:start, createdAt, path:[[start,120.9054],[end,120.9054]], ...extra });
 const reports = [flood('1',14.8187,14.8189,100,{displayId:'RPT0001'}), flood('2',14.8188,14.819,200,{displayId:undefined,reportDisplayId:'RPT0002',waterLevel:'Chest Deep'}), flood('3',14.82,14.8202,50), flood('4',14.8188,14.8195,300,{status:'Pending',verification:'Pending'})];
 useMonitoringResource.mockReturnValue({data:{...saved,reports,evacuationCenters:[]},loading:false,error:null});
 render(<MapMonitoring/>);
 expect(screen.getByText('4 matching Balagtas records · 3 map locations · 0 without coordinates')).toBeInTheDocument();
 const panel = screen.getByRole('complementary',{name:'Location records'});
 const group = within(panel).getByRole('button',{name:/Tennessee Street.*2 active reports/});
 expect(group).toHaveTextContent('Highest reported water level: Chest Deep');
 fireEvent.click(screen.getByRole('button',{name:'Select test flood line'}));
 expect(group).toHaveAttribute('aria-expanded','true');
 const entries = within(panel).getByRole('list',{name:'Active reports'});
 expect(within(entries).getAllByRole('link').map(link=>link.textContent)).toEqual(['RP-00002','RP-00001']);
 expect(within(entries).getByRole('link',{name:'RP-00001'})).toHaveAttribute('href','/Reports_Management?search=RP-00001');
 fireEvent.click(group); expect(group).toHaveAttribute('aria-expanded','false');
 fireEvent.click(group); expect(screen.getByLabelText('Map under test')).toHaveAttribute('data-selected','flood:2');
 fireEvent.change(screen.getByLabelText('Search locations'),{target:{value:'RP-00001'}});
 expect(screen.getByLabelText('Map under test')).toHaveAttribute('data-records','flood:2');
 fireEvent.change(screen.getByLabelText('Verification'),{target:{value:'pending'}});
 expect(within(panel).queryByText('2 active reports')).not.toBeInTheDocument();
});

test('location condition and review badges share a single row',()=>{
 render(<MapMonitoring/>);const card=screen.getByText('Saved flood location').closest('button');const review=card.querySelector('.mm-record-review');const condition=card.querySelector('.mm-record-status');expect(review.parentElement).toBe(condition.parentElement);expect(condition.parentElement).toHaveClass('mm-record-badges');
});
