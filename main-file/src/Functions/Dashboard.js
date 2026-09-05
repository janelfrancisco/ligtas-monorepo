export const clampMapZoom = (zoom, change) => Math.min(2.2, Math.max(1, Number((zoom + change).toFixed(2))));

export const createMapDrag = (event, mapView) => ({
  pointerId: event.pointerId,
  startX: event.clientX,
  startY: event.clientY,
  originX: mapView.x,
  originY: mapView.y,
});

export const getMapPosition = (drag, event, zoom) => {
  const limit = Math.max(36, 110 * (zoom - 0.6));
  const clamp = (value) => Math.max(-limit, Math.min(limit, value));
  return {
    x: clamp(drag.originX + event.clientX - drag.startX),
    y: clamp(drag.originY + event.clientY - drag.startY),
  };
};

export const getWheelZoomChange = (deltaY) => (deltaY < 0 ? 0.15 : -0.15);

export function WaterChart() {
  return <svg className="water-chart" viewBox="0 0 920 235" preserveAspectRatio="none" aria-label="Water level chart">
    <defs><linearGradient id="water-area" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#4c88ed" stopOpacity=".2"/><stop offset="1" stopColor="#4c88ed" stopOpacity="0"/></linearGradient></defs>
    <g className="chart-grid"><path d="M40 18H900M40 76H900M40 134H900M40 192H900"/><path d="M40 18V192M162 18V192M284 18V192M406 18V192M528 18V192M650 18V192M772 18V192M900 18V192"/></g>
    <path className="area" d="M40 128C92 127 126 128 162 123S245 108 284 102S367 85 406 77S485 61 528 60S608 69 650 72S732 83 772 90S858 96 900 100V192H40Z"/>
    <path className="line" d="M40 128C92 127 126 128 162 123S245 108 284 102S367 85 406 77S485 61 528 60S608 69 650 72S732 83 772 90S858 96 900 100"/>
    <path className="axis" d="M40 18V192H900"/><path className="cursor" d="M772 18V192"/><circle cx="772" cy="90" r="4"/>
    <g className="chart-labels"><text x="29" y="195">0</text><text x="29" y="137">2</text><text x="29" y="79">4</text><text x="29" y="21">6</text><text x="40" y="211">00:00</text><text x="150" y="211">03:00</text><text x="272" y="211">06:00</text><text x="394" y="211">09:00</text><text x="516" y="211">12:00</text><text x="638" y="211">15:00</text><text x="760" y="211">18:00</text><text x="882" y="211">21:00</text></g>
    <g className="tooltip"><rect x="781" y="70" width="102" height="51" rx="6"/><text x="790" y="91">18:00</text><text x="790" y="108">Water Level: 3.5 m</text></g>
  </svg>;
}
