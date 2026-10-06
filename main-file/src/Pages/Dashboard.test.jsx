import React from 'react';
import { render, screen } from '@testing-library/react';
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
 expect(screen.getByText('Sample chart')).toBeInTheDocument();
 expect(screen.getByText(/Sample distribution/)).toBeInTheDocument();
 expect(screen.getByText(/Illustrative weather display only/)).toBeInTheDocument();
 expect(screen.queryByText(/811|Flood Alert Level: WARNING|July 1, 2026/)).not.toBeInTheDocument();
});
test('saved alerts and center records replace sample panels and zero counts remain valid', () => {
 useDatabaseResource.mockImplementation(path => resource(path === 'dashboard' ? { updatedAt: '2026-10-05T04:00:00Z', pendingReports: 0, totalReports: 12, activeAlerts: 1, recentAlerts: [{id:'a',title:'Saved advisory',message:'Verified message',priority:'Normal'}], evacuationCenters:{ totalOccupied: 2,totalCapacity:10,centers:[{id:'c',name:'Recorded center',occupied:2,capacity:10,status:'Open'}]} } : {}));
 render(<Dashboard />);
 expect(screen.getByText('Saved advisory')).toBeInTheDocument();
 expect(screen.getByText('Recorded center')).toBeInTheDocument();
 expect(screen.getByText('20%')).toBeInTheDocument();
 expect(screen.getByRole('heading',{name:'0'})).toBeInTheDocument();
});
