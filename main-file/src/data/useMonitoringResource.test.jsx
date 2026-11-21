import { act, renderHook } from '@testing-library/react';
import { apiRequest } from '../api/client';
import { useMonitoringResource } from './useMonitoringResource';
import { monitoringRecords } from './monitoring';
jest.mock('../api/client', () => ({ isDatabaseConfigured: true, apiRequest: jest.fn() }));

test('BO approval and withdrawal refresh both web maps through the existing APIs', async () => {
  jest.useFakeTimers();
  let status = 'Pending';
  apiRequest.mockImplementation(async path => path === 'reports'
    ? [{ id: 'r', type: 'flood', status, verification: status, waterLevel: 'Ankle Deep', latitude: 14.8181, longitude: 120.9047 }]
    : path === 'evacuation-centers' ? [] : { floodReports: [{ id: 'r', status: 'Pending' }], evacuationCenters: [] });
  const { result, unmount } = renderHook(() => useMonitoringResource());
  try {
    await act(async () => { await Promise.resolve(); });
    expect(monitoringRecords(result.current.data)[0].activeIssue).toBe(false);
    status = 'Verified';
    await act(async () => { jest.advanceTimersByTime(15000); });
    expect(monitoringRecords(result.current.data)[0].status).toBe('FLOODED');
    status = 'Rejected';
    await act(async () => { window.dispatchEvent(new Event('ligtas:resource-changed')); });
    expect(monitoringRecords(result.current.data)[0].activeIssue).toBe(false);
  } finally {
    unmount();
    jest.useRealTimers();
  }
});

test('refreshes publish a complete set, retain it on failure, and remove deleted canonical reports', async () => {
  let reports = [{ id: 'r', roadConditionId: 'mirror', type: 'road', status: 'Verified', verification: 'Verified' }];
  let centers = [{ id: 'c', name: 'Shelter', occupied: 2, capacity: 10 }];
  let releaseCenters;
  let fail = false;
  apiRequest.mockImplementation(async path => {
    if (path === 'reports') return reports;
    if (path.startsWith('map/monitoring')) {
      if (fail) throw new Error('Centers offline');
      if (releaseCenters === null) return new Promise(resolve => { releaseCenters = value => resolve({ evacuationCenters: value }); });
      return { evacuationCenters: centers, floodReports: [{ id: 'deleted-flood' }], roadConditions: [{ id: 'mirror', verification: 'Verified' }] };
    }
    return { floodReports: [{ id: 'deleted-flood' }], roadConditions: [{ id: 'mirror', verification: 'Verified' }] };
  });
  const { result, unmount } = renderHook(() => useMonitoringResource());
  try {
    await act(async () => { await Promise.resolve(); });
    const initial = result.current.data;
    expect(initial.evacuationCenters[0].occupied).toBe(2);
    expect(monitoringRecords(initial).map(row => row.id)).toEqual(['road:r', 'center:c']);
    reports = [];
    centers = [{ ...centers[0], occupied: 10 }];
    releaseCenters = null;
    let pending;
    act(() => { pending = result.current.refresh(); });
    await act(async () => { await Promise.resolve(); });
    expect(result.current.data).toBe(initial);
    await act(async () => { releaseCenters(centers); await pending; });
    expect(monitoringRecords(result.current.data).map(row => row.id)).toEqual(['center:c']);
    expect(monitoringRecords(result.current.data)[0].status).toBe('FULL');
    const complete = result.current.data;
    fail = true;
    await act(async () => { await result.current.refresh(); });
    expect(result.current.error.message).toBe('Centers offline');
    expect(result.current.data).toBe(complete);
  } finally { unmount(); }
});

test('resolution events and automatic polling refresh visibility without changing pin verification',async()=>{
 jest.useFakeTimers();
 let status='Verified';
 apiRequest.mockImplementation(async path=>path==='reports'
  ?[{id:'r',type:'flood',status,verification:'Verified',waterLevel:'Ankle Deep',latitude:14.8181,longitude:120.9047}]
  :path==='evacuation-centers'?[]:{evacuationCenters:[],floodReports:[{id:'r',status:'Verified',verification:'Verified'}]});
 const {result,unmount}=renderHook(()=>useMonitoringResource());
 const visible=()=>monitoringRecords(result.current.data,{hideResolved:true});
 try {
  await act(async()=>{await Promise.resolve()});expect(visible()).toHaveLength(1);
  status='Resolved';await act(async()=>{window.dispatchEvent(new Event('ligtas:resource-changed'))});
  expect(visible()).toEqual([]);expect(result.current.data.reports[0].verification).toBe('Verified');
  expect(monitoringRecords(result.current.data)).toHaveLength(1);
  status='Verified';await act(async()=>{jest.advanceTimersByTime(15000)});
  expect(visible()).toHaveLength(1);expect(visible()[0].activeIssue).toBe(true);
 }finally{unmount();jest.useRealTimers()}
});

test('bundled monitoring performs one request and preserves current canonical reports and occupancy',async()=>{
 apiRequest.mockClear();
 const snapshot={reports:[{id:'current',type:'flood',status:'Pending'}],evacuationCenters:[{id:'center',occupied:7,capacity:10}],roadConditions:[]};
 apiRequest.mockResolvedValue(snapshot);
 const {result,unmount}=renderHook(()=>useMonitoringResource());
 try {
  await act(async()=>{await Promise.resolve()});
  expect(apiRequest).toHaveBeenCalledTimes(1);
  expect(apiRequest.mock.calls[0][0]).toBe('map/monitoring?includeReports=1');
  expect(result.current.data.reports).toEqual(snapshot.reports);
  expect(result.current.data.evacuationCenters[0].occupied).toBe(7);
  apiRequest.mockResolvedValue({...snapshot,evacuationCenters:[{id:'center',occupied:8,capacity:10}]});
  await act(async()=>{window.dispatchEvent(new Event('ligtas:resource-changed'))});
  expect(apiRequest).toHaveBeenCalledTimes(2);
  expect(result.current.data.evacuationCenters[0].occupied).toBe(8);
 }finally{unmount()}
});
