import {
  getAvailableCapacity,
  getOccupancyPercentage,
} from './Evacuation_Centers.js';

const contactDetails = {
  'Balagtas Municipal Gymnasium': {
    person: 'Maria Santos',
    phone: '0917-123-4567',
  },
  'Balagtas Central School': {
    person: 'Jose Dela Cruz',
    phone: '0917-222-4890',
  },
  'Center Placeholder 03': {
    person: 'Ana Reyes',
    phone: '0917-311-8142',
  },
  'Center Placeholder 04': {
    person: 'Mark Villanueva',
    phone: '0917-422-6871',
  },
  'Center Placeholder 05': {
    person: 'Lea Garcia',
    phone: '0917-538-9304',
  },
  'Center Placeholder 06': {
    person: 'Ramon Cruz',
    phone: '0917-649-2750',
  },
};

export const getEvacuationWindowData = (center) => {
  const [name, location, capacity, occupied, status, tone, facilities] = center;

  return {
    name,
    location,
    capacity,
    occupied,
    status,
    tone,
    facilities,
    available: getAvailableCapacity(capacity, occupied),
    occupancyRate: getOccupancyPercentage(occupied, capacity),
    contact: contactDetails[name] || {
      person: 'Center Contact',
      phone: '0917-000-0000',
    },
  };
};

export const isEscapeKey = (event) => event.key === 'Escape';
