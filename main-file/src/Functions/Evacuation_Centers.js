export const getOccupancyPercentage = (occupancy, capacity) => Math.round((occupancy / capacity) * 100);
export const getAvailableCapacity = (capacity, occupancy) => capacity - occupancy;
