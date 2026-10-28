import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './FunctionalData.css';
import { mapIssueColor } from '../data/mapIssueColor';
import { timestamp } from '../data/monitoring';

export default function LiveMap({ records, selectedId, onSelect }) {
  const container = useRef(null);
  const instance = useRef(null);
  const tileLayer = useRef(null);
  const framed = useRef(false);
  const previousSelection = useRef(null);
  const markers = useRef(new Map());
  const roadLayers = useRef(new Map());
  const onSelectRef = useRef(onSelect);
  const [tileError, setTileError] = useState(false);
  useEffect(() => { onSelectRef.current = onSelect; }, [onSelect]);
  useEffect(() => {
    // Leaflet's CSS zoom completion timeout can outlive route unmounts.
    // Keep zoom controls, but use synchronous camera moves in routed maps.
    const map = L.map(container.current, { zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false }).setView([14.8167, 120.9083], 13);
    let disposed = false;
    instance.current = map;
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    tileLayer.current = tiles;
    const tileFailed = () => { if (!disposed) setTileError(true); };
    tiles.on('tileerror', tileFailed);
    const observer = new ResizeObserver(() => { if (!disposed) map.invalidateSize({ animate: false }); });
    observer.observe(container.current);
    return () => { disposed = true; observer.disconnect(); tiles.off('tileerror', tileFailed); map.stop(); map.remove(); instance.current = null; tileLayer.current = null; framed.current = false; previousSelection.current = null; };
  }, []);
  useEffect(() => {
    const map = instance.current;
    const layer = L.layerGroup().addTo(map);
    const activeMarkers = markers.current;
    const activeRoads = roadLayers.current;
    activeMarkers.clear();
    activeRoads.clear();
    records.filter(record => record.position).forEach(record => {
      const color = mapIssueColor(record);
      const icon = L.divIcon({ className: record.kind === 'road' || record.kind === 'area' ? 'live-marker' : 'live-marker live-marker-pin', html: `<span style="background:${color}">${record.kind === 'area' ? (record.selected ? '✓' : 'A') : record.kind === 'center' ? 'C' : record.kind === 'road' ? 'R' : 'F'}</span>`, iconSize: [30, record.kind === 'road' || record.kind === 'area' ? 30 : 40], iconAnchor: [15, record.kind === 'road' || record.kind === 'area' ? 15 : 40], popupAnchor: [0, -20] });
      const popup = document.createElement('div');
      const heading = document.createElement('strong');
      heading.textContent = record.title;
      const detail = document.createElement('p');
      detail.textContent = `${record.status}${record.review ? ' · ' + record.review : ''}. ${record.description}`;
      popup.append(heading, detail);
      if (record.updatedAt) { const updated = document.createElement('p'); updated.textContent = 'Updated: ' + timestamp(record.updatedAt); popup.append(updated); }
      if (record.locationSource) { const source = document.createElement('small'); source.textContent = record.locationSource; popup.append(source); }
      if (record.path?.length > 1) {
        const label = document.createElement('span'); label.textContent = `${record.title} · ${record.status}`;
        const road = L.polyline(record.path, { color, weight: 5 }).bindTooltip(label, { className: 'live-issue-tooltip' }).bindPopup(popup.cloneNode(true)).on('click', () => onSelectRef.current?.(record.id)).addTo(layer);
        activeRoads.set(record.id, road);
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
    return () => { layer.remove(); activeMarkers.clear(); activeRoads.clear(); };
  }, [records]);
  useEffect(() => {
    const marker = markers.current.get(selectedId);
    markers.current.forEach((item, id) => item.setZIndexOffset(id === selectedId ? 1000 : 0));
    roadLayers.current.forEach((road, id) => {
      road.setStyle({ weight: id === selectedId ? 8 : 5, opacity: selectedId && id !== selectedId ? .55 : 1 });
      if (id === selectedId) road.bringToFront();
    });
    if (marker) {
      if (previousSelection.current !== selectedId) {
        const road = roadLayers.current.get(selectedId);
        if (road) instance.current.fitBounds(road.getBounds(), { padding: [50, 50], maxZoom: 17 });
        else instance.current.setView(marker.getLatLng(), 17);
      }
      marker.openPopup();
    }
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
