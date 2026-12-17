import { localDayKey, localDayNumber, wholeKcal } from '@/domain/entities/energy';
import type { BodyMeasurement } from '@/domain/entities/measurement';
import { KCAL_PER_KG_FAT } from '@/domain/usecases/calorieBudget';
import type { DaySummary } from '@/domain/usecases/dailyBalance';
import { MAINTENANCE_BAND } from '@/domain/usecases/dayRating';
import { averageByDay } from '@/domain/usecases/ema';
import { fitLine, MIN_WEIGH_IN_DAYS, MIN_WEIGH_IN_SPAN_DAYS } from '@/domain/usecases/linearFit';

const MS_PER_DAY = 86_400_000;

/** Finished days looked back on: enough for the weight trend to show through the daily swings of water. */
export const OBSERVED_WINDOW_DAYS = 28;
/** Days with food logged needed within those. */
export const MIN_LOGGED_DAYS = 14;
/**
 * A day logged below this share of what was burned is taken as meals left out
 * rather than as a fast: counting it would pull maintenance down.
 */
export const INCOMPLETE_DAY_SHARE = 0.5;

/** Two-sided 95 % quantiles of Student's t by degrees of freedom; the window allows at most 27. */
const T_95 = [
  12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16,
  2.145, 2.131, 2.12, 2.11, 2.101, 2.093, 2.086, 2.08, 2.074, 2.069, 2.064, 2.06, 2.056, 2.052,
  2.048, 2.045, 2.042,
];

/**
 * How the app's estimate fares against the weight's range.
 *
 * `UNDER` and `OVER`: below or above the range. `FITS`: inside a range no wider
 * than the maintenance band. `UNCLEAR`: inside a range still too wide to tell.
 */
export type EstimateCheck = 'FITS' | 'UNDER' | 'OVER' | 'UNCLEAR';

/** How much there is to go on, so the screen can say what is missing. */
export interface ObservedMaintenanceData {
  /** Days with food logged that count. */
  loggedDays: number;
  /** Days with food logged below `INCOMPLETE_DAY_SHARE` of what was burned. */
  skippedDays: number;
  /** Days with at least one weigh-in, from the first counted day on. */
  weighInDays: number;
  /** Days between the first and the last of them. */
  weighInSpanDays: number;
}

export type ObservedMaintenance =
  | (ObservedMaintenanceData & {
      status: 'READY';
      /** Maintenance going by the weight: `intakeKcal + fromStoresKcal`. */
      kcal: number;
      /** 95 % range from how far the weigh-ins stray from the trend; meals left unlogged are not in it. */
      lowKcal: number;
      highKcal: number;
      /** Mean intake on the counted days. */
      intakeKcal: number;
      /** Calories a day the body drew from its stores; negative when it stored them. */
      fromStoresKcal: number;
      /** The app's own estimate of the burn on the same days, to compare with. */
      estimatedKcal: number | null;
      /** Null without an estimate to check. */
      estimateCheck: EstimateCheck | null;
      /** Weight trend over the period, in kg per week; negative is a loss. */
      weeklyChangeKg: number;
    })
  | (ObservedMaintenanceData & { status: 'NEEDS_DATA' });

function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function checkEstimate(kcal: number, marginKcal: number, estimatedKcal: number): EstimateCheck {
  if (estimatedKcal < kcal - marginKcal) return 'UNDER';
  if (estimatedKcal > kcal + marginKcal) return 'OVER';
  return marginKcal <= kcal * MAINTENANCE_BAND ? 'FITS' : 'UNCLEAR';
}

/**
 * Maintenance as the weight shows it, to set against the formulas' estimate.
 *
 * Mean intake over the last finished days plus what the body drew from its
 * stores, at 7,700 kcal per kilo the weight went down: if the weight held, it
 * is simply what was eaten. It is only as good as the food log, and in the
 * first weeks of a diet it comes out high, because what goes first is mostly
 * water.
 */
export function observedMaintenance(
  days: readonly DaySummary[],
  measurements: readonly BodyMeasurement[],
  today: string
): ObservedMaintenance {
  const since = localDayKey(
    new Date(`${today}T12:00:00`).getTime() - OBSERVED_WINDOW_DAYS * MS_PER_DAY
  );
  const logged = days.filter((day) => day.day >= since && day.day < today && day.intakeKcal > 0);
  const counted = logged.filter(
    (day) => day.burnedKcal == null || day.intakeKcal >= day.burnedKcal * INCOMPLETE_DAY_SHARE
  );

  // The weight has to change over the same days the food was logged on.
  const firstDay = counted.map((day) => day.day).sort()[0] ?? since;
  const from = new Date(`${firstDay}T00:00:00`).getTime();
  const until = new Date(`${today}T23:59:59.999`).getTime();
  const weighIns = averageByDay(
    measurements
      .filter((measurement) => measurement.recordedAt >= from && measurement.recordedAt <= until)
      .map((measurement) => ({ t: measurement.recordedAt, value: measurement.weightKg }))
  ).map((point) => ({ day: localDayNumber(point.t), value: point.value }));

  const data: ObservedMaintenanceData = {
    loggedDays: counted.length,
    skippedDays: logged.length - counted.length,
    weighInDays: weighIns.length,
    weighInSpanDays:
      weighIns.length > 0 ? weighIns[weighIns.length - 1].day - weighIns[0].day : 0,
  };
  const fit = fitLine(weighIns);
  if (
    fit?.standardError == null ||
    data.loggedDays < MIN_LOGGED_DAYS ||
    data.weighInDays < MIN_WEIGH_IN_DAYS ||
    data.weighInSpanDays < MIN_WEIGH_IN_SPAN_DAYS
  ) {
    return { ...data, status: 'NEEDS_DATA' };
  }

  const slope = fit.slope;
  const standardError = fit.standardError;
  const intakeKcal = wholeKcal(mean(counted.map((day) => day.intakeKcal)));
  const fromStoresKcal = wholeKcal(-slope * KCAL_PER_KG_FAT);
  const kcal = intakeKcal + fromStoresKcal;
  const t = T_95[Math.min(weighIns.length - 3, T_95.length - 1)];
  const marginKcal = wholeKcal(t * standardError * KCAL_PER_KG_FAT);
  const burned = counted.flatMap((day) => (day.burnedKcal != null ? [day.burnedKcal] : []));
  const estimatedKcal = burned.length > 0 ? wholeKcal(mean(burned)) : null;
  return {
    ...data,
    status: 'READY',
    kcal,
    lowKcal: kcal - marginKcal,
    highKcal: kcal + marginKcal,
    intakeKcal,
    fromStoresKcal,
    estimatedKcal,
    estimateCheck: estimatedKcal != null ? checkEstimate(kcal, marginKcal, estimatedKcal) : null,
    weeklyChangeKg: slope * 7,
  };
}
