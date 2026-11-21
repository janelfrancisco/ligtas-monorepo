import {act,renderHook} from '@testing-library/react';
import {apiRequest} from '../api/client';
import {useNotificationInbox} from './useNotificationInbox';
jest.mock('../api/client',()=>({apiRequest:jest.fn()}));
const notice=(id,time,read=false)=>({id,title:id,createdAt:new Date(time*1000).toISOString(),read});
beforeEach(()=>{apiRequest.mockReset();});
test('older notification pages remain accessible across head refreshes and keep the global unread count',async()=>{
 apiRequest.mockResolvedValueOnce({items:[notice('new',30),notice('recent',20)],unreadCount:7,nextCursor:'recent'});
 const {result,unmount}=renderHook(()=>useNotificationInbox());
 try{
  await act(async()=>{await Promise.resolve()});
  expect(apiRequest.mock.calls[0][1].query).toEqual({pageSize:20});
  apiRequest.mockResolvedValueOnce({items:[notice('old',10)],unreadCount:7,nextCursor:'old'});
  await act(async()=>{await result.current.loadMore()});
  expect(apiRequest.mock.calls[1][1].query).toEqual({pageSize:20,cursor:'recent'});
  apiRequest.mockResolvedValueOnce({items:[notice('newest',40),notice('new',30)],unreadCount:8,nextCursor:'new'});
  await act(async()=>{await result.current.refresh()});
  expect(result.current.notifications.map(item=>item.id)).toEqual(['newest','new','recent','old']);
  expect(result.current.unreadCount).toBe(8);
  apiRequest.mockResolvedValueOnce({items:[],unreadCount:8,nextCursor:null});
  await act(async()=>{await result.current.loadMore()});
  expect(apiRequest.mock.calls.at(-1)[1].query.cursor).toBe('old');
  expect(result.current.hasMore).toBe(false);
 }finally{unmount()}
});
test('concurrent refresh events share the active inbox request and failures retain loaded history',async()=>{
 let complete;
 apiRequest.mockImplementationOnce(()=>new Promise(resolve=>{complete=resolve}));
 const {result,unmount}=renderHook(()=>useNotificationInbox());
 try{
  await act(async()=>{await result.current.refresh();window.dispatchEvent(new Event('focus'))});
  expect(apiRequest).toHaveBeenCalledTimes(1);
  await act(async()=>{complete({items:[notice('saved',10)],unreadCount:2,nextCursor:'saved'});await Promise.resolve()});
  apiRequest.mockRejectedValueOnce(new Error('Offline'));
  await act(async()=>{await result.current.loadMore()});
  expect(result.current.notifications[0].id).toBe('saved');expect(result.current.error).toBe('Offline');expect(result.current.unreadCount).toBe(2);
 }finally{unmount()}
});
test('a burst without page overlap resets the continuation so older items are not skipped',async()=>{
 apiRequest.mockResolvedValueOnce({items:[notice('first',20)],unreadCount:1,nextCursor:'first'});
 const {result,unmount}=renderHook(()=>useNotificationInbox());
 try{
  await act(async()=>{await Promise.resolve()});
  apiRequest.mockResolvedValueOnce({items:[notice('old',10)],unreadCount:1,nextCursor:'old'});await act(async()=>{await result.current.loadMore()});
  apiRequest.mockResolvedValueOnce({items:[notice('burst',50)],unreadCount:4,nextCursor:'burst'});await act(async()=>{await result.current.refresh()});
  apiRequest.mockResolvedValueOnce({items:[notice('gap',40),notice('first',20)],unreadCount:4,nextCursor:'first'});await act(async()=>{await result.current.loadMore()});
  expect(apiRequest.mock.calls.at(-1)[1].query.cursor).toBe('burst');
  expect(result.current.notifications.map(item=>item.id)).toEqual(['burst','gap','first','old']);
 }finally{unmount()}
});

test('refresh recovers from a deleted page cursor without discarding saved rows on the failed request',async()=>{
 apiRequest.mockResolvedValueOnce({items:[notice('head',40)],unreadCount:2,nextCursor:'head'});
 const {result,unmount}=renderHook(()=>useNotificationInbox());
 try{
  await act(async()=>{await Promise.resolve()});
  apiRequest.mockResolvedValueOnce({items:[notice('old',20)],unreadCount:2,nextCursor:'deleted'});await act(async()=>{await result.current.loadMore()});
  apiRequest.mockRejectedValueOnce(Object.assign(new Error('Invalid page; refresh'),{status:400}));await act(async()=>{await result.current.loadMore()});
  expect(result.current.notifications.map(item=>item.id)).toEqual(['head','old']);
  apiRequest.mockResolvedValueOnce({items:[notice('head',40)],unreadCount:2,nextCursor:'head'});await act(async()=>{await result.current.refresh()});
  apiRequest.mockResolvedValueOnce({items:[notice('recovered',10)],unreadCount:2,nextCursor:null});await act(async()=>{await result.current.loadMore()});
  expect(apiRequest.mock.calls.at(-1)[1].query.cursor).toBe('head');
  expect(result.current.notifications.some(item=>item.id==='recovered')).toBe(true);
 }finally{unmount()}
});
