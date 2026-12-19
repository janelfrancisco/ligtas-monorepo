export const getOccupancyPercentage = (occupancy, capacity) => {
  const total = Number(capacity);
  const current = Number(occupancy);
  if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(current) || current <= 0) return 0;
  return Math.round(Math.min(100, current / total * 100));
};
export const getAvailableCapacity = (capacity, occupancy) => {
  const total = Number(capacity);
  const current = Number(occupancy);
  if (!Number.isFinite(total) || !Number.isFinite(current)) return 0;
  return Math.max(0, total - current);
};

// Missing measurements remain unknown rather than contributing invented zeroes.
export const centerDirectorySummary = rows => {
  const measurement = (row, index, fields) => {
    const source = row[10];
    const raw = source && Object.keys(source).length ? fields.map(key => source[key]).find(value => value !== null && value !== undefined) : row[index];
    if (raw === null || raw === undefined || raw === '' || typeof raw === 'boolean' || (typeof raw === 'string' && !raw.trim())) return null;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? value : null;
  };
  const capacities = rows.map(row => measurement(row, 2, ['capacity', 'maxCapacity']));
  const occupancies = rows.map(row => measurement(row, 3, ['occupied', 'currentOccupancy', 'occupancyCount']));
  return { total: rows.length, available: rows.filter(row => row[4] === 'AVAILABLE').length,
    capacity: capacities.some(value => value === null) ? null : capacities.reduce((sum,value)=>sum+value,0),
    occupancy: occupancies.some(value => value === null) ? null : occupancies.reduce((sum,value)=>sum+value,0) };
};
