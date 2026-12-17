export type MeasurementSource = 'MANUAL' | 'HEALTH_CONNECT';

export interface BodyMeasurement {
  measurementId: string;
  profileId: string;
  recordedAt: number;
  weightKg: number;
  /** Absolute fat mass as reported by the scale. */
  fatMassKg: number | null;
  /** Fat percentage as reported by the scale; equals `fatMassKg / weightKg * 100`. */
  bodyFatPct: number | null;
  /** Health Connect has no record type for this: it comes from Samsung Health, or by hand. */
  skeletalMuscleKg: number | null;
  bodyWaterKg: number | null;
  boneMassKg: number | null;
  notes: string | null;
  source: MeasurementSource;
  /** Health Connect record id, used to avoid importing the same reading twice. */
  externalId: string | null;
}

export type MeasurementDraft = Omit<
  BodyMeasurement,
  'measurementId' | 'profileId' | 'source' | 'externalId'
>;

/** A reading pulled from Health Connect, keyed by its upstream record id. */
export interface ImportedMeasurement extends MeasurementDraft {
  externalId: string;
}

/**
 * Body composition arrives as separate readings taken at roughly the same
 * moment. Anything within this window of a weight reading is part of the same
 * measurement.
 */
export const COMPOSITION_WINDOW_MS = 10 * 60 * 1000;

/**
 * Everything that can be plotted over time. `leanMassKg` and `bmi` are not
 * columns: they are derived from stored values, so they always agree with them.
 */
export type MetricKey =
  | 'weightKg'
  | 'fatMassKg'
  | 'leanMassKg'
  | 'bodyFatPct'
  | 'skeletalMuscleKg'
  | 'bodyWaterKg'
  | 'bmi';

export interface MetricDefinition {
  key: MetricKey;
  label: string;
  shortLabel: string;
  unit: string;
  /** Decimal places used when rendering a value of this metric. */
  precision: number;
  /** Whether a decreasing trend should be rendered as progress. */
  lowerIsBetter: boolean;
}

export const METRICS: Record<MetricKey, MetricDefinition> = {
  weightKg: {
    key: 'weightKg',
    label: 'Peso',
    shortLabel: 'Peso',
    unit: 'kg',
    precision: 1,
    lowerIsBetter: true,
  },
  fatMassKg: {
    key: 'fatMassKg',
    label: 'Masa grasa',
    shortLabel: 'Grasa kg',
    unit: 'kg',
    precision: 1,
    lowerIsBetter: true,
  },
  leanMassKg: {
    key: 'leanMassKg',
    label: 'Masa magra',
    shortLabel: 'Magra',
    unit: 'kg',
    precision: 1,
    lowerIsBetter: false,
  },
  bodyFatPct: {
    key: 'bodyFatPct',
    label: 'Grasa corporal',
    shortLabel: 'Grasa %',
    unit: '%',
    precision: 1,
    lowerIsBetter: true,
  },
  skeletalMuscleKg: {
    key: 'skeletalMuscleKg',
    label: 'Músculo esquelético',
    shortLabel: 'Músculo',
    unit: 'kg',
    precision: 1,
    lowerIsBetter: false,
  },
  bodyWaterKg: {
    key: 'bodyWaterKg',
    label: 'Agua corporal',
    shortLabel: 'Agua',
    unit: 'kg',
    precision: 1,
    lowerIsBetter: false,
  },
  bmi: {
    key: 'bmi',
    label: 'IMC',
    shortLabel: 'IMC',
    unit: '',
    precision: 1,
    lowerIsBetter: true,
  },
};

export const METRIC_ORDER: MetricKey[] = [
  'weightKg',
  'skeletalMuscleKg',
  'fatMassKg',
  'bodyWaterKg',
  'leanMassKg',
  'bodyFatPct',
  'bmi',
];

/** Fat mass, falling back to the percentage when only that was captured. */
export function fatMassOf(measurement: BodyMeasurement): number | null {
  if (measurement.fatMassKg != null) return measurement.fatMassKg;
  if (measurement.bodyFatPct == null) return null;
  return measurement.weightKg * (measurement.bodyFatPct / 100);
}

/** Everything that is not fat: muscle, water, bone and organs. */
export function leanMassOf(measurement: BodyMeasurement): number | null {
  const fat = fatMassOf(measurement);
  return fat == null ? null : measurement.weightKg - fat;
}

export function bodyFatPctOf(measurement: BodyMeasurement): number | null {
  if (measurement.bodyFatPct != null) return measurement.bodyFatPct;
  if (measurement.fatMassKg == null || !(measurement.weightKg > 0)) return null;
  return (measurement.fatMassKg / measurement.weightKg) * 100;
}

/** BMI needs the height, which lives on the profile rather than the measurement. */
export function metricValue(
  measurement: BodyMeasurement,
  key: MetricKey,
  heightCm: number | null = null
): number | null {
  const value =
    key === 'leanMassKg'
      ? leanMassOf(measurement)
      : key === 'fatMassKg'
        ? fatMassOf(measurement)
        : key === 'bodyFatPct'
          ? bodyFatPctOf(measurement)
          : key === 'bmi'
            ? heightCm != null && heightCm > 0
              ? measurement.weightKg / (heightCm / 100) ** 2
              : null
            : measurement[key];

  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function formatMetric(value: number | null | undefined, key: MetricKey): string {
  if (value == null || !Number.isFinite(value)) return '—';
  return value.toFixed(METRICS[key].precision);
}
