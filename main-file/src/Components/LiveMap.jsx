import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './FunctionalData.css';
import { mapIssueColor } from '../data/mapIssueColor';
import { timestamp } from '../data/monitoring';
import { BALAGTAS_BOUNDARY, isPointInBalagtas } from '../data/balagtasBoundary';
import { groupOverlappingFloodReports } from '../data/floodOverlap';
import { reportLocationLabel } from '../data/reportTablePresentation';

const toMunicipalPoint = point => Array.isArray(point)
  ? { latitude: Number(point[0]), longitude: Number(point[1]) }
  : null;

const isInsideBalagtas = point => {
  const location = toMunicipalPoint(point);
  return location && Number.isFinite(location.latitude) && Number.isFinite(location.longitude)
    && isPointInBalagtas(location);
};
const linePaths = record => record.coveragePaths ?? (record.path?.length > 1 ? [record.path] : []);
const floodPopupOptions = { maxHeight: 240, maxWidth: 320, className: 'live-flood-popup' };

function floodGroupPopup(record) {
  const popup = document.createElement('div');
  const header = document.createElement('div');
  const title = document.createElement('strong');
  const count = document.createElement('span');
  const summary = document.createElement('div');
  const latest = document.createElement('small');
  const list = document.createElement('ul');
  header.className = 'map-flood-group-heading';
  title.textContent = reportLocationLabel(record.title);
  count.className = 'map-flood-group-count';
  count.textContent = `${record.overlapReports.length} active reports`;
  summary.textContent = `Highest reported water level: ${record.highestWaterLevel || 'Not recorded'}`;
  latest.textContent = 'Latest submission: ' + timestamp(record.createdAt);
  latest.className = 'map-flood-report-meta';
  header.append(title, count);
  list.className = 'map-flood-report-list';
  list.setAttribute('aria-label', 'Active reports');
  for (const report of record.overlapReports) {
    const row = document.createElement('li');
    const info = document.createElement('div');
    const link = document.createElement('a');
    const submitted = document.createElement('small');
    const waterLevel = document.createElement('span');
    const id = report.reportId || report.id.replace(/^flood:/, '');
    link.href = '/Reports_Management?search=' + encodeURIComponent(id);
    link.textContent = id;
    link.setAttribute('aria-label', 'Open report ' + id);
    submitted.className = 'map-flood-report-meta';
    submitted.textContent = [timestamp(report.createdAt), report.review].filter(Boolean).join(' · ');
    waterLevel.textContent = report.waterLevel || 'Not recorded';
    info.append(link, submitted);
    row.append(info, waterLevel);
    list.append(row);
  }
  popup.append(header, summary, latest, list);
  return popup;
}

function issuePopup(record) {
  if (record.overlapReports) return floodGroupPopup(record);
  const popup = document.createElement('div');
  const heading = document.createElement('strong');
  heading.textContent = record.title;
  const detail = document.createElement('p');
  detail.textContent = `${record.status}${record.review ? ' · ' + record.review : ''}. ${record.description}`;
  popup.append(heading, detail);
  if (record.updatedAt) { const updated = document.createElement('p'); updated.textContent = 'Updated: ' + timestamp(record.updatedAt); popup.append(updated); }
  if (record.locationSource) { const source = document.createElement('small'); source.textContent = record.locationSource; popup.append(source); }
  return popup;
}

function clusterNearbyRecords(map, records, zoom, selectedId) {
  const cellSize = 56;
  const joinDistance = 44;
  const groups = [];
  const cells = new Map();

  records.filter(record => record.position).forEach(record => {
    const pixel = map.project(record.position, zoom);
    if (record.id === selectedId || record.kind === 'flood') {
      groups.push({ records: [record], pixel, position: record.position });
      return;
    }

    const x = Math.floor(pixel.x / cellSize);
    const y = Math.floor(pixel.y / cellSize);
    let match = null;
    for (let dx = -1; dx <= 1 && !match; dx++) {
      for (let dy = -1; dy <= 1 && !match; dy++) {
        for (const group of cells.get(`${x + dx}:${y + dy}`) || []) {
          if (group.records.some(item => item.id === selectedId)) continue;
          if (Math.hypot(pixel.x - group.pixel.x, pixel.y - group.pixel.y) <= joinDistance) match = group;
        }
      }
    }

    if (match) {
      const count = match.records.length;
      match.pixel = L.point((match.pixel.x * count + pixel.x) / (count + 1), (match.pixel.y * count + pixel.y) / (count + 1));
      match.position = map.unproject(match.pixel, zoom);
      match.records.push(record);
      return;
    }

    const group = { records: [record], pixel, position: record.position };
    groups.push(group);
    const key = `${x}:${y}`;
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(group);
  });

  return groups;
}

export default function LiveMap({ records, selectedId, onSelect, municipalityOnly = false, fitBoundaryOnResize = false, fitIcon = null, fitRecords = false, consolidated = false }) {
  const container = useRef(null);
  const instance = useRef(null);
  const tileLayer = useRef(null);
  const framed = useRef(false);
  const fittedRecordPoints = useRef(null);
  const recordsRef = useRef(records);
  recordsRef.current = records;
  const previousSelection = useRef(null);
  const markers = useRef(new Map());
  const roadLayers = useRef(new Map());
  const municipalityBounds = useRef(null);
  const onSelectRef = useRef(onSelect);
  const selectedIdRef = useRef(selectedId);
  const suppressPopupClear = useRef(false);
  const [tileError, setTileError] = useState(false);
  const [viewRevision, setViewRevision] = useState(0);
  useEffect(() => { onSelectRef.current = onSelect; }, [onSelect]);
  selectedIdRef.current = selectedId;
  useEffect(() => {
    // Leaflet's CSS zoom completion timeout can outlive route unmounts.
    // Keep synchronous camera moves in routed maps. The dashboard overview is
    // framed and bounded to Balagtas so outlying records cannot zoom it to Luzon.
    fittedRecordPoints.current = null;
    const boundary = municipalityOnly ? BALAGTAS_BOUNDARY.map(point => [point.latitude, point.longitude]) : null;
    const bounds = boundary ? L.latLngBounds(boundary) : null;
    municipalityBounds.current = bounds;
    const map = L.map(container.current, {
      zoomAnimation: false,
      fadeAnimation: false,
      markerZoomAnimation: false,
      scrollWheelZoom: true,
      maxZoom: 19,
      ...(fitBoundaryOnResize ? { zoomSnap: 0.1 } : {}),
      ...(bounds ? { maxBounds: bounds.pad(0.28), maxBoundsViscosity: 0.9 } : {}),
    });
    if (bounds) {
      map.fitBounds(bounds, { padding: fitBoundaryOnResize ? [18, 18] : [24, 24], maxZoom: 15, animate: false });
      map.setMinZoom(map.getZoom());
      map.setMaxBounds(bounds.pad(0.28));
      framed.current = true;
    } else {
      map.setView([14.8167, 120.9083], 13);
    }
    let disposed = false;
    instance.current = map;
    const updateViewport = () => { if (!disposed) setViewRevision(value => value + 1); };
    const clearSelection = event => {
      const target = event?.originalEvent?.target;
      if (target?.closest?.('.leaflet-marker-icon, .leaflet-interactive, .leaflet-popup')) return;
      onSelectRef.current?.(null);
    };
    map.on('zoomend', updateViewport);
    map.on('click', clearSelection);
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    if (boundary) {
      const maskPane = map.createPane('balagtasOutsideMask');
      maskPane.style.zIndex = '450';
      maskPane.style.pointerEvents = 'none';
      L.polygon([[[-85, -180], [-85, 180], [85, 180], [85, -180]], boundary], {
        pane: 'balagtasOutsideMask', stroke: false, fillColor: '#f1f5f9', fillOpacity: 1,
        fillRule: 'evenodd', interactive: false,
      }).addTo(map);
      const boundaryPane = map.createPane('balagtasBoundaryOutline');
      boundaryPane.style.zIndex = '460';
      boundaryPane.style.pointerEvents = 'none';
      L.polygon(boundary, { pane: 'balagtasBoundaryOutline', color: '#2563eb', weight: 2, fill: false, interactive: false }).addTo(map);
    }
    tileLayer.current = tiles;
    const tileFailed = () => { if (!disposed) setTileError(true); };
    tiles.on('tileerror', tileFailed);
    const observer = new ResizeObserver(() => {
      if (disposed) return;
      map.invalidateSize({ animate: false });
      if (fitRecords && !selectedIdRef.current) {
        const points = recordsRef.current.filter(record => record.position && (!municipalityOnly || isInsideBalagtas(record.position))).map(record => record.position);
        if (points.length) map.fitBounds(points, { padding: [48, 56], maxZoom: 16, animate: false });
      } else if (fitBoundaryOnResize && bounds && !selectedIdRef.current) {
        map.setMinZoom(0);
        map.fitBounds(bounds, { padding: [18, 18], maxZoom: 15, animate: false });
        map.setMinZoom(map.getZoom());
      }
    });
    observer.observe(container.current);
    return () => { disposed = true; map.off('zoomend', updateViewport); map.off('click', clearSelection); observer.disconnect(); tiles.off('tileerror', tileFailed); map.stop(); map.remove(); instance.current = null; tileLayer.current = null; framed.current = false; previousSelection.current = null; };
  }, [municipalityOnly, fitBoundaryOnResize, fitRecords]);
  useEffect(() => {
    const map = instance.current;
    if (!map) return undefined;
    const layer = L.layerGroup().addTo(map);
    const activeMarkers = markers.current;
    const activeRoads = roadLayers.current;
    activeMarkers.clear();
    activeRoads.clear();
    const visibleRecords = municipalityOnly
      ? records.filter(record => record.position && isInsideBalagtas(record.position)).map(record => ({
        ...record,
        path: record.path?.length > 1 && record.path.every(isInsideBalagtas) ? record.path : [],
        ...(record.coveragePaths ? { coveragePaths: record.coveragePaths.filter(path => path.every(isInsideBalagtas)) } : {}),
        ...(record.floodPaths ? { floodPaths: record.floodPaths.filter(path => path.every(isInsideBalagtas)) } : {}),
      }))
      : records;
    const mapZoom = map.getZoom();
    const locations = consolidated ? visibleRecords : groupOverlappingFloodReports(visibleRecords);
    const groups = clusterNearbyRecords(map, locations.filter(record =>
      record.kind !== 'flood' || record.overlapReports || !linePaths(record).length), mapZoom, selectedId);
    locations.filter(record => linePaths(record).length).forEach(record => {
      const color = mapIssueColor(record);
      const label = document.createElement('span'); label.textContent = `${record.title} · ${record.status}`;
      const paths = linePaths(record);
      const road = L.polyline(paths.length === 1 ? paths[0] : paths, { color, weight: record.id === selectedId ? 7 : 4, opacity: record.id === selectedId ? .98 : .62, lineCap: 'round', lineJoin: 'round', ...(record.kind === 'flood' ? { smoothFactor: 0 } : {}) })
        .bindTooltip(label, { className: 'live-issue-tooltip' }).bindPopup(issuePopup(record), record.overlapReports ? floodPopupOptions : {})
        .on('click', () => onSelectRef.current?.(record.overlapReports || selectedIdRef.current !== record.id ? record.id : null)).addTo(layer);
      road.on('popupclose', () => {
        if (!suppressPopupClear.current && selectedIdRef.current === record.id) onSelectRef.current?.(null);
      });
      if (record.id === selectedId) road.bringToFront();
      activeRoads.set(record.id, road);
    });

    groups.forEach(group => {
      if (group.records.length > 1) {
        const nearby = document.createElement('div');
        const title = document.createElement('strong');
        title.textContent = `${group.records.length} nearby locations`;
        nearby.append(title);
        group.records.forEach(record => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'live-cluster-item';
          button.textContent = `${record.title} · ${record.status}`;
          button.addEventListener('click', () => { map.closePopup(); onSelectRef.current?.(record.id); });
          nearby.append(button);
        });
        const icon = L.divIcon({ className: 'live-marker live-marker-cluster', html: `<span>${group.records.length}</span>`, iconSize: [38, 38], iconAnchor: [19, 19] });
        const marker = L.marker(group.position, { icon, title: `${group.records.length} nearby locations`, alt: `${group.records.length} nearby locations` }).bindPopup(nearby).addTo(layer);
        marker.on('click', () => {
          if (map.getZoom() < 17) {
            const bounds = L.latLngBounds(group.records.map(record => record.position));
            map.fitBounds(bounds, { padding: [44, 44], maxZoom: 17 });
          }
        });
        return;
      }

      const record = group.records[0];
      const color = mapIssueColor(record);
      const isArea = record.kind === 'area';
      const isFloodGroup = Boolean(record.overlapReports);
      const isCompact = record.kind === 'road' || isArea || isFloodGroup;
      const size = record.kind === 'road' ? 28 : 36;
      const markerLabel = record.overlapReports ? record.overlapReports.length : isArea ? (record.markerLabel || 'A') : record.kind === 'center' ? 'C' : record.kind === 'road' ? 'R' : 'F';
      const markerClass = `${isCompact ? 'live-marker' : 'live-marker live-marker-pin'}${isArea ? ' live-marker-area' : ''}${isFloodGroup ? ' live-marker-flood-group' : ''}`;
      const icon = L.divIcon({ className: markerClass, html: `<span style="background:${color}">${markerLabel}</span>`, iconSize: [size, isCompact ? size : size + 12], iconAnchor: [size / 2, isCompact ? size / 2 : size + 10], popupAnchor: [0, -20] });
      const title = record.markerTitle || record.title;
      const marker = L.marker(group.position, { icon, title, alt: title, zIndexOffset: record.id === selectedId ? 1000 : 0 }).bindPopup(issuePopup(record), isFloodGroup ? floodPopupOptions : {}).addTo(layer);
      marker.getElement()?.setAttribute('aria-label', record.title + (isFloodGroup ? `, ${record.overlapReports.length} active reports` : record.kind === 'area' ? (record.selected ? ', selected' : ', not selected') : ''));
      marker.on('click', () => onSelectRef.current?.(record.overlapReports || selectedIdRef.current !== record.id ? record.id : null));
      marker.on('popupclose', () => {
        if (!suppressPopupClear.current && selectedIdRef.current === record.id) onSelectRef.current?.(null);
      });
      activeMarkers.set(record.id, marker);
      record.overlapReports?.forEach(report => activeMarkers.set(report.id,marker));
    });
    if (!framed.current) {
      const points = locations.flatMap(record => linePaths(record).length ? linePaths(record).flat() : record.position ? [record.position] : []);
      if (points.length) { map.fitBounds(points, { padding: [40, 40], maxZoom: 15 }); framed.current = true; }
    }
    return () => {
      suppressPopupClear.current = true;
      layer.remove();
      suppressPopupClear.current = false;
      activeMarkers.clear();
      activeRoads.clear();
    };
  }, [records, selectedId, viewRevision, municipalityOnly, consolidated]);
  useEffect(() => {
    const map = instance.current;
    if (!map) return;
    const marker = markers.current.get(selectedId);
    const road = roadLayers.current.get(selectedId);
    const selectedMarker=markers.current.get(selectedId);
    new Set(markers.current.values()).forEach(item => item.setZIndexOffset(item===selectedMarker ? 1000 : 0));
    roadLayers.current.forEach((road, id) => {
      road.setStyle({ weight: id === selectedId ? 7 : 4, opacity: id === selectedId ? .98 : .62 });
      if (id === selectedId) road.bringToFront();
    });
    if (!selectedId) {
      map.closePopup();
      previousSelection.current = null;
      return;
    }
    if (road || marker) {
      if (previousSelection.current !== selectedId) {
        // Center the selected issue without changing zoom. The user retains full
        // control of zooming in and out, and the popup does not force the map in.
        if (road) map.panTo(road.getBounds().getCenter(), { animate: false });
        else map.panTo(marker.getLatLng(), { animate: false });
      }
      (road || marker).openPopup();
    }
    previousSelection.current = selectedId;
  }, [selectedId, records, viewRevision]);
  useEffect(() => {
    if (!fitRecords || !instance.current || selectedId) return;
    const points = records.filter(record => record.position && (!municipalityOnly || isInsideBalagtas(record.position))).map(record => record.position);
    const signature = JSON.stringify([...points].sort((a,b) => a[0] - b[0] || a[1] - b[1]));
    if (fittedRecordPoints.current === signature) return;
    fittedRecordPoints.current = signature;
    if (points.length) instance.current.fitBounds(points, { padding: [48, 56], maxZoom: 16, animate: false });
  }, [records, selectedId, fitRecords, municipalityOnly]);
  const fit = () => {
    const map = instance.current;
    if (!map) return;
    const safeRecords = municipalityBounds.current
      ? records.filter(record => record.position && isInsideBalagtas(record.position) && (!record.path?.length || record.path.every(isInsideBalagtas)))
      : records;
    const points = safeRecords.flatMap(record => linePaths(record).length ? linePaths(record).flat() : record.position ? [record.position] : []);
    map.closePopup();
    onSelectRef.current?.(null);
    previousSelection.current = null;
    map.invalidateSize();
    if (fitRecords && points.length) map.fitBounds(points, { padding: [48, 56], maxZoom: 16, animate: false });
    else if (municipalityBounds.current) map.fitBounds(municipalityBounds.current, { padding: fitBoundaryOnResize ? [18, 18] : [24, 24], maxZoom: 15, animate: false });
    else if (points.length) map.fitBounds(points, { padding: [35, 35], maxZoom: 16 });
    else map.setView([14.8167, 120.9083], 13);
  };
  return <div className="live-map-wrap">
    <button type="button" className="map-fit map-fit-icon" onClick={fit} aria-label="Fit visible locations" title="Fit visible locations">{fitIcon || <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5M7.5 10.5h6" /></svg>}</button>
    {selectedId && <button type="button" className="map-clear-selection" onClick={() => { instance.current?.closePopup(); onSelectRef.current?.(null); }}>Clear selection</button>}
    <div className="live-map" ref={container} aria-label="Interactive location map" />
    {tileError && <p className="map-message" role="status">Map tiles could not load. Check your internet connection. <button type="button" onClick={() => { setTileError(false); tileLayer.current?.redraw(); }}>Retry map tiles</button></p>}
  </div>;
}
