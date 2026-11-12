import React from 'react';
import { render, act, fireEvent, screen } from '@testing-library/react';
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
 const reports=[{id:'one',type:'flood',location:'First incident',latitude:14.8187,longitude:120.9054,status:'Verified',verification:'Verified'},
  {id:'two',type:'flood',location:'Pending incident',latitude:14.81871,longitude:120.90541,status:'Pending',verification:'Pending'}];
 const records=items=>monitoringRecords({reports:items},{hideResolved:true});
 try {
  const{rerender,unmount}=render(<LiveMap records={records(reports)} municipalityOnly/>);
  expect(screen.getByTitle('2 nearby locations')).toBeInTheDocument();
  const resolved=[{...reports[0],status:'Resolved'},reports[1]];
  rerender(<LiveMap records={records(resolved)} municipalityOnly/>);
  expect(screen.queryByTitle('2 nearby locations')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('First incident')).not.toBeInTheDocument();
  expect(screen.getByLabelText('Pending incident')).toBeInTheDocument();
  rerender(<LiveMap records={records(reports)} municipalityOnly/>);
  expect(screen.getByTitle('2 nearby locations')).toBeInTheDocument();
  unmount();
 }finally{global.ResizeObserver=observer;L.Browser.svg=svg;}
});
