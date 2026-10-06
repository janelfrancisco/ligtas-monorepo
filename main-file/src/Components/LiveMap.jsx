import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './FunctionalData.css';

export default function LiveMap({ records, selectedId, onSelect }) {
  const container = useRef(null);
  const instance = useRef(null);
  const tileLayer = useRef(null);
  const framed = useRef(false);
  const previousSelection = useRef(null);
  const markers = useRef(new Map());
  const onSelectRef = useRef(onSelect);
  const [tileError, setTileError] = useState(false);
  useEffect(() => { onSelectRef.current = onSelect; }, [onSelect]);
  useEffect(() => {
    const map = L.map(container.current).setView([14.8167, 120.9083], 13);
    instance.current = map;
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    tileLayer.current = tiles;
    tiles.on('tileerror', () => setTileError(true));
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(container.current);
    return () => { observer.disconnect(); map.remove(); instance.current = null; tileLayer.current = null; framed.current = false; };
  }, []);
  useEffect(() => {
    const map = instance.current;
    const layer = L.layerGroup().addTo(map);
    const activeMarkers = markers.current;
    activeMarkers.clear();
    records.filter(record => record.position).forEach(record => {
      const color = record.kind === 'area' ? (record.selected ? '#1d4ed8' : '#64748b') : record.kind === 'center' ? '#147d58' : record.kind === 'road' ? '#a85509' : '#1d4ed8';
      const icon = L.divIcon({ className: 'live-marker', html: `<span style="background:${color}">${record.kind === 'area' ? (record.selected ? '✓' : 'A') : record.kind === 'center' ? 'C' : record.kind === 'road' ? 'R' : 'F'}</span>`, iconSize: [30, 30], iconAnchor: [15, 15] });
      const popup = document.createElement('div');
      const heading = document.createElement('strong');
      heading.textContent = record.title;
      const detail = document.createElement('p');
      detail.textContent = `${record.status}${record.review ? ' · ' + record.review : ''}. ${record.description}`;
      popup.append(heading, detail);
      if (record.path?.length > 1) {
        const label = document.createElement('span'); label.textContent = record.title;
        L.polyline(record.path, { color, weight: 5 }).bindTooltip(label).bindPopup(popup.cloneNode(true)).on('click', () => onSelectRef.current?.(record.id)).addTo(layer);
      }
      const marker = L.marker(record.position, { icon, title: record.title, alt: record.title }).bindPopup(popup).addTo(layer);
      marker.getElement()?.setAttribute('aria-label', record.title + (record.kind === 'area' ? (record.selected ? ', selected' : ', not selected') : ''));
      marker.on('click', () => onSelectRef.current?.(record.id));
      activeMarkers.set(record.id, marker);
    });
    if (!framed.current) {
      const points = records.flatMap(record => record.path?.length > 1 ? record.path : record.position ? [record.position] : []);
      if (points.length) { map.fitBounds(points, { padding: [40, 40], maxZoom: 15 }); framed.current = true; }
    }
    return () => { layer.remove(); activeMarkers.clear(); };
  }, [records]);
  useEffect(() => {
    const marker = markers.current.get(selectedId);
    if (marker) { if (previousSelection.current !== selectedId) instance.current.setView(marker.getLatLng(), 16); marker.openPopup(); }
    previousSelection.current = selectedId;
  }, [selectedId, records]);
  const fit = () => {
    const points = records.flatMap(record => record.path?.length > 1 ? record.path : record.position ? [record.position] : []);
    instance.current.invalidateSize();
    if (points.length) instance.current.fitBounds(points, { padding: [35, 35], maxZoom: 16 });
    else instance.current.setView([14.8167, 120.9083], 13);
  };
  return <div className="live-map-wrap">
    <button type="button" className="map-fit" onClick={fit}>Fit visible locations</button>
    <div className="live-map" ref={container} aria-label="Interactive location map" />
    {tileError && <p className="map-message" role="status">Map tiles could not load. Check your internet connection. <button type="button" onClick={() => { setTileError(false); tileLayer.current?.redraw(); }}>Retry map tiles</button></p>}
  </div>;
}
