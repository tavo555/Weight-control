/**
 * Days with a weigh-in a slope needs, and how many days apart the first and the
 * last must be: with fewer, or closer together, it mostly follows the scale's
 * day-to-day swings of water.
 */
export const MIN_WEIGH_IN_DAYS = 4;
export const MIN_WEIGH_IN_SPAN_DAYS = 14;

/** A reading placed on its calendar day, see `localDayNumber`. */
export interface DayValue {
  day: number;
  value: number;
}

export interface LineFit {
  /** Change per day. */
  slope: number;
  /** Standard error of the slope, from how far the points stray from the line; null with only two. */
  standardError: number | null;
}

function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/**
 * Least-squares line through the points, steadier than comparing the first
 * reading with the last: one reading with water to spare barely tilts it.
 * Null unless the points fall on at least two different days.
 */
export function fitLine(points: readonly DayValue[]): LineFit | null {
  if (points.length < 2) return null;

  const meanDay = mean(points.map((point) => point.day));
  const meanValue = mean(points.map((point) => point.value));
  let covariance = 0;
  let variance = 0;
  for (const point of points) {
    covariance += (point.day - meanDay) * (point.value - meanValue);
    variance += (point.day - meanDay) ** 2;
  }
  if (variance === 0) return null;

  const slope = covariance / variance;
  if (points.length < 3) return { slope, standardError: null };
  const residuals = points.reduce(
    (sum, point) => sum + (point.value - meanValue - slope * (point.day - meanDay)) ** 2,
    0
  );
  return { slope, standardError: Math.sqrt(residuals / (points.length - 2) / variance) };
}
