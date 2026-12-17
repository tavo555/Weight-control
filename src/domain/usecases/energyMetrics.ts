import type { Gender } from '@/domain/entities/profile';

export type BmrMethod = 'KATCH_MCARDLE' | 'MIFFLIN_ST_JEOR';

export interface BasalMetabolicRate {
  kcal: number;
  method: BmrMethod;
}

export const BMR_METHOD_LABELS: Record<BmrMethod, string> = {
  KATCH_MCARDLE: 'Katch-McArdle',
  MIFFLIN_ST_JEOR: 'Mifflin-St Jeor',
};

/**
 * Katch-McArdle: BMR = 370 + 21.6 × masa magra.
 *
 * Preferred whenever lean mass is known, because it uses the measured value
 * instead of inferring body composition from height and weight.
 */
export function katchMcArdleBmr(leanMassKg: number): number | null {
  if (!(leanMassKg > 0)) return null;
  return 370 + 21.6 * leanMassKg;
}

/**
 * Mifflin-St Jeor, the usual fallback when body composition is unknown.
 *
 * The sex constant is +5 for men and −161 for women; `OTHER` uses the midpoint
 * since the equation has no third variant.
 */
export function mifflinStJeorBmr(
  weightKg: number,
  heightCm: number,
  ageYears: number,
  gender: Gender
): number | null {
  if (!(weightKg > 0) || !(heightCm > 0) || !(ageYears > 0)) return null;

  const sexConstant = gender === 'MALE' ? 5 : gender === 'FEMALE' ? -161 : -78;
  return 10 * weightKg + 6.25 * heightCm - 5 * ageYears + sexConstant;
}

export function basalMetabolicRate(input: {
  leanMassKg: number | null;
  weightKg: number;
  heightCm: number;
  ageYears: number | null;
  gender: Gender;
}): BasalMetabolicRate | null {
  if (input.leanMassKg != null) {
    const kcal = katchMcArdleBmr(input.leanMassKg);
    if (kcal != null) return { kcal, method: 'KATCH_MCARDLE' };
  }

  if (input.ageYears == null) return null;
  const kcal = mifflinStJeorBmr(input.weightKg, input.heightCm, input.ageYears, input.gender);
  return kcal == null ? null : { kcal, method: 'MIFFLIN_ST_JEOR' };
}

export interface WeightRange {
  minKg: number;
  maxKg: number;
}

/** Weight span that keeps BMI inside the 18.5–24.9 band for a given height. */
export function healthyWeightRange(heightCm: number): WeightRange | null {
  if (!(heightCm > 0)) return null;
  const heightM = heightCm / 100;
  const squared = heightM * heightM;
  return { minKg: 18.5 * squared, maxKg: 24.9 * squared };
}