export const isEscapeKey = (event) => event.key === 'Escape'

export const toTitleCase = (value = '') => value ? value[0].toUpperCase() + value.slice(1) : ''

export const splitReportMetric = (metric = '') => {
  const separator = metric.indexOf(':')
  if (separator === -1) return { label: 'REPORT DETAIL', value: metric || 'Not available' }
  return {
    label: metric.slice(0, separator).trim().toUpperCase(),
    value: metric.slice(separator + 1).trim(),
  }
}

export const getVehicleSafety = (metric = '') => {
  const depth = Number.parseFloat(metric.replace(/[^\d.]/g, ''))
  if (!Number.isFinite(depth) || !/water level/i.test(metric)) {
    return { label: 'Assessment pending', detail: 'Awaiting verification', tone: 'pending' }
  }
  if (depth > .6) return { label: 'No vehicles', detail: `Depth: ${depth}m`, tone: 'blocked' }
  if (depth > .3) return { label: 'SUV / truck only', detail: `Depth: ${depth}m`, tone: 'caution' }
  return { label: 'Passable', detail: `Depth: ${depth}m`, tone: 'safe' }
}
