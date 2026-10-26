import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import Dashboard from './Dashboard';
import { useDatabaseResource } from '../data/useDatabaseResource';
jest.mock('react-router-dom', () => ({ useNavigate: () => jest.fn(), NavLink: ({ children }) => <span>{children}</span> }));
jest.mock('./Profile_Overlay', () => () => null);
jest.mock('./Notification', () => () => null);
jest.mock('../Components/LiveMap', () => () => null);
jest.mock('../api/useEmergencyMode', () => ({ useEmergencyMode: () => ({ isEmergencyActive: false, toggleEmergency: jest.fn() }) }));
jest.mock('../data/useDatabaseResource', () => ({ useDatabaseResource: jest.fn() }));
const resource = data => ({ data, loading: false, error: null, refresh: jest.fn() });
test('preview panels are explicitly labeled and missing records never invent occupancy', () => {
 useDatabaseResource.mockImplementation(() => ({ ...resource({}), error: new Error('Offline') }));
 render(<Dashboard />);
 expect(screen.queryByText('Sample chart')).not.toBeInTheDocument();
 expect(screen.getByText(/Sample distribution/)).toBeInTheDocument();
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
test('the existing refresh button refreshes reports and weather together',()=>{
 const dashboardRefresh=jest.fn(),weatherRefresh=jest.fn();
 useDatabaseResource.mockImplementation(path=>({...resource({}),refresh:path==='dashboard/weather'?weatherRefresh:dashboardRefresh}));
 render(<Dashboard/>);fireEvent.click(screen.getByRole('button',{name:'Refresh dashboard'}));
 expect(dashboardRefresh).toHaveBeenCalledTimes(1);expect(weatherRefresh).toHaveBeenCalledTimes(1);
});
test('saved alerts and center records replace sample panels and zero counts remain valid', () => {
 useDatabaseResource.mockImplementation(path => resource(path === 'dashboard' ? { updatedAt: '2026-10-05T04:00:00Z', pendingReports: 0, totalReports: 12, activeAlerts: 1, recentAlerts: [{id:'a',title:'Saved advisory',message:'Verified message',priority:'Normal'}], evacuationCenters:{ totalOccupied: 2,totalCapacity:10,centers:[{id:'c',name:'Recorded center',occupied:2,capacity:10,status:'Open'}]} } : {}));
 render(<Dashboard />);
 expect(screen.getByText('Saved advisory')).toBeInTheDocument();
 expect(screen.getByText('Recorded center')).toBeInTheDocument();
 expect(screen.getByText('20%')).toBeInTheDocument();
 expect(screen.getByRole('heading',{name:'0'})).toBeInTheDocument();
});
