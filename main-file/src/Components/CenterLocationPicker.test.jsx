import React from 'react';
import { act, render } from '@testing-library/react';
import L from 'leaflet';
import CenterLocationPicker from './CenterLocationPicker';
const originalSvg=L.Browser.svg;
beforeEach(()=>{L.Browser.svg=true;});
afterEach(()=>{L.Browser.svg=originalSvg;jest.restoreAllMocks();});
test('map clicks and marker drags update the exact center point and reject outside locations',()=>{
 const maps=jest.spyOn(L,'map'),markers=jest.spyOn(L,'marker');const change=jest.fn();
 const {rerender,unmount}=render(<CenterLocationPicker latitude="" longitude="" onChange={change}/>);
 const map=maps.mock.results[0].value;
 act(()=>map.fire('click',{latlng:L.latLng(14.8187,120.9054)}));expect(change).toHaveBeenLastCalledWith({latitude:14.8187,longitude:120.9054});
 rerender(<CenterLocationPicker latitude="14.8187" longitude="120.9054" onChange={change}/>);
 const marker=markers.mock.results[0].value;
 act(()=>{marker.setLatLng([14.8188,120.9054]);marker.fire('dragend');});expect(change).toHaveBeenLastCalledWith({latitude:14.8188,longitude:120.9054});
 rerender(<CenterLocationPicker latitude="14.8188" longitude="120.9054" onChange={change}/>);
 change.mockClear();act(()=>{marker.setLatLng([14.6,120.98]);marker.fire('dragend');});expect(change).not.toHaveBeenCalled();expect(marker.getLatLng().lat).toBe(14.8188);
 act(()=>map.fire('click',{latlng:L.latLng(14.6,120.98)}));expect(change).not.toHaveBeenCalled();
 unmount();maps.mockRestore();markers.mockRestore();
});

test('outside Balagtas is opaque while the municipal interior stays unfilled',()=>{
 const polygons=jest.spyOn(L,'polygon'),maps=jest.spyOn(L,'map');
 const {unmount}=render(<CenterLocationPicker latitude="" longitude="" onChange={()=>{}}/>);
 const mask=polygons.mock.calls.find(([,options])=>options.pane==='centerOutside');
 expect(mask[0]).toHaveLength(2);expect(mask[0][1].length).toBeGreaterThan(800);
 expect(mask[1]).toMatchObject({fillOpacity:1,fillRule:'evenodd',interactive:false,stroke:false});
 expect(polygons.mock.calls.find(([,options])=>options.color==='#2563eb')[1].fill).toBe(false);
 expect(maps.mock.calls[0][1].scrollWheelZoom).toBe(false);
 unmount();
});
