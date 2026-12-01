export function normalizeAvailability(availability) {
  if (typeof availability?.cutoff !== 'string') return null;
  const { cutoff, season } = availability;
  const time = Date.parse(cutoff + 'T00:00:00Z');
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== cutoff) return null;
  const seasonLabel = typeof season === 'string' ? season.trim() : '';
  return seasonLabel ? { cutoff, season: seasonLabel } : { cutoff };
}

export function availabilityAt(record, cutoff) {
  if (!cutoff || (record?.availableBy && record.availableBy <= cutoff)) return 'available';
  if (record?.notBefore && record.notBefore > cutoff) return 'unavailable';
  return 'uncertain';
}
