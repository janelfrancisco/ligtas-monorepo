export function reportDisplayId(value) {
  const raw = typeof value === 'string' ? value.trim() : ''
  const match = /^(?:RP-|RPT)(\d+)$/i.exec(raw)
  if (!match) return undefined
  const number = Number(match[1])
  if (!Number.isSafeInteger(number) || number < 1) return undefined
  return `RP-${String(number).padStart(5, '0')}`
}

export function reportDisplayLabel(value) {
  return reportDisplayId(value) || 'Reference pending'
}

// The full, case-sensitive document ID makes fallback labels stable and unique.
export function reportDetailsIdentifier(report) {
 return reportDisplayId(report.displayId) || (report.id ? 'RP-ID-' + encodeURIComponent(String(report.id)) : 'Report unavailable');
}
