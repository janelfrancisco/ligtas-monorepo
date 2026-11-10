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
