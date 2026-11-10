import { centerEditInitialValues, centerEditPayload, validateCenterEdit } from './Evacuation_Center_Edit';
import { getAvailableCapacity, getOccupancyPercentage } from './Evacuation_Centers';

const source = {
  id: 'center-1', updatedAt: '2026-11-10T00:00:00.000Z', name: 'Balagtas Gym',
  address: 'Town Plaza', barangayId: 'barangay_borol_1st', latitude: 14.8187,
  longitude: 120.9054, capacity: 20000, occupied: 0, facilities: ['Restrooms'], status: 'OPEN',
};

test('capacity 20,000 stays configured while available space follows occupancy', () => {
  expect(centerEditInitialValues(source).capacity).toBe('20000');
  expect(centerEditPayload({ ...centerEditInitialValues(source), capacity: '20000' }, source).capacity).toBe(20000);
  expect(getAvailableCapacity(20000, 0)).toBe(20000);
  expect(getOccupancyPercentage(0, 20000)).toBe(0);
  expect(getAvailableCapacity(20000, 1)).toBe(19999);
  expect(getOccupancyPercentage(1, 20000)).toBe(0);
});

test('capacity cannot be reduced below occupancy and occupancy is not an editable form field', () => {
  const values = { ...centerEditInitialValues(source), capacity: '20' };
  expect(validateCenterEdit(values, 21).capacity).toMatch(/currently checked in/);
  expect(centerEditPayload({ ...values, capacity: '20000' }, source)).not.toHaveProperty('occupied');
});

test('invalid coordinate pairs and unsupported operational statuses are rejected', () => {
  const initial = centerEditInitialValues(source);
  expect(validateCenterEdit({ ...initial, longitude: '' }, 0).coordinates).toBeTruthy();
  expect(validateCenterEdit({ ...initial, status: 'FULL' }, 0).status).toMatch(/Open or Closed/);
});

test('closing an occupied center is blocked but availability remains capacity-derived', () => {
  const values = { ...centerEditInitialValues(source), status: 'CLOSED' };
  expect(validateCenterEdit(values, 1, 'OPEN').status).toMatch(/Check out all current occupants/);
  expect(validateCenterEdit({ ...values, status: 'OPEN' }, 1, 'OPEN').status).toBeUndefined();
});
