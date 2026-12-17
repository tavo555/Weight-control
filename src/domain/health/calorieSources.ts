import { activeOf } from '@/domain/entities/energy';

export type CalorieKind = 'ACTIVE' | 'TOTAL';

/** One calorie record as Health Connect hands it over. */
export interface CalorieSample {
  kind: CalorieKind;
  startMs: number;
  endMs: number;
  kcal: number;
  origin: string | null;
}

/** What one app wrote for a day. */
export interface AppCalories {
  /** Package name; empty when the record did not say. */
  origin: string;
  /** Inside the day only: a record that crosses midnight counts in proportion. */
  activeKcal: number;
  totalKcal: number;
  records: number;
  lastEndMs: number | null;
}

/** The day's figures as Health Connect de-duplicates them, which is what the import stores. */
export interface DayCalories {
  activeKcal: number | null;
  totalKcal: number | null;
  basalKcal: number | null;
}

export type ActivitySource = 'WATCH' | 'ACTIVE' | 'TOTAL_MINUS_BASAL';

/** Apps by what they wrote for the day, the largest active figure first. */
export function caloriesByApp(
  samples: readonly CalorieSample[],
  dayStartMs: number,
  dayEndMs: number
): AppCalories[] {
  const apps = new Map<string, AppCalories>();
  for (const sample of samples) {
    const share = shareInside(sample, dayStartMs, dayEndMs);
    if (share === 0) continue;

    const origin = sample.origin ?? '';
    const app = apps.get(origin) ?? {
      origin,
      activeKcal: 0,
      totalKcal: 0,
      records: 0,
      lastEndMs: null,
    };
    if (sample.kind === 'ACTIVE') app.activeKcal += sample.kcal * share;
    else app.totalKcal += sample.kcal * share;
    app.records += 1;
    app.lastEndMs = Math.max(app.lastEndMs ?? 0, Math.min(sample.endMs, dayEndMs));
    apps.set(origin, app);
  }
  return [...apps.values()].sort(
    (a, b) => b.activeKcal - a.activeKcal || b.totalKcal - a.totalKcal
  );
}

/**
 * The activity the app takes for the day, and which of the figures it came from.
 * Samsung Health's own active figure, when there is one, replaces Health
 * Connect's just as it does on import.
 */
export function activityFrom(
  day: DayCalories,
  watchActiveKcal: number | null = null
): { kcal: number; source: ActivitySource } | null {
  const figures = watchActiveKcal == null ? day : { ...day, activeKcal: watchActiveKcal };
  const kcal = activeOf({ day: '', steps: null, intakeKcal: null, ...figures });
  if (kcal == null) return null;
  // Same order as `activeOf`: active calories when there are any, else the difference.
  const fromActive =
    (figures.activeKcal ?? 0) > 0 ||
    figures.totalKcal == null ||
    figures.basalKcal == null ||
    figures.totalKcal < figures.basalKcal;
  if (!fromActive) return { kcal, source: 'TOTAL_MINUS_BASAL' };
  return { kcal, source: watchActiveKcal == null ? 'ACTIVE' : 'WATCH' };
}

function shareInside({ startMs, endMs }: CalorieSample, dayStartMs: number, dayEndMs: number) {
  if (endMs <= startMs) return startMs >= dayStartMs && startMs < dayEndMs ? 1 : 0;
  const inside = Math.min(endMs, dayEndMs) - Math.max(startMs, dayStartMs);
  return inside > 0 ? inside / (endMs - startMs) : 0;
}
