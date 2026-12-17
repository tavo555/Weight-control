/**
 * One day of energy data, as reported by the watch through Health Connect.
 *
 * `totalKcal` is the measured total expenditure, which makes an activity-level
 * multiplier unnecessary: there is nothing left to estimate.
 */
export interface DailyEnergy {
  /** ISO-8601 calendar date in local time, `YYYY-MM-DD`. */
  day: string;
  totalKcal: number | null;
  activeKcal: number | null;
  basalKcal: number | null;
  steps: number | null;
  intakeKcal: number | null;
}

/** `YYYY-MM-DD` in the device's local time, the key used by `energy_logs`. */
export function localDayKey(timestamp: number): string {
  const date = new Date(timestamp);
  const pad = (value: number) => value.toString().padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Days since the epoch for the local date, so the hour of a reading does not matter. */
export function localDayNumber(timestamp: number): number {
  const date = new Date(timestamp);
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
}

/**
 * Calories without their decimals, the way the watch shows them: 508.9 is 508.
 *
 * Every figure is cut before it is added up, so the parts on screen always sum
 * to the total next to them. The nudge keeps float noise, a sum that lands on
 * 1749.9999999999998, from costing a whole calorie.
 */
export function wholeKcal(kcal: number): number {
  return Math.trunc(kcal + Math.sign(kcal) * 1e-9) || 0;
}

export function totalFromParts(entry: DailyEnergy): number | null {
  if (entry.totalKcal != null) return entry.totalKcal;
  if (entry.basalKcal != null && entry.activeKcal != null) {
    return entry.basalKcal + entry.activeKcal;
  }
  return null;
}

/** How far back the usual activity and expenditure look. */
export const USUAL_WINDOW_DAYS = 14;

/**
 * Active calories for the day, reading them directly or deriving them from the total.
 *
 * Health Connect reports 0, not nothing, for a day without active-calorie
 * records, and Samsung Health skips them on some days. A zero is only trusted
 * when the total does not show any activity either.
 */
export function activeOf(entry: DailyEnergy): number | null {
  if (entry.activeKcal != null && entry.activeKcal > 0) return entry.activeKcal;
  if (entry.totalKcal != null && entry.basalKcal != null && entry.totalKcal >= entry.basalKcal) {
    return entry.totalKcal - entry.basalKcal;
  }
  return entry.activeKcal === 0 ? 0 : null;
}