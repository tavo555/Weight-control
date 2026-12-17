/**
 * Half-width of the maintenance band, as a share of the day's expenditure.
 *
 * ±10 % is the accuracy basal-rate formulas are judged by, and even the best of
 * them, Mifflin-St Jeor, misses it for about one person in five (Frankenfield
 * 2003, 2005). Watch calories and food labels are less precise still: no wrist
 * device tested came within 20 % (Shcherbina 2017), and labels may understate
 * energy by up to 20 % (21 CFR 101.9(g)(5)). A balance inside the band cannot be
 * told apart from zero.
 */
export const MAINTENANCE_BAND = 0.1;

/**
 * How a day went, judged the same way for today's progress and for past days.
 *
 * `ON_PLAN`: ate no more than the target. Past the target, the day is judged
 * against what was burned: `LIGHT_DEFICIT` is still clearly under it,
 * `MAINTENANCE` is within the band, `SURPLUS` is beyond it.
 */
export type DayRating = 'ON_PLAN' | 'LIGHT_DEFICIT' | 'MAINTENANCE' | 'SURPLUS';

/** Null while nothing has been eaten: there is nothing to rate yet. */
export function rateDay({
  intakeKcal,
  burnedKcal,
  targetKcal,
}: {
  intakeKcal: number;
  burnedKcal: number;
  targetKcal: number;
}): DayRating | null {
  if (intakeKcal <= 0) return null;
  if (intakeKcal <= targetKcal) return 'ON_PLAN';

  const band = burnedKcal * MAINTENANCE_BAND;
  const balance = intakeKcal - burnedKcal;
  if (balance > band) return 'SURPLUS';
  if (balance < -band) return 'LIGHT_DEFICIT';
  return 'MAINTENANCE';
}

/** Intake past which `rateDay` says `SURPLUS`; never below the target, which is always on plan. */
export function surplusFromKcal(burnedKcal: number, targetKcal: number): number {
  return Math.max(targetKcal, burnedKcal * (1 + MAINTENANCE_BAND));
}
