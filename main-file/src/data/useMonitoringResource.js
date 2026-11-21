import { useCallback, useRef } from 'react';
import { apiRequest } from '../api/client';
import { useDatabaseResource } from './useDatabaseResource';

const emptyMap = {};

// Publish only complete refreshes. Retain the last complete set on failure.
export function useMonitoringResource() {
  const knownRoadIds = useRef(new Set());
  const load = useCallback(async (_, options) => {
    const map = await apiRequest('map/monitoring?includeReports=1', options);
    if (!map || typeof map !== 'object' || Array.isArray(map) || !Array.isArray(map.evacuationCenters)) {
      throw new Error('Map synchronization returned incomplete data. Please retry.');
    }
    // Older backends omit reports; retain their authenticated report endpoint.
    const reports = map.reports === undefined ? await apiRequest('reports', options) : map.reports;
    if (!Array.isArray(reports)) {
      throw new Error('Map synchronization returned incomplete data. Please retry.');
    }
    for (const item of reports) {
      if (item.id) knownRoadIds.current.add(item.id);
      if (item.roadConditionId) knownRoadIds.current.add(item.roadConditionId);
    }
    return { ...map, reports, reportsAuthoritative: true,
      knownReportRoadIds: [...knownRoadIds.current], syncedAt: new Date().toISOString() };
  }, []);
  return useDatabaseResource('map/monitoring', emptyMap, load);
}
