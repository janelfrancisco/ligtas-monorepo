import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Notification from './Notification';
import { apiRequest } from '../api/client';
import { alertTargetRecords } from '../data/alertTargets';
import { toggleAlertTarget } from '../Functions/Alerts_Management';
import { isPointInBalagtas } from '../data/balagtasBoundary';
jest.mock('../api/client',()=>({apiRequest:jest.fn()}));
const mockNavigate=jest.fn();
jest.mock('react-router-dom',()=>({useNavigate:()=>mockNavigate}));
beforeEach(()=>{apiRequest.mockReset();mockNavigate.mockReset()});

test('bell replaces the fixed badge with the total inbox count and read actions refresh it',async()=>{
  apiRequest.mockResolvedValue({items:[{id:'n1',title:'Real report',body:'Message',kind:'report',read:false}],unreadCount:12});
  render(<Notification><button><img alt=""/><i>2</i></button></Notification>);
  const bell=await screen.findByRole('button',{name:'12 unread notifications'});
  expect(screen.queryByText('2')).toBeNull();
  fireEvent.click(bell);
  expect(await screen.findByText('Message')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'View all notifications'}));
  await screen.findByRole('dialog',{name:'All notifications'});
  apiRequest.mockImplementation(path=>Promise.resolve(path==='notifications/inbox' ? {items:[],unreadCount:0} : {updated:12}));
  fireEvent.click(screen.getByRole('button',{name:/Mark all read/}));
  await screen.findByRole('button',{name:'0 unread notifications'});
  expect(apiRequest).toHaveBeenCalledWith('notifications/read-all',{method:'PATCH'});
  expect(screen.queryByText('12')).toBeNull();
});
test('a failed inbox read is unavailable rather than a false zero or sample notification',async()=>{
  apiRequest.mockRejectedValue(new Error('Offline'));
  render(<Notification><button><i>2</i></button></Notification>);
  const bell=await screen.findByRole('button',{name:'Notifications unavailable'});
  fireEvent.click(bell);
  await waitFor(()=>expect(screen.getByRole('alert').textContent).toContain('Could not load'));
  expect(screen.queryByText('No notifications for your account.')).toBeNull();
});

test('the history window exposes older pages without changing the total unread badge',async()=>{
 apiRequest.mockResolvedValueOnce({items:[{id:'recent',title:'Recent notice',read:false}],unreadCount:5,nextCursor:'recent'});
 render(<Notification><button>Bell</button></Notification>);
 apiRequest.mockResolvedValue({items:[{id:'recent',title:'Recent notice',read:false}],unreadCount:5,nextCursor:'recent'});
 fireEvent.click(await screen.findByRole('button',{name:'5 unread notifications'}));
 fireEvent.click(await screen.findByRole('button',{name:'View all notifications'}));
 const older=await screen.findByRole('button',{name:'Load older notifications'});
 await waitFor(()=>expect(older).not.toBeDisabled());
 apiRequest.mockResolvedValueOnce({items:[{id:'older',title:'Older notice',read:false}],unreadCount:5,nextCursor:null});
 fireEvent.click(older);
 expect(await screen.findByText('Older notice')).toBeTruthy();
 expect(screen.getByRole('button',{name:'5 unread notifications'})).toBeTruthy();
});
test('opening an admin notification marks it read and routes to its matching record search',async()=>{
  const notice={id:'notice-1',title:'New report submitted',body:'Longos',kind:'report',targetId:'report-doc',displayId:'RPT0007',targetPath:'/Reports_Management',read:false};
  apiRequest.mockImplementation(path=>Promise.resolve(path==='notifications/inbox' ? {items:[notice],unreadCount:1} : {data:{...notice,read:true}}));
  render(<Notification><button>Bell</button></Notification>);
  fireEvent.click(await screen.findByRole('button',{name:'1 unread notifications'}));
  fireEvent.click(await screen.findByRole('button',{name:'View all notifications'}));
  fireEvent.click(await screen.findByRole('button',{name:/New report submitted/}));
  await waitFor(()=>expect(mockNavigate).toHaveBeenCalledWith('/Reports_Management?search=RP-00007'));
  expect(apiRequest).toHaveBeenCalledWith('notifications/notice-1',{method:'PATCH'});
});
test('map target points and checkboxes share the same selected names, including select all and clear',()=>{
  const names=alertTargetRecords([]).map(item=>item.id);
  const selected=toggleAlertTarget([],names[0],names);
  expect(alertTargetRecords(selected).filter(item=>item.selected)).toHaveLength(1);
  expect(alertTargetRecords(toggleAlertTarget(selected,'all',names)).every(item=>item.selected)).toBe(true);
  expect(alertTargetRecords([]).some(item=>item.selected)).toBe(false);
});

test('San Juan uses its northeastern locality point and keeps the same alert target when selected',()=>{
  const records=alertTargetRecords([]);
  const point=records.find(item=>item.markerLabel==='SJ');
  expect(point.position).toEqual([14.8139,120.9135]);
  expect(isPointInBalagtas({latitude:point.position[0],longitude:point.position[1]})).toBe(true);
  const selected=toggleAlertTarget([],point.id,records.map(item=>item.id));
  expect(alertTargetRecords(selected).find(item=>item.id===point.id)).toEqual({...point,selected:true,status:'Selected target area'});
  expect(point.id).toBe('Barangay San Juan');
  expect(toggleAlertTarget(selected,point.id,records.map(item=>item.id))).toEqual([]);
});
