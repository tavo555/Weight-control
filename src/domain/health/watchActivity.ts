import type { DailyEnergy } from '@/domain/entities/energy';

/** A day of activity as Samsung Health itself counts it, which is what the watch shows. */
export interface DailyActivity {
  /** `YYYY-MM-DD` in local time. */
  day: string;
  activeKcal: number | null;
  totalKcal: number | null;
}

/**
 * Samsung Health's active calories over Health Connect's.
 *
 * Samsung Health shares only workout calories with Health Connect, so its own
 * summary is the one place the watch's whole day of activity shows up. A day it
 * has no figure for keeps Health Connect's. The total stays Health Connect's:
 * it is only read against Health Connect's basal figure.
 */
export function withWatchActivity(
  energy: readonly DailyEnergy[],
  activity: readonly DailyActivity[]
): DailyEnergy[] {
  const byDay = new Map(energy.map((entry) => [entry.day, { ...entry }]));
  for (const { day, activeKcal } of activity) {
    if (activeKcal == null) continue;
    const entry = byDay.get(day) ?? {
      day,
      totalKcal: null,
      activeKcal: null,
      basalKcal: null,
      steps: null,
      intakeKcal: null,
    };
    byDay.set(day, { ...entry, activeKcal });
  }
  return [...byDay.values()];
}
