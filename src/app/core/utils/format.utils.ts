export function formatDwellMinutes(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || Number.isNaN(minutes)) {
    return '—';
  }
  const totalSeconds = Math.max(0, Math.round(minutes * 60));
  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${mins}m`;
  }
  return `${mins}m ${secs}s`;
}

export function computePercentDelta(
  current: number | null | undefined,
  previous: number | null | undefined,
): number | null {
  if (current === null || current === undefined || previous === null || previous === undefined) {
    return null;
  }
  if (previous === 0) {
    return current === 0 ? 0 : null;
  }
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

export function formatBucketLabel(local: string, includeDate = false): string {
  const [datePart = '', timePart = ''] = local.trim().split(' ');
  const hhmm = timePart.slice(0, 5) || local;
  if (!includeDate || !datePart) {
    return hhmm;
  }
  const [day = '', month = ''] = datePart.split('/');
  return day && month ? `${day}/${month} ${hhmm}` : `${datePart} ${hhmm}`;
}
