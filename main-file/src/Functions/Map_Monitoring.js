export const getMarkerDetails = (marker) => {
  if (marker === 'San Juan') return 'Flood depth: 1.4m';
  if (marker === 'Evacuation center') return 'Evacuation center open';
  return 'Active monitoring point';
};

export function MapArtwork({ selectedMarker, onSelectMarker }) {
  return <div className="mm-map-artwork" role="img" aria-label="Flood monitoring map of Balagtas, Bulacan">
    <svg className="mm-map-lines" viewBox="0 0 1000 760" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><pattern id="mm-blocks" width="52" height="43" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)"><path d="M4 3h21v13H4zM30 2h16v19H30zM7 25h13v12H7zM28 27h20v11H28z" fill="none" stroke="#d5dfce" strokeWidth="1" /></pattern></defs>
      <rect width="1000" height="760" fill="url(#mm-blocks)" opacity=".65" />
      <path className="mm-water" d="M-40 678C108 620 159 704 263 643c89-52 131-12 208-66 90-63 151-22 241-97 76-63 154-37 337-100v430H-40Z" />
      <path className="mm-river" d="M40 790C106 670 201 714 250 625c51-93-21-149 59-241 74-84 170-22 206-130 27-81-47-134 22-245" />
      <path className="mm-route major" d="M-55 466C125 424 160 382 284 417S495 458 579 369 794 271 1039 241" /><path className="mm-route major" d="M137 771C180 602 294 569 427 564s174-125 276-220C790 254 880 272 1045 170" />
      <path className="mm-route primary" d="M-31 300C130 324 175 250 285 294c86 34 90 126 216 90 111-32 155-166 292-96 77 39 119 7 223-72" /><path className="mm-route primary" d="M81 98c79 80 152 115 237 112 100-4 150 55 228 114 104 77 214 35 390 101" />
      <path className="mm-route secondary" d="M-10 583c117-67 213-33 296-127 63-72 148-95 228-34 96 73 163 38 248-20 76-51 153-11 250-57" /><path className="mm-route secondary" d="M95 704c48-81 102-128 182-126 121 3 129-75 193-120 58-41 158 7 242-45 79-49 116-117 252-87" />
      <path className="mm-route local" d="M25 203c112 39 152 28 210-16 76-57 150-20 189 31 50 65 109 60 186 17 88-50 146-33 258 30" /><path className="mm-route local" d="M-14 381c84-31 142-18 195 38 53 57 112 44 177-2 91-64 162-36 204 35 39 66 127 73 218 26 82-42 138-27 232 31" /><path className="mm-route local" d="M305 7c19 67 67 104 126 113 68 10 97 68 102 134 5 71 47 103 120 134 68 29 103 87 82 164" />
      <path className="mm-map-boundary" d="M59 147c121-91 256-95 343-29 80 61 205 63 288 15 90-53 192-15 257 63" /><path className="mm-map-boundary" d="M54 590c130-75 242-74 325-11 89 67 210 33 286-31 88-75 180-69 291-14" />
    </svg>
    <div className="mm-place mm-place-one">Balagtas</div><div className="mm-place mm-place-two">San Juan</div><div className="mm-place mm-place-three">Wawa</div><div className="mm-place mm-place-four">Longos</div><div className="mm-place mm-place-five">Panginay</div><div className="mm-place mm-place-six">Guiguinto</div><div className="mm-place mm-place-seven">Bocaue</div><div className="mm-place mm-place-eight">Bulihan</div>
    <span className="mm-road-name road-name-one">MacArthur Highway</span><span className="mm-road-name road-name-two">Balagtas-Guiguinto Road</span><span className="mm-road-name road-name-three">Manila North Road</span><span className="mm-river-name">Angat River</span>
    <button type="button" className={`mm-marker alert critical ${selectedMarker === 'San Juan' ? 'selected' : ''}`} style={{ left: '50%', top: '82%' }} onClick={() => onSelectMarker('San Juan')} aria-label="Critical flooding in Barangay San Juan"><span>!</span></button>
    <button type="button" className={`mm-marker alert warning ${selectedMarker === 'Wawa' ? 'selected' : ''}`} style={{ left: '48%', top: '78%' }} onClick={() => onSelectMarker('Wawa')} aria-label="High flood alert in Barangay Wawa"><span>!</span></button>
    <button type="button" className={`mm-marker alert warning ${selectedMarker === 'Longos' ? 'selected' : ''}`} style={{ left: '44%', top: '74%' }} onClick={() => onSelectMarker('Longos')} aria-label="High flood alert in Barangay Longos"><span>!</span></button>
    <button type="button" className="mm-marker caution" style={{ left: '39%', top: '68%' }} onClick={() => onSelectMarker('Panginay')} aria-label="Warning marker at Panginay"><span>!</span></button><button type="button" className="mm-marker caution" style={{ left: '51%', top: '57%' }} onClick={() => onSelectMarker('Pulungan')} aria-label="Warning marker at Pulungan"><span>!</span></button>
    <button type="button" className="mm-marker info" style={{ left: '53%', top: '65%' }} onClick={() => onSelectMarker('Evacuation center')} aria-label="Evacuation center"><span>⌂</span></button><button type="button" className="mm-marker info" style={{ left: '48%', top: '67%' }} onClick={() => onSelectMarker('Evacuation center')} aria-label="Evacuation center"><span>⌂</span></button><button type="button" className="mm-marker info" style={{ left: '50%', top: '60%' }} onClick={() => onSelectMarker('Evacuation center')} aria-label="Evacuation center"><span>⌂</span></button>
    <div className="mm-zoom" aria-label="Map zoom controls"><button type="button" aria-label="Zoom in">+</button><button type="button" aria-label="Zoom out">−</button></div><span className="mm-map-attribution">Leaflet | © OpenStreetMap contributors</span>
    {selectedMarker && <div className="mm-marker-tooltip"><strong>{selectedMarker}</strong><span>{getMarkerDetails(selectedMarker)}</span></div>}
  </div>;
}
