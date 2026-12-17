import {
  activeOf,
  localDayKey,
  USUAL_WINDOW_DAYS,
  wholeKcal,
  type DailyEnergy,
} from '@/domain/entities/energy';
import type { Gender, UserProfile } from '@/domain/entities/profile';
import { rateDay, type DayRating } from '@/domain/usecases/dayRating';
import { activeGoal, type Goal } from '@/domain/usecases/goalProjection';

const MS_PER_DAY = 86_400_000;

/** Energy in a kilo of body fat, to turn kilos to lose into a daily deficit. */
export const KCAL_PER_KG_FAT = 7700;
/** A modest excess, so a gain is mostly muscle rather than fat. */
export const GAIN_SURPLUS_KCAL = 250;
/** Used when the user set neither a goal date nor a percentage. */
export const DEFAULT_DEFICIT_PCT = 20;
/** Below this a deficit is lost in the noise of the estimates. */
export const MIN_DEFICIT_PCT = 5;
/** Beyond this share of the usual burn, a deficit costs muscle and is hard to sustain. */
export const MAX_DEFICIT_PCT = 25;
/** Percentages offered for the user to fix. */
export const DEFICIT_CHOICES = [10, 15, 20, 25] as const;

/** Usual safe minimum intake without medical supervision. */
export function minimumIntakeKcal(gender: Gender): number {
  return gender === 'MALE' ? 1500 : 1200;
}

/**
 * The least the daily target can be: never under the basal rate, nor under the
 * safe minimum for whoever's basal rate is lower than that.
 */
export function intakeFloorKcal(gender: Gender, basalKcal: number): number {
  return Math.max(minimumIntakeKcal(gender), basalKcal);
}

export type GoalDirection = 'LOSE' | 'GAIN' | 'MAINTAIN';

/**
 * Which way the goal asks to move from the current trend value.
 *
 * Within a tenth of a unit counts as reached, matching the goal projection.
 */
export function goalDirection(goal: Goal | null, current: number | null): GoalDirection {
  if (!goal || current == null) return 'MAINTAIN';
  const remaining = goal.target - current;
  if (Math.abs(remaining) < 0.1) return 'MAINTAIN';
  return remaining < 0 ? 'LOSE' : 'GAIN';
}

/**
 * Kilos of fat between now and the goal.
 *
 * A body-fat goal is converted assuming lean mass stays put, which is what a
 * well-run deficit aims for: weight × (current − target) / (100 − target).
 */
export function fatToLoseKg(goal: Goal, current: number, weightKg: number): number | null {
  if (goal.metric === 'weightKg') return current - goal.target;
  if (goal.metric === 'bodyFatPct' && goal.target < 100) {
    return (weightKg * (current - goal.target)) / (100 - goal.target);
  }
  return null;
}

/** Mean active calories over the last finished days that reported activity. */
export function usualActiveKcal(
  energy: readonly DailyEnergy[],
  now: number = Date.now(),
  windowDays: number = USUAL_WINDOW_DAYS
): number | null {
  const today = localDayKey(now);
  const since = localDayKey(now - windowDays * MS_PER_DAY);
  const values = energy
    .filter((entry) => entry.day < today && entry.day >= since)
    .map(activeOf)
    .filter((value): value is number => value != null);

  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/**
 * Highest deficit under the cap that still keeps a usual day at or above the floor.
 *
 * With the basal rate as the floor, the deficit can only come out of activity:
 * someone who barely moves has little room, and more movement makes more room.
 */
export function maxSafeDeficitPct(usualBurnKcal: number, floorKcal: number): number {
  if (!(usualBurnKcal > 0)) return 0;
  const byFloor = (1 - floorKcal / usualBurnKcal) * 100;
  return Math.max(0, Math.min(MAX_DEFICIT_PCT, byFloor));
}

function daysBetween(fromDay: string, toDay: string): number {
  const from = new Date(`${fromDay}T12:00:00`).getTime();
  const to = new Date(`${toDay}T12:00:00`).getTime();
  return Math.round((to - from) / MS_PER_DAY);
}

function addDays(day: string, days: number): string {
  return localDayKey(new Date(`${day}T12:00:00`).getTime() + days * MS_PER_DAY);
}

/** `FIXED`: the user chose it. `FROM_DATE`: what the goal date needs. `DEFAULT`: neither was set. */
export type DeficitSource = 'FIXED' | 'FROM_DATE' | 'DEFAULT';

export interface DeficitPlan {
  /** Applied percentage of the usual burn. */
  pct: number;
  /** Applied daily deficit, the same all day whatever the activity. */
  kcal: number;
  source: DeficitSource;
  usualBurnKcal: number;
  /** The least a day's target can be; a usual day never ends below it. */
  floorKcal: number;
  /** Whether that floor is the basal rate, rather than the safe minimum. */
  floorIsBasal: boolean;
  maxSafePct: number;
  /** What the goal date asks for, before any limit; null without a date. */
  requiredPct: number | null;
  /** The wanted percentage was lowered to the safe maximum. */
  limited: boolean;
  /** Kilos of fat a week at the applied deficit. */
  kgPerWeek: number;
  /** Projected arrival at the applied deficit; null when there is nothing to project. */
  etaDay: string | null;
}

/**
 * The daily deficit, set from the usual burn rather than the day's.
 *
 * A share of the day's own burn would grow with every walk, so moving more
 * would hardly raise the target; from the usual burn it stays fixed through
 * the day, and each extra kcal burned is one more to eat.
 */
export function planDeficit(input: {
  basalKcal: number;
  usualBurnKcal: number;
  gender: Gender;
  fixedPct: number | null;
  goalDate: string | null;
  kgToLose: number | null;
  today: string;
}): DeficitPlan {
  const { usualBurnKcal, kgToLose, today } = input;
  const floorKcal = intakeFloorKcal(input.gender, input.basalKcal);
  const maxSafePct = maxSafeDeficitPct(usualBurnKcal, floorKcal);

  let requiredPct: number | null = null;
  if (input.goalDate && kgToLose != null && kgToLose > 0 && usualBurnKcal > 0) {
    const days = Math.max(1, daysBetween(today, input.goalDate));
    requiredPct = ((kgToLose * KCAL_PER_KG_FAT) / days / usualBurnKcal) * 100;
  }

  let wanted: number;
  let source: DeficitSource;
  if (input.fixedPct != null) {
    wanted = input.fixedPct;
    source = 'FIXED';
  } else if (requiredPct != null) {
    wanted = Math.max(MIN_DEFICIT_PCT, requiredPct);
    source = 'FROM_DATE';
  } else {
    wanted = DEFAULT_DEFICIT_PCT;
    source = 'DEFAULT';
  }

  const pct = Math.min(wanted, maxSafePct);
  const kcal = wholeKcal((usualBurnKcal * pct) / 100);
  const kgPerWeek = (kcal * 7) / KCAL_PER_KG_FAT;
  const etaDay =
    kgToLose != null && kgToLose > 0 && kcal > 0
      ? addDays(today, Math.ceil((kgToLose * KCAL_PER_KG_FAT) / kcal))
      : null;

  return {
    pct,
    kcal,
    source,
    usualBurnKcal,
    floorKcal,
    floorIsBasal: input.basalKcal >= minimumIntakeKcal(input.gender),
    maxSafePct,
    requiredPct,
    limited: wanted > maxSafePct + 0.01,
    kgPerWeek,
    etaDay,
  };
}

export type GoalSettings = Pick<
  UserProfile,
  'goalWeightKg' | 'goalBodyFatPct' | 'goalDate' | 'deficitPct' | 'gender'
>;

/** Where the user stands today, from the measurement trends and the watch. */
export interface PlanInputs {
  today: string;
  basalKcal: number | null;
  /** Basal plus the usual activity: what a normal day burns. */
  usualBurnKcal: number | null;
  currentWeightKg: number | null;
  currentBodyFatPct: number | null;
}

export interface ResolvedPlan {
  goal: Goal | null;
  direction: GoalDirection;
  kgToLose: number | null;
  /** Only for a goal that asks to lose. */
  deficit: DeficitPlan | null;
}

/** Turns the goal settings (saved or still being edited) into the plan they imply. */
export function resolvePlan(settings: GoalSettings, inputs: PlanInputs): ResolvedPlan {
  const goal = activeGoal(settings);
  const current =
    goal?.metric === 'weightKg'
      ? inputs.currentWeightKg
      : goal?.metric === 'bodyFatPct'
        ? inputs.currentBodyFatPct
        : null;
  const direction = goalDirection(goal, current);

  const kgToLose =
    goal && direction === 'LOSE' && current != null && inputs.currentWeightKg != null
      ? fatToLoseKg(goal, current, inputs.currentWeightKg)
      : null;

  const deficit =
    direction === 'LOSE' && inputs.usualBurnKcal != null && inputs.basalKcal != null
      ? planDeficit({
          basalKcal: inputs.basalKcal,
          usualBurnKcal: inputs.usualBurnKcal,
          gender: settings.gender,
          fixedPct: settings.deficitPct,
          goalDate: settings.goalDate,
          kgToLose,
          today: inputs.today,
        })
      : null;

  return { goal, direction, kgToLose, deficit };
}

/**
 * Where the activity part of the goal came from.
 *
 * `MEASURED`: the watch's figure for that day, today's so far included.
 * `USUAL`: the recent average, only for a day the watch reported nothing.
 * `NONE`: no activity data at all, so only the basal rate.
 */
export type ActivitySource = 'MEASURED' | 'USUAL' | 'NONE';

export interface CalorieBudget {
  basalKcal: number;
  activeKcal: number;
  activitySource: ActivitySource;
  /** Recent daily average, shown next to today's figure for reference. */
  usualActiveKcal: number | null;
  /** Negative for a deficit, positive for a surplus, zero to maintain. */
  adjustmentKcal: number;
  direction: GoalDirection;
  deficit: DeficitPlan | null;
  targetKcal: number;
  /** Set when the target was raised to the floor, the lowest it ever goes. */
  minimumKcal: number | null;
  /** Whether that floor is the basal rate, rather than the safe minimum. */
  floorIsBasal: boolean;
  /** Basal plus activity: what the day has burned, so far when it is today. */
  burnedKcal: number;
  eatenKcal: number;
  /** Negative once the target is passed. */
  remainingKcal: number;
  rating: DayRating | null;
}

/**
 * Calories to eat on a given day: what the body burns that day, minus the plan's deficit.
 *
 * The burn is the basal rate plus that day's activity as the watch reports it,
 * and the deficit is fixed. The target never drops under the basal rate, so it
 * sits there until activity covers the deficit; from then on every kcal of
 * activity is one more to eat.
 */
export function calorieBudget(input: {
  basalKcal: number;
  entry: DailyEnergy | undefined;
  usualActiveKcal: number | null;
  plan: ResolvedPlan;
  gender: Gender;
  eatenKcal: number;
}): CalorieBudget {
  const basalKcal = wholeKcal(input.basalKcal);
  const eatenKcal = wholeKcal(input.eatenKcal);
  const measured = input.entry ? activeOf(input.entry) : null;
  const usual = input.usualActiveKcal == null ? null : wholeKcal(input.usualActiveKcal);

  let activeKcal = 0;
  let activitySource: ActivitySource = 'NONE';
  if (measured != null) {
    activeKcal = wholeKcal(measured);
    activitySource = 'MEASURED';
  } else if (usual != null) {
    activeKcal = usual;
    activitySource = 'USUAL';
  }

  const { direction, deficit } = input.plan;
  const burned = basalKcal + activeKcal;
  let adjustmentKcal = 0;
  if (direction === 'LOSE' && deficit) adjustmentKcal = -deficit.kcal;
  else if (direction === 'GAIN') adjustmentKcal = GAIN_SURPLUS_KCAL;

  const raw = burned + adjustmentKcal;
  const floor = intakeFloorKcal(input.gender, basalKcal);
  const raised = raw < floor;
  const targetKcal = raised ? floor : raw;

  return {
    basalKcal,
    activeKcal,
    activitySource,
    usualActiveKcal: usual,
    adjustmentKcal: raised ? floor - burned : adjustmentKcal,
    direction,
    deficit,
    targetKcal,
    minimumKcal: raised ? floor : null,
    floorIsBasal: basalKcal >= minimumIntakeKcal(input.gender),
    burnedKcal: burned,
    eatenKcal,
    remainingKcal: targetKcal - eatenKcal,
    rating: rateDay({ intakeKcal: eatenKcal, burnedKcal: burned, targetKcal }),
  };
}
