import { COMPOSITION_WINDOW_MS, type BodyMeasurement } from '@/domain/entities/measurement';

/** A body composition reading as Samsung Health keeps it: what Health Connect never gets. */
export interface WatchComposition {
  recordedAt: number;
  skeletalMuscleKg: number | null;
  bodyWaterKg: number | null;
}

/** Values for a stored measurement's empty fields; null leaves a field as it is. */
export interface CompositionFill {
  measurementId: string;
  skeletalMuscleKg: number | null;
  bodyWaterKg: number | null;
}

/**
 * The watch's muscle and water for the stored measurements that lack them.
 *
 * Samsung Health shares weight and fat with Health Connect but not these two,
 * so each reading goes to the measurement taken at the same moment: closest
 * pairs first, one reading per measurement. A measurement that already has
 * both still claims its reading, so the reading cannot land on a neighbour.
 * Only empty fields are filled, which keeps anything typed by hand, and a
 * reading with no measurement is skipped: its weight reaches Health Connect on
 * its own, and adding it here would count it twice.
 */
export function watchCompositionFills(
  measurements: readonly BodyMeasurement[],
  readings: readonly WatchComposition[]
): CompositionFill[] {
  const pairs: { measurement: BodyMeasurement; reading: WatchComposition; delta: number }[] = [];
  for (const measurement of measurements) {
    for (const reading of readings) {
      const delta = Math.abs(reading.recordedAt - measurement.recordedAt);
      if (delta <= COMPOSITION_WINDOW_MS) pairs.push({ measurement, reading, delta });
    }
  }
  pairs.sort((a, b) => a.delta - b.delta);

  const matched = new Set<BodyMeasurement>();
  const used = new Set<WatchComposition>();
  const fills: CompositionFill[] = [];
  for (const { measurement, reading } of pairs) {
    if (matched.has(measurement) || used.has(reading)) continue;
    matched.add(measurement);
    used.add(reading);

    const fill: CompositionFill = {
      measurementId: measurement.measurementId,
      skeletalMuscleKg: measurement.skeletalMuscleKg == null ? reading.skeletalMuscleKg : null,
      bodyWaterKg: measurement.bodyWaterKg == null ? reading.bodyWaterKg : null,
    };
    if (fill.skeletalMuscleKg != null || fill.bodyWaterKg != null) fills.push(fill);
  }
  return fills;
}
