import {
  activeOf,
  localDayKey,
  totalFromParts,
  USUAL_WINDOW_DAYS,
  wholeKcal,
  type DailyEnergy,
} from '@/domain/entities/energy';
import type { FoodLog } from '@/domain/entities/foodLog';
import { leanMassOf, type BodyMeasurement } from '@/domain/entities/measurement';
import { ageInYears, type Gender, type UserProfile } from '@/domain/entities/profile';
import { calorieBudget, type ResolvedPlan } from '@/domain/usecases/calorieBudget';
import { rateDay, type DayRating } from '@/domain/usecases/dayRating';
import { basalMetabolicRate } from '@/domain/usecases/energyMetrics';

/** Why a day carries no rating, so the tag can say so instead of guessing. */
export type UnratedReason = 'NO_FOOD' | 'NO_EXPENDITURE';

/**
 * How the day's expenditure was obtained, most trustworthy first.
 *
 * `BMR_ACTIVE`: basal rate from the user's own latest measurement plus the
 * watch's active calories. `WATCH`: the watch total, when activity cannot be
 * separated out. `USUAL`: the recent average, when the watch sent nothing.
 */
export type ExpenditureSource = 'BMR_ACTIVE' | 'WATCH' | 'USUAL';

const MS_PER_DAY = 86_400_000;

/** Basal rate in effect on a given day, or null when there is nothing to base it on. */
export type BmrLookup = (day: string) => number | null;

/** The plan every day's target comes from: the same one the food screen uses. */
export interface DayPlan {
  plan: ResolvedPlan;
  gender: Gender;
  usualActiveKcal: number | null;
}

export interface DaySummary {
  /** `YYYY-MM-DD` in local time. */
  day: string;
  intakeKcal: number;
  /** What the day is compared against; null when there is nothing to compare with. */
  burnedKcal: number | null;
  burnedSource: ExpenditureSource | null;
  /** Parts of `burnedKcal` when it is basal plus activity, for showing the sum. */
  basalKcal: number | null;
  activeKcal: number | null;
  /** The day's calorie target; null without a basal rate and a plan to build it from. */
  targetKcal: number | null;
  /** Step count imported for the day, when the watch reported one. */
  steps: number | null;
  /** Intake minus expenditure: negative is a deficit. */
  balanceKcal: number | null;
  rating: DayRating | null;
  unratedReason: UnratedReason | null;
  /** Today: still being filled in, so its rating moves with every meal and every walk. */
  inProgress: boolean;
}

/**
 * Basal rate for each day, from the latest measurement taken up to that day.
 *
 * Using the newest measurement for every day would quietly re-rate the past as
 * the user loses weight; each day keeps the basal rate it actually had. Days
 * before the first measurement borrow the first one, the closest available.
 */
export function createBmrLookup(
  measurements: readonly BodyMeasurement[],
  profile: UserProfile | null
): BmrLookup {
  if (!profile || measurements.length === 0) return () => null;

  const ordered = [...measurements].sort((a, b) => a.recordedAt - b.recordedAt);
  const cache = new Map<string, number | null>();

  return (day) => {
    const cached = cache.get(day);
    if (cached !== undefined) return cached;

    const endOfDay = new Date(`${day}T23:59:59`).getTime();
    let chosen = ordered[0];
    for (const measurement of ordered) {
      if (measurement.recordedAt > endOfDay) break;
      chosen = measurement;
    }

    const bmr = basalMetabolicRate({
      leanMassKg: leanMassOf(chosen),
      weightKg: chosen.weightKg,
      heightCm: profile.heightCm,
      ageYears: ageInYears(profile.dateOfBirth, endOfDay),
      gender: profile.gender,
    });
    const value = bmr?.kcal ?? null;
    cache.set(day, value);
    return value;
  };
}

interface Expenditure {
  kcal: number;
  source: Exclude<ExpenditureSource, 'USUAL'>;
  basalKcal: number | null;
  activeKcal: number | null;
}

/** Measured expenditure for one day: basal plus activity when possible, the watch total otherwise. */
function measuredExpenditure(entry: DailyEnergy | undefined, bmr: number | null): Expenditure | null {
  if (!entry) return null;

  const active = activeOf(entry);
  if (bmr != null && active != null) {
    const basalKcal = wholeKcal(bmr);
    const activeKcal = wholeKcal(active);
    return { kcal: basalKcal + activeKcal, source: 'BMR_ACTIVE', basalKcal, activeKcal };
  }

  const total = totalFromParts(entry);
  if (total != null && total > 0) {
    return { kcal: wholeKcal(total), source: 'WATCH', basalKcal: null, activeKcal: null };
  }
  return null;
}

/**
 * Mean expenditure over the last finished days that have data.
 *
 * Today is excluded because its activity is still partial and would drag the
 * average down.
 */
export function usualExpenditure(
  energy: readonly DailyEnergy[],
  bmrForDay: BmrLookup,
  now: number = Date.now(),
  windowDays: number = USUAL_WINDOW_DAYS
): number | null {
  const today = localDayKey(now);
  const since = localDayKey(now - windowDays * MS_PER_DAY);

  const values = energy
    .filter((entry) => entry.day < today && entry.day >= since)
    .map((entry) => measuredExpenditure(entry, bmrForDay(entry.day))?.kcal ?? null)
    .filter((value): value is number => value != null && value > 0);

  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

interface DayFigures {
  burnedKcal: number;
  source: ExpenditureSource;
  basalKcal: number | null;
  activeKcal: number | null;
  targetKcal: number | null;
}

/**
 * Burn and target for one day.
 *
 * With a basal rate and a plan this is exactly the food screen's budget for
 * that day. Without them there is no target, only the watch's total or the
 * recent average to compare with.
 */
function dayFigures(
  entry: DailyEnergy | undefined,
  bmr: number | null,
  dayPlan: DayPlan | null,
  intakeKcal: number,
  usual: number | null
): DayFigures | null {
  if (bmr != null && dayPlan) {
    const budget = calorieBudget({
      basalKcal: bmr,
      entry,
      usualActiveKcal: dayPlan.usualActiveKcal,
      plan: dayPlan.plan,
      gender: dayPlan.gender,
      eatenKcal: intakeKcal,
    });
    return {
      burnedKcal: budget.burnedKcal,
      source: budget.activitySource === 'USUAL' ? 'USUAL' : 'BMR_ACTIVE',
      basalKcal: budget.basalKcal,
      activeKcal: budget.activeKcal,
      targetKcal: budget.targetKcal,
    };
  }

  const measured = measuredExpenditure(entry, bmr);
  if (measured) {
    return {
      burnedKcal: measured.kcal,
      source: measured.source,
      basalKcal: measured.basalKcal,
      activeKcal: measured.activeKcal,
      targetKcal: null,
    };
  }
  if (usual != null) {
    return {
      burnedKcal: wholeKcal(usual),
      source: 'USUAL',
      basalKcal: null,
      activeKcal: null,
      targetKcal: null,
    };
  }
  return null;
}

/**
 * One summary per day with food logged in the app, newest first, plus today.
 *
 * The whole day is rated, never a single meal, and the same way the food screen
 * rates it. Today is rated against what the watch has counted so far, so its
 * colour can still improve with a walk.
 */
export function summarizeDays(
  logs: readonly FoodLog[],
  energy: readonly DailyEnergy[],
  bmrForDay: BmrLookup,
  now: number = Date.now(),
  dayPlan: DayPlan | null = null
): DaySummary[] {
  const today = localDayKey(now);

  const intakeByDay = new Map<string, number>();
  for (const log of logs) {
    const day = localDayKey(log.timestamp);
    intakeByDay.set(day, (intakeByDay.get(day) ?? 0) + wholeKcal(log.calories));
  }

  const energyByDay = new Map(energy.map((entry) => [entry.day, entry]));
  const days = new Set<string>([...intakeByDay.keys(), ...energyByDay.keys()]);
  const usual = usualExpenditure(energy, bmrForDay, now);

  const summaries: DaySummary[] = [];
  for (const day of days) {
    if (day > today) continue;

    // Only food logged in the app counts: imported nutrition surfaced days the
    // user never logged anything on.
    const intake = intakeByDay.get(day) ?? 0;
    // A past day with no food logged is not part of the food history; only today
    // stays, since it is still being filled in.
    if (intake === 0 && day !== today) continue;

    const entry = energyByDay.get(day);
    const figures = dayFigures(entry, bmrForDay(day), dayPlan, intake, usual);
    const burned = figures != null && figures.burnedKcal > 0 ? figures.burnedKcal : null;
    const rating =
      burned != null
        ? rateDay({ intakeKcal: intake, burnedKcal: burned, targetKcal: figures?.targetKcal ?? burned })
        : null;

    summaries.push({
      day,
      intakeKcal: intake,
      burnedKcal: burned,
      burnedSource: burned != null ? (figures?.source ?? null) : null,
      basalKcal: figures?.basalKcal ?? null,
      activeKcal: figures?.activeKcal ?? null,
      targetKcal: figures?.targetKcal ?? null,
      steps: entry?.steps ?? null,
      balanceKcal: burned != null && intake > 0 ? intake - burned : null,
      rating,
      unratedReason: intake === 0 ? 'NO_FOOD' : rating == null ? 'NO_EXPENDITURE' : null,
      inProgress: day === today,
    });
  }

  return summaries.sort((a, b) => (a.day < b.day ? 1 : -1));
}
