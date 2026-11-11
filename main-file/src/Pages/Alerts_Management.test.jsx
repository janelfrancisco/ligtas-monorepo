import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import AlertsManagement from './Alerts_Management';
import { useDatabaseResource } from '../data/useDatabaseResource';
jest.mock('react-router-dom', () => ({ useNavigate: () => jest.fn(), useSearchParams: () => [new URLSearchParams()], NavLink: ({ children }) => <span>{children}</span> }));
jest.mock('../Components/LiveMap', () => () => null);
jest.mock('./Profile_Overlay', () => () => null);
jest.mock('./Notification', () => ({ children }) => children);
jest.mock('../api/useEmergencyMode', () => ({ useEmergencyMode: () => ({ isEmergencyActive: false, toggleEmergency: jest.fn() }) }));
jest.mock('../data/useDatabaseResource', () => ({ useDatabaseResource: jest.fn() }));
const save = jest.fn();
const resource = data => ({ data, loading: false, error: null, request: save, refresh: jest.fn() });
beforeEach(() => { save.mockReset(); useDatabaseResource.mockClear(); });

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
