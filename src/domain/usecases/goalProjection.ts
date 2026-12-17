import type { MetricKey } from '@/domain/entities/measurement';
import type { UserProfile } from '@/domain/entities/profile';
import type { MetricSeries } from '@/domain/usecases/metricSeries';

const MS_PER_DAY = 86_400_000;

/** The pace always comes from the last month, whatever range the chart shows, so the date only moves with new weigh-ins. */
export const GOAL_PACE_DAYS = 30;

export interface Goal {
  metric: MetricKey;
  target: number;
}

export type GoalStatus =
  | 'REACHED'
  /** Moving the right way; `etaAt` holds the projected date. */
  | 'ON_TRACK'
  /** Moving the wrong way, so no date can be projected. */
  | 'MOVING_AWAY'
  /** Too flat to extrapolate from. */
  | 'STALLED'
  /** Too few weigh-ins for a pace; `readingDays` and `spanDays` say how many there are. */
  | 'NEEDS_DATA';

export interface GoalProjection {
  goal: Goal;
  current: number;
  remaining: number;
  status: GoalStatus;
  /** Projected arrival date, only when `status` is `ON_TRACK`. */
  etaAt: number | null;
  daysRemaining: number | null;
  /** Days with a reading behind the pace. */
  readingDays: number;
  /** Days between the first of them and the last. */
  spanDays: number;
}

/** Whichever target the user filled in; weight wins if both are set. */
export function activeGoal(
  profile: Pick<UserProfile, 'goalWeightKg' | 'goalBodyFatPct'>
): Goal | null {
  if (profile.goalWeightKg != null) return { metric: 'weightKg', target: profile.goalWeightKg };
  if (profile.goalBodyFatPct != null) {
    return { metric: 'bodyFatPct', target: profile.goalBodyFatPct };
  }
  return null;
}

/**
 * Projects when the goal will be met, extrapolating the series' weekly rate;
 * the goal card builds that series over `GOAL_PACE_DAYS`.
 *
 * Deliberately linear: body composition slows down as you approach a target, so
 * treat the date as a best case rather than a promise.
 */
export function projectGoal(
  goal: Goal,
  series: MetricSeries,
  now: number = Date.now()
): GoalProjection | null {
  const current = series.latestTrend?.value;
  if (current == null) return null;

  const remaining = goal.target - current;
  const base: Omit<GoalProjection, 'status' | 'etaAt' | 'daysRemaining'> = {
    goal,
    current,
    remaining,
    readingDays: series.readingDays,
    spanDays: series.spanDays,
  };

  // Within a tenth of a unit counts as arrived; the scale is not more precise.
  if (Math.abs(remaining) < 0.1) {
    return { ...base, status: 'REACHED', etaAt: null, daysRemaining: null };
  }

  const weeklyRate = series.weeklyRate;
  if (weeklyRate == null) {
    return { ...base, status: 'NEEDS_DATA', etaAt: null, daysRemaining: null };
  }
  if (Math.abs(weeklyRate) < 0.01) {
    return { ...base, status: 'STALLED', etaAt: null, daysRemaining: null };
  }

  if (Math.sign(weeklyRate) !== Math.sign(remaining)) {
    return { ...base, status: 'MOVING_AWAY', etaAt: null, daysRemaining: null };
  }

  const daysRemaining = Math.ceil((remaining / weeklyRate) * 7);
  return {
    ...base,
    status: 'ON_TRACK',
    etaAt: now + daysRemaining * MS_PER_DAY,
    daysRemaining,
  };
}
