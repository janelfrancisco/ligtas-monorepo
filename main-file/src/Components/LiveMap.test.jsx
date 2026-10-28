import React from 'react';
import { render, act } from '@testing-library/react';
import L from 'leaflet';
import LiveMap from './LiveMap';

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
