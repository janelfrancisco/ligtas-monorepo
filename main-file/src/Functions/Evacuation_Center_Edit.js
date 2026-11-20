import { barangayOptions } from '../data/barangays';
import { isPointInBalagtas } from '../data/balagtasBoundary';

const coordinate = (center, key) => center?.[key] ?? center?.locationPoint?.[key] ?? center?.coordinates?.[key] ?? '';

export function centerEditInitialValues(center = {}) {
  return {
    name: String(center.name ?? center.centerName ?? ''),
    address: String(center.address ?? center.locationText ?? center.location ?? ''),
    barangayId: String(center.barangayId ?? ''),
    latitude: coordinate(center, 'latitude') === '' ? '' : String(coordinate(center, 'latitude')),
    longitude: coordinate(center, 'longitude') === '' ? '' : String(coordinate(center, 'longitude')),
    capacity: String(center.capacity ?? center.maxCapacity ?? ''),
    facilities: Array.isArray(center.facilities) ? [...center.facilities] : [],
    contactPerson: String(center.contactPerson ?? ''),
    contactNumber: String(center.contactNumber ?? ''),
    deactivationReason: String(center.deactivationReason ?? ''),
    status: ['CLOSED', 'DEACTIVATED', 'INACTIVE', 'UNAVAILABLE', 'MAINTENANCE'].includes(String(center.status ?? 'OPEN').toUpperCase()) ? 'CLOSED' : 'OPEN',
  };
}

export function validateCenterEdit(values, occupancy = 0, currentStatus = 'OPEN') {
  const errors = {};
  if (!String(values.name ?? '').trim()) errors.name = 'Center name is required.';
  if (!String(values.address ?? '').trim()) errors.address = 'Complete address is required.';
  if (!barangayOptions.some(item => item.value === values.barangayId)) errors.barangayId = 'Select a barangay in Balagtas.';

  const capacity = Number(values.capacity);
  const occupied = Number(occupancy);
  if (!Number.isSafeInteger(capacity) || capacity <= 0) errors.capacity = 'Capacity must be a positive whole number.';
  else if (!Number.isSafeInteger(occupied) || occupied < 0 || capacity < occupied) errors.capacity = `Capacity cannot be lower than the ${occupied} people currently checked in.`;

  const latitudeEmpty = values.latitude === '' || values.latitude === null || values.latitude === undefined;
  const longitudeEmpty = values.longitude === '' || values.longitude === null || values.longitude === undefined;
  if (latitudeEmpty !== longitudeEmpty) errors.coordinates = 'Enter both coordinates or leave both blank.';
  else if (!latitudeEmpty) {
    const point = { latitude: Number(values.latitude), longitude: Number(values.longitude) };
    if (!Number.isFinite(point.latitude) || !Number.isFinite(point.longitude) || !isPointInBalagtas(point)) {
      errors.coordinates = 'Place the map pin inside Balagtas or enter valid coordinates.';
    }
  }

  if (!Array.isArray(values.facilities) || values.facilities.some(value => typeof value !== 'string')) errors.facilities = 'Choose valid facilities.';
  if (String(values.contactPerson ?? '').length > 500 || String(values.contactNumber ?? '').length > 500) errors.contact = 'Contact fields must be at most 500 characters.';
  if (values.contactNumber && !/^[0-9]{11}$/.test(values.contactNumber)) errors.contact = 'Enter an 11-digit contact number.';
  if (!['OPEN', 'CLOSED'].includes(values.status)) errors.status = 'Choose Open or Closed.';
  if (values.status === 'CLOSED' && currentStatus !== 'CLOSED' && occupied > 0) errors.status = 'Check out all current occupants before closing this center.';
  if (values.status === 'CLOSED' && currentStatus !== 'CLOSED' && !String(values.deactivationReason ?? '').trim()) errors.deactivationReason = 'Enter a reason for deactivating this center.';
  if (String(values.deactivationReason ?? '').length > 1500) errors.deactivationReason = 'Use at most 1500 characters.';
  return errors;
}

export function centerEditPayload(values, center = {}) {
  return {
    name: String(values.name).trim(),
    address: String(values.address).trim(),
    barangayId: values.barangayId,
    latitude: values.latitude === '' ? null : Number(values.latitude),
    longitude: values.longitude === '' ? null : Number(values.longitude),
    capacity: Number(values.capacity),
    facilities: [...new Set(values.facilities.map(value => value.trim()).filter(Boolean))],
    contactPerson: String(values.contactPerson ?? '').trim(),
    contactNumber: String(values.contactNumber ?? '').trim(),
    status: values.status,
    deactivationReason: String(values.deactivationReason ?? '').trim(),
    expectedUpdatedAt: center.updatedAt ?? null,
  };
}
