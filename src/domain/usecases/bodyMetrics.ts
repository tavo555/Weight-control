import { fatMassOf, leanMassOf, type BodyMeasurement } from '@/domain/entities/measurement';

export type BmiCategory = 'UNDERWEIGHT' | 'NORMAL' | 'OVERWEIGHT' | 'OBESE';

export const BMI_CATEGORY_LABELS: Record<BmiCategory, string> = {
  UNDERWEIGHT: 'Bajo peso',
  NORMAL: 'Peso normal',
  OVERWEIGHT: 'Sobrepeso',
  OBESE: 'Obesidad',
};

/**
 * Always derived from the current weight and the height on the profile, so it
 * cannot drift out of sync the way a stored copy would.
 */
export function bodyMassIndex(weightKg: number, heightCm: number): number | null {
  if (!(weightKg > 0) || !(heightCm > 0)) return null;
  const heightM = heightCm / 100;
  return weightKg / (heightM * heightM);
}

export function bmiCategory(bmi: number): BmiCategory {
  if (bmi < 18.5) return 'UNDERWEIGHT';
  if (bmi < 25) return 'NORMAL';
  if (bmi < 30) return 'OVERWEIGHT';
  return 'OBESE';
}

export function muscleToFatRatio(measurement: BodyMeasurement): number | null {
  const fat = fatMassOf(measurement);
  if (fat == null || fat <= 0 || measurement.skeletalMuscleKg == null) return null;
  return measurement.skeletalMuscleKg / fat;
}

/**
 * Water as a share of lean mass. Lean tissue is normally 70–76 % water, so a
 * reading far outside that band usually means a bad impedance measurement
 * (cold hands, recent shower, dehydration) rather than a real change.
 */
export function hydrationRatio(measurement: BodyMeasurement): number | null {
  const lean = leanMassOf(measurement);
  if (lean == null || lean <= 0 || measurement.bodyWaterKg == null) return null;
  return measurement.bodyWaterKg / lean;
}

export function isHydrationPlausible(ratio: number): boolean {
  return ratio >= 0.65 && ratio <= 0.8;
}

export interface Composition {
  weightKg: number;
  fatKg: number;
  leanKg: number;
  fatShare: number;
  leanShare: number;
  /** Reported separately: body water is contained within lean mass, not added to it. */
  muscleKg: number | null;
  waterKg: number | null;
  boneKg: number | null;
}

/**
 * Splits weight into the only two parts that actually sum to it. Muscle and water
 * are returned alongside rather than as slices, because bioimpedance water sits
 * mostly inside muscle and adding all four would double-count it.
 */
export function composition(measurement: BodyMeasurement): Composition | null {
  const fatKg = fatMassOf(measurement);
  const leanKg = leanMassOf(measurement);
  if (fatKg == null || leanKg == null || !(measurement.weightKg > 0)) return null;

  return {
    weightKg: measurement.weightKg,
    fatKg,
    leanKg,
    fatShare: fatKg / measurement.weightKg,
    leanShare: leanKg / measurement.weightKg,
    muscleKg: measurement.skeletalMuscleKg,
    waterKg: measurement.bodyWaterKg,
    boneKg: measurement.boneMassKg,
  };
}
