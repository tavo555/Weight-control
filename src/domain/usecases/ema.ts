import { localDayNumber } from '@/domain/entities/energy';

export interface SeriesPoint {
  t: number;
  value: number;
}

/** Window, in days, used for the weekly smoothing described in the spec. */
export const DEFAULT_EMA_PERIOD = 7;

/**
 * Smoothing factor alpha = 2 / (N + 1).
 */
export function smoothingFactor(period: number): number {
  if (!Number.isFinite(period) || period < 1) {
    throw new RangeError(`EMA period must be >= 1, received ${period}`);
  }
  return 2 / (period + 1);
}

/**
 * Exponential moving average over days: EMA_t = P_t * alpha + EMA_(t-1) * (1 - alpha),
 * one step per calendar day with alpha = 2 / (N + 1).
 *
 * Days without a reading are filled in on a straight line between the readings
 * around them. Weighing in every few days still averages N days rather than N
 * readings, and two weeks without one read as a steady change: the trend
 * neither stays where it was nor jumps to the new reading.
 *
 * The series is sorted chronologically and seeded with its first sample, so the
 * curve starts on the raw value instead of drifting up from zero.
 */
export function exponentialMovingAverage(
  points: readonly SeriesPoint[],
  period: number = DEFAULT_EMA_PERIOD
): SeriesPoint[] {
  if (points.length === 0) return [];

  const alpha = smoothingFactor(period);
  const ordered = [...points].sort((a, b) => a.t - b.t);

  let previous = ordered[0].value;
  return ordered.map((point, index) => {
    if (index === 0) return { t: point.t, value: previous };
    const before = ordered[index - 1];
    const days = Math.max(1, localDayNumber(point.t) - localDayNumber(before.t));
    for (let day = 1; day <= days; day += 1) {
      const value = before.value + ((point.value - before.value) * day) / days;
      previous = value * alpha + previous * (1 - alpha);
    }
    return { t: point.t, value: previous };
  });
}

/**
 * Collapses same-day samples into their mean before smoothing.
 *
 * The EMA steps in whole days, so two readings taken on the same morning would
 * otherwise each count as a day and advance the trend twice.
 */
export function averageByDay(points: readonly SeriesPoint[]): SeriesPoint[] {
  const buckets = new Map<string, { t: number; sum: number; count: number }>();

  for (const point of points) {
    const date = new Date(point.t);
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.sum += point.value;
      bucket.count += 1;
      bucket.t = Math.max(bucket.t, point.t);
    } else {
      buckets.set(key, { t: point.t, sum: point.value, count: 1 });
    }
  }

  return [...buckets.values()]
    .map((bucket) => ({ t: bucket.t, value: bucket.sum / bucket.count }))
    .sort((a, b) => a.t - b.t);
}
