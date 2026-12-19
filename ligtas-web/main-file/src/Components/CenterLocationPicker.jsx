import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { BALAGTAS_BOUNDARY, isPointInBalagtas } from '../data/balagtasBoundary';

export default function CenterLocationPicker({ latitude, longitude, selectedPoint, onChange, error: validationError }) {
  const container = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const previewMarkerRef = useRef(null);
  const latest = useRef(onChange);
  const lastPosition = useRef(null);
  const [candidatePoint, setCandidatePoint] = useState(null);
  const [mapError, setMapError] = useState('');

  useEffect(() => { latest.current = onChange; }, [onChange]);

  useEffect(() => {
    let disposed = false;
    const map = L.map(container.current, {
      zoomAnimation: false,
      fadeAnimation: false,
      markerZoomAnimation: false,
      scrollWheelZoom: true,
      maxZoom: 19,
      maxBoundsViscosity: 1,
    });
    mapRef.current = map;

    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);
    const tileError = () => {
      if (!disposed) setMapError('Map tiles could not load. Address search and location selection are still available.');
    };
    tiles.on('tileerror', tileError);

    const boundary = BALAGTAS_BOUNDARY.map((point) => [point.latitude, point.longitude]);
    const bounds = L.latLngBounds(boundary);
    map.fitBounds(bounds, { padding: [14, 14], animate: false });
    map.setMinZoom(map.getZoom());
    map.setMaxBounds(bounds.pad(0.15));

    const maskPane = map.createPane('centerOutside');
    maskPane.style.zIndex = '450';
    maskPane.style.pointerEvents = 'none';
    L.polygon([[[-85, -180], [-85, 180], [85, 180], [85, -180]], boundary], {
      pane: 'centerOutside', stroke: false, fillColor: '#f1f5f9', fillOpacity: 1, fillRule: 'evenodd', interactive: false,
    }).addTo(map);
    L.polygon(boundary, { color: '#2563eb', weight: 2, fill: false, interactive: false }).addTo(map);

    map.on('click', (event) => {
      const point = { latitude: event.latlng.lat, longitude: event.latlng.lng };
      if (!isPointInBalagtas(point)) {
        setMapError('Choose a location inside Balagtas, Bulacan.');
        return;
      }
      setCandidatePoint(null);
      setMapError('');
      latest.current(point);
    });

    const observer = typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(() => { if (!disposed) map.invalidateSize({ animate: false }); });
    observer?.observe(container.current);

    return () => {
      disposed = true;
      observer?.disconnect();
      tiles.off('tileerror', tileError);
      map.stop();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      previewMarkerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!selectedPoint) {
      setCandidatePoint(null);
      return;
    }
    const point = { latitude: Number(selectedPoint.latitude), longitude: Number(selectedPoint.longitude) };
    if (!Number.isFinite(point.latitude) || !Number.isFinite(point.longitude) || !isPointInBalagtas(point)) {
      setMapError('Choose an address inside Balagtas, Bulacan.');
      return;
    }
    setMapError('');
    setCandidatePoint(Number(latitude) === point.latitude && Number(longitude) === point.longitude ? null : point);
    if (map) map.setView([point.latitude, point.longitude], Math.max(map.getZoom(), 17), { animate: false });
  }, [selectedPoint, latitude, longitude]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const point = { latitude: Number(latitude), longitude: Number(longitude) };
    const validPosition = latitude !== '' && longitude !== ''
      && Number.isFinite(point.latitude) && Number.isFinite(point.longitude) && isPointInBalagtas(point);

    if (!validPosition) {
      if (markerRef.current) map.removeLayer(markerRef.current);
      markerRef.current = null;
      lastPosition.current = null;
      return;
    }

    const position = [point.latitude, point.longitude];
    lastPosition.current = position;
    if (markerRef.current) {
      markerRef.current.setLatLng(position);
    } else {
      const marker = L.marker(position, {
        draggable: true,
        title: 'Evacuation center location; drag to adjust',
        icon: L.divIcon({
          className: 'center-location-pin',
          html: '<span aria-hidden="true">●</span>',
          iconSize: [32, 38],
          iconAnchor: [16, 38],
        }),
      }).addTo(map);
      markerRef.current = marker;
      marker.on('dragend', () => {
        const next = marker.getLatLng();
        const nextPoint = { latitude: next.lat, longitude: next.lng };
        if (!isPointInBalagtas(nextPoint)) {
          marker.setLatLng(lastPosition.current);
          setMapError('Keep the center inside Balagtas.');
          return;
        }
        setMapError('');
        latest.current(nextPoint);
      });
    }
  }, [latitude, longitude]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !candidatePoint) {
      if (map && previewMarkerRef.current) map.removeLayer(previewMarkerRef.current);
      previewMarkerRef.current = null;
      return;
    }
    const position = [candidatePoint.latitude, candidatePoint.longitude];
    if (previewMarkerRef.current) previewMarkerRef.current.setLatLng(position);
    else {
      previewMarkerRef.current = L.circleMarker(position, {
        radius: 8,
        color: '#fff',
        weight: 3,
        fillColor: '#2459d9',
        fillOpacity: 0.9,
      }).addTo(map);
    }
  }, [candidatePoint]);

  const pinCandidate = () => {
    if (!candidatePoint || !isPointInBalagtas(candidatePoint)) return;
    latest.current(candidatePoint);
    setCandidatePoint(null);
    setMapError('');
  };

  const hasPinnedPoint = latitude !== '' && longitude !== '';

  return (
    <div className="center-location-picker">
      <div ref={container} className="center-location-map" aria-label="Evacuation center location map" />
      <div className="center-location-picker__actions">
        <button type="button" onClick={pinCandidate} disabled={!candidatePoint}>
          {candidatePoint ? (hasPinnedPoint ? 'Move center pin here' : 'Pin this location') : 'Pin selected location'}
        </button>
        <p role={validationError ? 'alert' : 'status'}>
          {validationError || (candidatePoint
            ? 'Address selected on the map. Pin it to use this location.'
            : hasPinnedPoint
              ? 'Location pinned. Drag the marker to fine-tune it.'
              : 'Select an address suggestion, then pin it. You can also click the map to place a pin.')}
        </p>
      </div>
      {mapError && <p className="center-location-picker__error" role="status">{mapError}</p>}
    </div>
  );
}
