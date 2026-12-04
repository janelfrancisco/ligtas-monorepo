import React from 'react';
import { render, act, fireEvent, screen, within } from '@testing-library/react';
import L from 'leaflet';
import LiveMap from './LiveMap';
import { monitoringRecords } from '../data/monitoring';

test('zooming and navigating away leaves no delayed Leaflet callbacks using removed panes',()=>{
  jest.useFakeTimers();
  const callbacks=[];
  const originalObserver=global.ResizeObserver;
  global.ResizeObserver=class { constructor(callback){callbacks.push(callback);} observe(){} disconnect(){} };
  const original3d=L.Browser.any3d;
  L.Browser.any3d=true;
  const create=jest.spyOn(L,'map');
  try {
    for(let i=0;i<2;i++) {
      const {unmount}=render(<React.StrictMode><LiveMap records={[{id:'c',kind:'center',title:'Center',status:'AVAILABLE',description:'Saved center',position:[14.8187,120.9054]}]}/></React.StrictMode>);
      const map=create.mock.results.at(-1).value;
      act(()=>{map.setView([14.82,120.91],17,{animate:true});jest.advanceTimersByTime(40);});
      unmount();
      expect(()=>act(()=>{callbacks.forEach(callback=>callback());jest.runOnlyPendingTimers();})).not.toThrow();
    }
  } finally {
    create.mockRestore();L.Browser.any3d=original3d;global.ResizeObserver=originalObserver;jest.useRealTimers();
  }
});

test('opt-in center fitting frames the markers and does not refit unchanged polling records',()=>{
 const observer=global.ResizeObserver;global.ResizeObserver=class{observe(){}disconnect(){}};
 const svg=L.Browser.svg;L.Browser.svg=true;
 const fit=jest.spyOn(L.Map.prototype,'fitBounds');
 const records=[{id:'center:a',kind:'center',title:'Center A',status:'AVAILABLE',description:'Saved center',position:[14.8187,120.9054]},{id:'center:b',kind:'center',title:'Center B',status:'FULL',description:'Saved center',position:[14.815,120.91]}];
 try {const{rerender,unmount}=render(<LiveMap records={records} municipalityOnly fitRecords/>);expect(fit).toHaveBeenLastCalledWith(records.map(record=>record.position),expect.objectContaining({maxZoom:16,animate:false}));const before=fit.mock.calls.length;rerender(<LiveMap records={records.map(record=>({...record}))} municipalityOnly fitRecords/>);expect(fit).toHaveBeenCalledTimes(before);fireEvent.click(screen.getByRole('button',{name:'Fit visible locations'}));expect(fit).toHaveBeenLastCalledWith(records.map(record=>record.position),expect.objectContaining({maxZoom:16,animate:false}));unmount();}finally{fit.mockRestore();global.ResizeObserver=observer;L.Browser.svg=svg;}
});

test('resolving and reopening reports removes and restores their cluster membership',()=>{
 const observer=global.ResizeObserver;global.ResizeObserver=class{observe(){}disconnect(){}};
 const svg=L.Browser.svg;L.Browser.svg=true;
 const reports=[{id:'one',type:'flood',location:'Tennessee Street',latitude:14.8187,longitude:120.9054,status:'Verified',verification:'Verified'},
  {id:'two',type:'flood',location:'Tennessee Street',latitude:14.81871,longitude:120.90541,status:'Verified',verification:'Verified'}];
 const records=items=>monitoringRecords({reports:items},{hideResolved:true});
 try {
  const{rerender,unmount}=render(<LiveMap records={records(reports)} municipalityOnly/>);
  expect(screen.getByTitle('2 overlapping flood reports')).toBeInTheDocument();
  const resolved=[{...reports[0],status:'Resolved'},reports[1]];
  rerender(<LiveMap records={records(resolved)} municipalityOnly/>);
  expect(screen.queryByTitle('2 overlapping flood reports')).not.toBeInTheDocument();
  expect(screen.getByLabelText('Tennessee Street')).toBeInTheDocument();
  rerender(<LiveMap records={records(reports)} municipalityOnly/>);
  expect(screen.getByTitle('2 overlapping flood reports')).toBeInTheDocument();
  unmount();
 }finally{global.ResizeObserver=observer;L.Browser.svg=svg;}
});

test('one overlapping marker opens a compact newest-first list of original reports',()=>{
 const observer=global.ResizeObserver;global.ResizeObserver=class{observe(){}disconnect(){}};
 const svg=L.Browser.svg;L.Browser.svg=true;
 const createMap=jest.spyOn(L,'map');
 const base={kind:'flood',title:'Tennessee Street (14.8187, 120.9054)',position:[14.8187,120.9054],status:'FLOODED',review:'Verified',activeIssue:true};
 const reports=[{...base,id:'flood:one',reportId:'RP-00001',location:base.title,waterLevel:'Knee Deep',createdAt:'2026-12-01T01:00:00Z',photos:['https://example.com/evidence.jpg']},
  {...base,id:'flood:two',reportId:'RP-00002',location:base.title,waterLevel:'Waist Deep',createdAt:'2026-12-01T02:00:00Z'}];
 try {
  const {rerender,unmount}=render(<LiveMap records={reports} municipalityOnly/>);
  fireEvent.click(screen.getByTitle('2 overlapping flood reports'));
  const list=within(screen.getByRole('list',{name:'Active reports'}));
  expect(list.getAllByRole('link').map(link=>link.textContent)).toEqual(['RP-00002','RP-00001']);
  expect(screen.getByRole('link',{name:'Open report RP-00001'})).toHaveAttribute('href','/Reports_Management?search=RP-00001');
  expect(screen.getByRole('link',{name:'Open report RP-00002'})).toBeInTheDocument();
  expect(screen.getAllByText('Tennessee Street')).toHaveLength(1);
  expect(screen.getByText('Highest reported water level: Waist Deep')).toBeInTheDocument();
  expect(list.getByText('Knee Deep')).toBeInTheDocument();
  rerender(<LiveMap records={reports.map(record=>({...record}))} selectedId="flood:two" municipalityOnly/>);
  act(()=>createMap.mock.results[0].value.fire('zoomend'));
  expect(screen.getAllByTitle('2 overlapping flood reports')).toHaveLength(1);
  expect(screen.getByRole('list',{name:'Active reports'})).toBeInTheDocument();
  unmount();
 } finally {createMap.mockRestore();global.ResizeObserver=observer;L.Browser.svg=svg;}
});

test('overlapping saved coverage is rendered once and clicking the line opens the group popup', () => {
 const observer=global.ResizeObserver;global.ResizeObserver=class{observe(){}disconnect(){}};
 const svg=L.Browser.svg;L.Browser.svg=true;
 const polyline=jest.spyOn(L,'polyline');
 const base={type:'flood',status:'Verified',verification:'Verified',location:'Tennessee Street',longitude:120.9054};
 const reports=[{...base,id:'a',displayId:'RP-00001',latitude:14.8187,path:[[14.8187,120.9054],[14.8189,120.9054]]},
  {...base,id:'b',displayId:'RP-00002',latitude:14.8188,waterLevel:'Chest Deep',path:[[14.819,120.9054],[14.8188,120.9054]]}];
 const select=jest.fn();
 try {
  const {unmount}=render(<LiveMap records={monitoringRecords({reports})} onSelect={select} municipalityOnly/>);
  expect(polyline).toHaveBeenCalledTimes(1);
  const [path,options]=polyline.mock.calls[0];
  expect(options.color).toBe('#0284c7');
  expect(path.map(vertex=>vertex[0]).sort((a,b)=>a-b).at(-1)).toBe(14.819);
  const line=polyline.mock.results[0].value;
  act(()=>line.fire('click',{latlng:L.latLng(14.8188,120.9054)}));
  expect(select).toHaveBeenCalledWith('flood:a');
  expect(screen.getByText(/Highest reported water level: Chest Deep/)).toBeInTheDocument();
  const linkedReports=()=>within(screen.getByRole('list',{name:'Active reports'})).getAllByRole('link').map(link=>link.getAttribute('href'));
  expect(linkedReports()).toEqual(['/Reports_Management?search=RP-00001','/Reports_Management?search=RP-00002']);
  fireEvent.click(screen.getByTitle('2 overlapping flood reports'));
  expect(select).toHaveBeenLastCalledWith('flood:a');
  expect(linkedReports()).toEqual(['/Reports_Management?search=RP-00001','/Reports_Management?search=RP-00002']);
  unmount();
 } finally {polyline.mockRestore();global.ResizeObserver=observer;L.Browser.svg=svg;}
});
