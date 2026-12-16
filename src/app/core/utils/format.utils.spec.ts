import { computePercentDelta, formatBucketLabel, formatDwellMinutes } from './format.utils';

describe('format.utils', () => {
  it('formats dwell minutes into readable durations', () => {
    expect(formatDwellMinutes(null)).toBe('—');
    expect(formatDwellMinutes(undefined)).toBe('—');
    expect(formatDwellMinutes(0.75)).toBe('0m 45s');
    expect(formatDwellMinutes(22.5)).toBe('22m 30s');
    expect(formatDwellMinutes(75)).toBe('1h 15m');
  });

  it('computes rounded percentage deltas safely', () => {
    expect(computePercentDelta(120, 100)).toBe(20);
    expect(computePercentDelta(75, 100)).toBe(-25);
    expect(computePercentDelta(0, 0)).toBe(0);
    expect(computePercentDelta(10, 0)).toBeNull();
    expect(computePercentDelta(null, 100)).toBeNull();
  });

  it('formats backend bucket local timestamps', () => {
    expect(formatBucketLabel('16/12/2026 15:00:00', false)).toBe('15:00');
    expect(formatBucketLabel('16/12/2026 15:00:00', true)).toBe('16/12 15:00');
  });
});
