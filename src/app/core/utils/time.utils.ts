export type DateRangePreset = 'today' | 'last24h' | 'last7d';

export interface TimeWindow {
  fromUtc: number;
  toUtc: number;
}

export interface ComparisonTimeWindows {
  current: TimeWindow;
  previous: TimeWindow;
}

const MS_PER_DAY = 86_400_000;

interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

/** Extracts calendar and clock components for a UTC timestamp in an IANA timezone. */
function getZonedParts(utcMs: number, timeZone: string): ZonedParts {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });

  const parts = formatter.formatToParts(new Date(utcMs));
  const valueOf = (type: Intl.DateTimeFormatPartTypes): number =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);

  return {
    year: valueOf('year'),
    month: valueOf('month'),
    day: valueOf('day'),
    hour: valueOf('hour') % 24,
    minute: valueOf('minute'),
    second: valueOf('second'),
  };
}

/** Computes the UTC offset in milliseconds for a timezone at the given instant. */
function getOffsetMs(utcMs: number, timeZone: string): number {
  const p = getZonedParts(utcMs, timeZone);
  const zonedAsUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  const roundedUtc = Math.floor(utcMs / 1000) * 1000;
  return zonedAsUtc - roundedUtc;
}

/** Converts a local calendar date in an IANA timezone to its UTC midnight epoch millis. */
function zonedDateToUtcMidnight(
  year: number,
  month: number,
  day: number,
  timeZone: string,
): number {
  const naiveMidnight = Date.UTC(year, month - 1, day, 0, 0, 0);
  const firstGuess = naiveMidnight - getOffsetMs(naiveMidnight, timeZone);
  return naiveMidnight - getOffsetMs(firstGuess, timeZone);
}

/** Returns UTC epoch millis for midnight of the reference instant's local day. */
export function getStartOfDayUtc(referenceUtcMs: number, timeZone: string): number {
  const { year, month, day } = getZonedParts(referenceUtcMs, timeZone);
  return zonedDateToUtcMidnight(year, month, day, timeZone);
}

/** Builds current and matching comparison UTC windows for the given preset and timezone. */
export function getDateRangeWindow(
  preset: DateRangePreset,
  timeZone: string,
  nowMs = Date.now(),
): ComparisonTimeWindows {
  if (preset === 'last24h') {
    return {
      current: { fromUtc: nowMs - MS_PER_DAY, toUtc: nowMs },
      previous: { fromUtc: nowMs - 2 * MS_PER_DAY, toUtc: nowMs - MS_PER_DAY },
    };
  }

  if (preset === 'last7d') {
    const sevenDays = 7 * MS_PER_DAY;
    return {
      current: { fromUtc: nowMs - sevenDays, toUtc: nowMs },
      previous: { fromUtc: nowMs - 2 * sevenDays, toUtc: nowMs - sevenDays },
    };
  }

  const todayStart = getStartOfDayUtc(nowMs, timeZone);
  const elapsed = Math.max(0, nowMs - todayStart);
  const prevRef = getZonedParts(todayStart - 43_200_000, timeZone);
  const yesterdayStart = zonedDateToUtcMidnight(prevRef.year, prevRef.month, prevRef.day, timeZone);

  return {
    current: { fromUtc: todayStart, toUtc: nowMs },
    previous: { fromUtc: yesterdayStart, toUtc: yesterdayStart + elapsed },
  };
}
