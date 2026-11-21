import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import Dashboard from './Dashboard';
import { useMonitoringResource } from '../data/useMonitoringResource';
const mockNavigate = jest.fn();
import { useDatabaseResource } from '../data/useDatabaseResource';
jest.mock('react-router-dom', () => ({ useNavigate: () => mockNavigate, useSearchParams: () => [new URLSearchParams()], NavLink: ({ children }) => <span>{children}</span> }));
jest.mock('./Profile_Overlay', () => () => null);
jest.mock('./Notification', () => () => null);
jest.mock('../Components/LiveMap', () => () => <button>Fit visible locations</button>);
jest.mock('../data/useMonitoringResource', () => ({ useMonitoringResource: jest.fn() }));
jest.mock('../api/useEmergencyMode', () => ({ useEmergencyMode: () => ({ isEmergencyActive: false, toggleEmergency: jest.fn() }) }));
jest.mock('../data/useDatabaseResource', () => ({ useDatabaseResource: jest.fn() }));
beforeEach(() => { mockNavigate.mockClear(); useMonitoringResource.mockReturnValue({ data: {}, loading: false, error: null, refresh: jest.fn() }); });
const resource = data => ({ data, loading: false, error: null, refresh: jest.fn() });

test('road conditions refresh, open complete reports and link to the road category', () => {
 const refresh = jest.fn();
 const reports = [
  {id:'road-a',type:'road',roadName:'Recorded road',location:'Barangay Wawa',reporterName:'Recorded official',status:'Verified',roadStatus:'Limited Access',description:'Complete road report instructions.',createdAt:'2026-11-12T04:30:00Z',attachments:[{url:'https://example.test/road.jpg'}]},
  {id:'road-b',type:'road',roadName:'Recorded road',status:'Verified',roadStatus:'Passable',createdAt:'2026-11-12T03:30:00Z'},
  {id:'rejected',type:'road',roadName:'Rejected road',status:'Rejected',verification:'Verified',roadStatus:'Passable'},
  {id:'resolved',type:'road',roadName:'Resolved road',status:'Resolved',verification:'Verified',roadStatus:'Not Passable'},
 ];
 useMonitoringResource.mockReturnValue({data:{reports,reportsAuthoritative:true,syncedAt:'2026-11-12T05:00:00Z'},loading:false,error:null,refresh});
 useDatabaseResource.mockImplementation(() => resource({}));
 render(<Dashboard />);
 const panel = screen.getByRole('heading', {name:'Recorded Road Conditions'}).closest('article');
 expect(within(panel).getAllByRole('button', {name:/View road report:/})).toHaveLength(2);
 const counters = panel.querySelector('.db-summary');
 expect(counters.children[0]).toHaveTextContent('Passable1');
 expect(counters.children[1]).toHaveTextContent('Limited Access1');
 expect(counters.children[2]).toHaveTextContent('Not Passable0');
 fireEvent.click(within(panel).getByRole('button', {name:'Refresh road reports'}));
 expect(refresh).toHaveBeenCalledTimes(1);
 const row = within(panel).getAllByRole('button', {name:'View road report: Recorded road'})[0];
 expect(row.querySelector('time')).toHaveTextContent('Nov');
 expect(row.querySelector('time')).not.toHaveTextContent('Manila');
 row.focus(); fireEvent.click(row);
 const modal = screen.getByRole('dialog');
 expect(modal).toHaveTextContent('Complete road report instructions.');
 expect(modal).toHaveTextContent('Recorded official');
 expect(modal).toHaveTextContent('Barangay Wawa');
 expect(within(modal).getByRole('button', {name:'Enlarge report photo 1'})).toBeInTheDocument();
 expect(within(modal).queryByRole('button', {name:'Mark Resolved'})).not.toBeInTheDocument();
 fireEvent.click(within(modal).getByRole('button', {name:'Close report details'}));
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
 expect(row).toHaveFocus();
 fireEvent.click(within(panel).getByRole('button', {name:'View All'}));
 expect(mockNavigate).toHaveBeenLastCalledWith('/Reports_Management?category=road');
});

test('recent alerts show up to five priority-sorted active records and open complete details', () => {
 const now = Date.now();
 const date = minutes => new Date(now - minutes * 60000).toISOString();
 const message = 'Read the complete safety instructions. '.repeat(20) + 'Final instruction.';
 const newest = {id:'newest',title:'Newest advisory',status:'published',priority:'Normal',publishedAt:date(1),message,category:'Flood Warning',coverageArea:'municipality',recommendations:['Use the assigned evacuation center.']};
 const records = [
  {id:'old',title:'Older critical',status:'active',priority:'Critical',publishedAt:date(10)},
  {id:'third',title:'Third advisory',status:'monitoring',priority:'High',publishedAt:date(3)},
  {id:'second',title:'Second advisory',status:'active',priority:'Critical',publishedAt:date(2)},
  newest, {...newest}, {...newest,id:'duplicate-copy',publishedAt:date(1.5)},
  {id:'draft',title:'Hidden draft',status:'draft',publishedAt:date(0)},
  {id:'expired',title:'Expired advisory',status:'published',publishedAt:date(0),expiresAt:date(1)},
  {id:'inactive',title:'Inactive advisory',status:'published',isActive:false,publishedAt:date(0)},
 ];
 useDatabaseResource.mockImplementation(path => resource(path === 'dashboard' ? {updatedAt:date(0),recentAlerts:records} : {}));
 render(<Dashboard />);
 const panel = screen.getByRole('heading', {name:'Recent Active Alerts'}).closest('.alerts-panel');
 expect(within(panel).getAllByRole('heading', {level:3}).map(heading => heading.textContent)).toEqual(['Second advisory','Older critical','Third advisory','Newest advisory']);
 expect(panel.querySelectorAll('.dashboard-alert-preview')).toHaveLength(4);
 expect(within(panel).getByText('Normal')).toBeInTheDocument();
 expect(panel.querySelector('time')).not.toHaveTextContent('Manila');
 expect(panel.querySelector('time')).toHaveAttribute('dateTime',date(2));
 const details = within(panel).getByRole('button', {name:'View details: Newest advisory'});
 details.focus(); fireEvent.click(details);
 const dialog = screen.getByRole('dialog', {name:'Alert Details'});
 expect(dialog).toHaveTextContent('Final instruction.');
 expect(dialog).toHaveTextContent('All barangays in Balagtas');
 expect(dialog).toHaveTextContent('Use the assigned evacuation center.');
 expect(within(dialog).getByRole('button', {name:'Close alert details'})).toHaveFocus();
 fireEvent.keyDown(document, {key:'Escape'});
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
 expect(details).toHaveFocus();
 fireEvent.click(within(panel).getByRole('button', {name:/View all/i}));
 expect(mockNavigate).toHaveBeenLastCalledWith('/Alerts_Management');
});
test('preview panels are explicitly labeled and missing records never invent occupancy', () => {
 useDatabaseResource.mockImplementation(() => ({ ...resource({}), error: new Error('Offline') }));
 render(<Dashboard />);
 expect(screen.queryByText('Sample chart')).not.toBeInTheDocument();
 expect(screen.getByText('Sample data')).toBeInTheDocument();
 expect(screen.getByText('Weather unavailable')).toBeInTheDocument();
 expect(screen.queryByText('28°C')).not.toBeInTheDocument();
 expect(screen.queryByText(/811|Flood Alert Level: WARNING|July 1, 2026/)).not.toBeInTheDocument();
});
test('Balagtas weather and reported flood categories replace samples without manufacturing metre readings',()=>{
 const observedAt=new Date(Date.now()-60000).toISOString();
 const trend={count:1,note:'Verified local observations',defaultSeries:'flood',series:[{id:'flood',count:1,note:'Verified local observations',chart:{points:[{index:23,x:850,y:134,title:'07:00–08:00 Manila: Knee deep; 1 reports'}],segments:['M850 134'],yTicks:[{label:'Knee deep',y:134}],xTicks:[{label:'08:00',x:900}]}}]};
 useDatabaseResource.mockImplementation(path=>resource(path==='dashboard/weather'?{observedAt,temperatureC:29.2,humidity:80,windKmh:0,rain24hMm:0,visibilityKm:12,condition:'Clear sky',icon:'☀️',status:'available'}:{updatedAt:observedAt,waterTrend:trend}));
 render(<Dashboard/>);
 expect(screen.getByText('29.2°C')).toBeInTheDocument();expect(screen.getByText('Clear sky')).toBeInTheDocument();
 expect(screen.getByText('Model estimate')).toBeInTheDocument();
 expect(screen.getByRole('img',{name:/Last 24 hours of verified/})).toHaveTextContent('Knee deep');
 expect(screen.queryByText(/Water Level: 3.5 m/)).not.toBeInTheDocument();
 expect(screen.getAllByText('0 km/h').length).toBeGreaterThan(0);
});
test('stale weather is dated and missing values stay unavailable',()=>{
 const observedAt=new Date(Date.now()-10*60000).toISOString();
 useDatabaseResource.mockImplementation(path=>resource(path==='dashboard/weather'?{observedAt,temperatureC:27,humidity:90,windKmh:5,rain24hMm:null,visibilityKm:null,condition:'Rain',icon:'🌧️',status:'stale',error:'Cached during an outage'}:{}));
 render(<Dashboard/>);
 expect(screen.getByText('Cached estimate')).toBeInTheDocument();expect(screen.getByText(/Cached during an outage/)).toBeInTheDocument();
 expect(screen.queryByText('45 mm')).not.toBeInTheDocument();expect(screen.queryByText('3 km')).not.toBeInTheDocument();
});

test('partial weather keeps available readings and shows missing fields without hiding the card',()=>{
 const observedAt=new Date(Date.now()-60000).toISOString();
 useDatabaseResource.mockImplementation(path=>resource(path==='dashboard/weather'?{observedAt,temperatureC:24.8,humidity:null,windKmh:0,rain24hMm:0,visibilityKm:null,condition:'Light drizzle',icon:'🌦️',status:'available'}:{}));
 render(<Dashboard/>);
 const panel=screen.getByRole('heading',{name:/Weather Conditions/}).closest('article');
 expect(within(panel).getByText('24.8°C')).toBeInTheDocument();expect(within(panel).getByText('Light drizzle')).toBeInTheDocument();
 expect(within(panel).getAllByText('0 km/h')).toHaveLength(2);expect(within(panel).getAllByText('0 mm')).toHaveLength(2);
 expect(within(panel).queryByText('Weather unavailable')).not.toBeInTheDocument();
 expect(within(panel).getAllByText('—')).toHaveLength(3);
});
test('the existing refresh button refreshes reports and weather together',()=>{
 const dashboardRefresh=jest.fn(),weatherRefresh=jest.fn();
 useDatabaseResource.mockImplementation(path=>({...resource({}),refresh:path==='dashboard/weather'?weatherRefresh:dashboardRefresh}));
 render(<Dashboard/>);fireEvent.click(screen.getByRole('button',{name:'Refresh dashboard'}));
 expect(dashboardRefresh).toHaveBeenCalledTimes(1);expect(weatherRefresh).toHaveBeenCalledTimes(1);
});
test('saved alerts and center records replace sample panels and zero counts remain valid', () => {
 useDatabaseResource.mockImplementation(path => resource(path === 'dashboard' ? { updatedAt: '2026-10-05T04:00:00Z', pendingReports: 0, totalReports: 12, activeAlerts: 1, recentAlerts: [{id:'a',title:'Saved advisory',message:'Verified message',priority:'Normal',status:'published'}], evacuationCenters:{ totalOccupied: 2,totalCapacity:10,centers:[{id:'c',name:'Recorded center',occupied:2,capacity:10,status:'Open'}]} } : {}));
 render(<Dashboard />);
 expect(screen.getByText('Saved advisory')).toBeInTheDocument();
 expect(screen.getByText('Recorded center')).toBeInTheDocument();
 expect(screen.getByText('20%')).toBeInTheDocument();
 expect(screen.getByRole('heading',{name:'0'})).toBeInTheDocument();
});

test('map precedes monitoring sections and dashboard buttons preserve routes',()=>{
 useDatabaseResource.mockImplementation(path=>resource(path==='audit-logs'?[]:{}));render(<Dashboard/>);const headings=screen.getAllByRole('heading').map(node=>node.textContent);
 const order=['Flood and Emergency Situation Map','Flood Monitoring','Current Conditions','Emergency Operations'];for(let i=1;i<order.length;i++)expect(headings.indexOf(order[i-1])).toBeLessThan(headings.indexOf(order[i]));
 expect(screen.getByRole('button',{name:'Fit visible locations'})).toBeInTheDocument();
 expect(screen.queryByRole('button',{name:/Open full map/i})).not.toBeInTheDocument();
 expect(screen.queryByRole('button',{name:/View Road Map/i})).not.toBeInTheDocument();
 expect(document.querySelectorAll('.db-section-heading p')).toHaveLength(0);
 expect(screen.getByRole('button',{name:'Refresh dashboard'}).closest('header')).toHaveClass('header');
 expect(screen.getByRole('button',{name:'Refresh dashboard'}).nextElementSibling).toHaveClass('emergency-toggle');
 fireEvent.click(screen.getByRole('button',{name:/Map view/i}));expect(mockNavigate).toHaveBeenLastCalledWith('/Map_Monitoring');
});
test('road unavailable state remains intact after System Monitoring is removed',()=>{
 useDatabaseResource.mockImplementation(()=>resource({}));render(<Dashboard/>);expect(screen.getByText('Road records are unavailable.')).toBeInTheDocument();
});
test('removed cards and their audit request are absent while existing road records remain',()=>{
 const now='2026-11-08T02:00:00Z';useMonitoringResource.mockReturnValue(resource({syncedAt:now,reports:[{id:'road-a',type:'road',status:'Verified',roadStatus:'Not Passable',roadName:'Saved road',updatedAt:now}],roadConditions:[],reportsAuthoritative:true}));useDatabaseResource.mockImplementation(()=>resource({}));useDatabaseResource.mockClear();render(<Dashboard/>);expect(screen.getByText('Saved road')).toBeInTheDocument();expect(screen.queryByText('Flood Report Overview')).not.toBeInTheDocument();expect(screen.queryByText('Recent System Activities')).not.toBeInTheDocument();expect(screen.queryByText('System Monitoring')).not.toBeInTheDocument();expect(useDatabaseResource.mock.calls.some(([path])=>path==='audit-logs')).toBe(false);
});

test('dashboard map count omits zero missing coordinates and keeps a collapsible legend',()=>{
 useDatabaseResource.mockImplementation(()=>resource({}));useMonitoringResource.mockReturnValue(resource({syncedAt:'2026-11-10T00:00:00Z',reportsAuthoritative:true,reports:[{id:'saved',type:'flood',status:'Verified',waterLevel:'Knee deep',latitude:14.8187,longitude:120.9054}],evacuationCenters:[]}));
 const {rerender}=render(<Dashboard/>);expect(screen.getByText('1 Mapped Locations')).toBeInTheDocument();expect(screen.queryByText(/without coordinates/)).not.toBeInTheDocument();expect(screen.getByText('Map legend').closest('details')).toBeInTheDocument();
 useMonitoringResource.mockReturnValue(resource({syncedAt:'2026-11-10T00:00:00Z',reportsAuthoritative:true,reports:[{id:'no-position',type:'flood',status:'Pending'}],evacuationCenters:[]}));rerender(<Dashboard/>);expect(screen.getByText('0 Mapped Locations')).toBeInTheDocument();expect(screen.getByText('1 without coordinates')).toBeInTheDocument();
});

test('Create alert links explicitly to the top of Alerts Management',()=>{
 useDatabaseResource.mockImplementation(()=>resource({}));render(<Dashboard/>);fireEvent.click(screen.getByRole('button',{name:'Create alert',exact:true}));expect(mockNavigate).toHaveBeenCalledWith('/Alerts_Management?create=1');
});
