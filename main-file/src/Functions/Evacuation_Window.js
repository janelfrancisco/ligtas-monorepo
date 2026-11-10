import {
  getAvailableCapacity,
  getOccupancyPercentage,
} from './Evacuation_Centers.js';

export const getEvacuationWindowData = (center) => {
  const [name, location, capacity, occupied, status, tone, facilities, contact, id, displayId, source] = center;

  return {
    name,
    id,
    displayId: displayId || id || '',
    source: source || {},
    location,
    capacity,
    occupied,
    status,
    tone,
    barangayId: source?.barangayId || '',
    facilities,
    available: status === 'CLOSED' ? 0 : getAvailableCapacity(capacity, occupied),
    occupancyRate: getOccupancyPercentage(occupied, capacity),
    contact: contact || {
      person: 'Not recorded',
      phone: 'Not recorded',
    },
  };
};

export const isEscapeKey = (event) => event.key === 'Escape';
