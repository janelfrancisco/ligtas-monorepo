import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { BALAGTAS_BOUNDARY, isPointInBalagtas } from '../data/balagtasBoundary';
export default function CenterLocationPicker({ latitude, longitude, onChange }) {
 const container=useRef(null),mapRef=useRef(null),markerRef=useRef(null),latest=useRef(onChange),lastPosition=useRef(null);
 const [error,setError]=useState('');
 useEffect(()=>{latest.current=onChange;},[onChange]);
 useEffect(()=>{
  let disposed=false;
  const map=L.map(container.current,{zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false,scrollWheelZoom:true,maxZoom:19,maxBoundsViscosity:1});mapRef.current=map;
  const tiles=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap contributors',maxZoom:19}).addTo(map);
  const tileError=()=>{if(!disposed)setError('Map tiles could not load. You can still enter coordinates below.');};tiles.on('tileerror',tileError);
  const boundary=BALAGTAS_BOUNDARY.map(p=>[p.latitude,p.longitude]);
  const bounds=L.latLngBounds(boundary);
  map.fitBounds(bounds,{padding:[14,14],animate:false});
  map.setMinZoom(map.getZoom());map.setMaxBounds(bounds.pad(0.15));
  // The municipal ring is a transparent hole. Only the surrounding area is blank.
  const maskPane=map.createPane('centerOutside');maskPane.style.zIndex='450';maskPane.style.pointerEvents='none';
  L.polygon([[[-85,-180],[-85,180],[85,180],[85,-180]],boundary],{pane:'centerOutside',stroke:false,fillColor:'#f1f5f9',fillOpacity:1,fillRule:'evenodd',interactive:false}).addTo(map);
  L.polygon(boundary,{color:'#2563eb',weight:2,fill:false,interactive:false}).addTo(map);
  map.on('click',event=>{
   const point={latitude:event.latlng.lat,longitude:event.latlng.lng};
   if(!isPointInBalagtas(point)){setError('Place the center inside Balagtas, Bulacan.');return;}
   setError('');latest.current(point);
  });
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(()=>{if(!disposed)map.invalidateSize({animate:false});});observer?.observe(container.current);
  return()=>{disposed=true;observer?.disconnect();tiles.off('tileerror',tileError);map.stop();map.remove();mapRef.current=null;markerRef.current=null;};
 },[]);
 useEffect(()=>{
  const map=mapRef.current;if(!map)return;
  const point={latitude:Number(latitude),longitude:Number(longitude)};
  if(latitude===''||longitude===''||!Number.isFinite(point.latitude)||!Number.isFinite(point.longitude)||!isPointInBalagtas(point)){if(markerRef.current){map.removeLayer(markerRef.current);markerRef.current=null;}return;}
  const position=[point.latitude,point.longitude];lastPosition.current=position;
  if(markerRef.current)markerRef.current.setLatLng(position);
  else{
   const marker=L.marker(position,{draggable:true,title:'Evacuation center location',icon:L.divIcon({className:'center-location-pin',html:'<span aria-hidden="true">⌂</span>',iconSize:[32,38],iconAnchor:[16,38]})}).addTo(map);markerRef.current=marker;
   marker.on('dragend',()=>{const next=marker.getLatLng();const p={latitude:next.lat,longitude:next.lng};if(!isPointInBalagtas(p)){marker.setLatLng(lastPosition.current);setError('Keep the center inside Balagtas.');return;}setError('');latest.current(p);});
  }
  if(!map.getBounds().contains(position))map.setView(position,16);
 },[latitude,longitude]);
 return <div className="center-location-picker"><div ref={container} className="center-location-map" aria-label="Choose evacuation center location on map"/>{error&&<p role="status">{error}</p>}</div>;
}
