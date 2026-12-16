import { getDateRangeWindow, getStartOfDayUtc } from './time.utils';

describe('time.utils', () => {
  it('computes midnight UTC for fixed-offset timezones', () => {
    const refUtc = Date.UTC(2026, 11, 16, 12, 30, 0);
    expect(getStartOfDayUtc(refUtc, 'UTC')).toBe(Date.UTC(2026, 11, 16, 0, 0, 0));
    expect(getStartOfDayUtc(refUtc, 'Asia/Dubai')).toBe(Date.UTC(2026, 11, 15, 20, 0, 0));
    expect(getStartOfDayUtc(refUtc, 'Asia/Kolkata')).toBe(Date.UTC(2026, 11, 15, 18, 30, 0));
  });

  it('handles half-hour boundary when UTC date differs from local date', () => {
    const refUtc = Date.UTC(2026, 11, 16, 19, 0, 0);
    expect(getStartOfDayUtc(refUtc, 'Asia/Kolkata')).toBe(Date.UTC(2026, 11, 16, 18, 30, 0));
  });

  it('handles DST transitions accurately', () => {
    const dstDayRef = Date.UTC(2026, 2, 8, 18, 0, 0);
    expect(getStartOfDayUtc(dstDayRef, 'America/Los_Angeles')).toBe(Date.UTC(2026, 2, 8, 8, 0, 0));

    const postDstRef = Date.UTC(2026, 2, 9, 18, 0, 0);
    expect(getStartOfDayUtc(postDstRef, 'America/Los_Angeles')).toBe(Date.UTC(2026, 2, 9, 7, 0, 0));
  });

  it('builds today vs yesterday matching elapsed windows', () => {
    const nowUtc = Date.UTC(2026, 11, 16, 10, 0, 0);
    const windows = getDateRangeWindow('today', 'Asia/Dubai', nowUtc);

    expect(windows.current.fromUtc).toBe(Date.UTC(2026, 11, 15, 20, 0, 0));
    expect(windows.current.toUtc).toBe(nowUtc);
    expect(windows.previous.fromUtc).toBe(Date.UTC(2026, 11, 14, 20, 0, 0));
    expect(windows.previous.toUtc - windows.previous.fromUtc).toBe(
      windows.current.toUtc - windows.current.fromUtc,
    );
  });

  it('builds last24h and last7d comparison windows', () => {
    const nowUtc = Date.UTC(2026, 11, 16, 10, 0, 0);
    const dayMs = 86_400_000;

    const last24h = getDateRangeWindow('last24h', 'UTC', nowUtc);
    expect(last24h.current).toEqual({ fromUtc: nowUtc - dayMs, toUtc: nowUtc });
    expect(last24h.previous).toEqual({ fromUtc: nowUtc - 2 * dayMs, toUtc: nowUtc - dayMs });

    const last7d = getDateRangeWindow('last7d', 'UTC', nowUtc);
    expect(last7d.current).toEqual({ fromUtc: nowUtc - 7 * dayMs, toUtc: nowUtc });
    expect(last7d.previous).toEqual({ fromUtc: nowUtc - 14 * dayMs, toUtc: nowUtc - 7 * dayMs });
  });
});
