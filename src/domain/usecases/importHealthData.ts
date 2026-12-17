import type {
  ActivityDataSource,
  HealthDataSource,
  HealthRecordKind,
} from '@/domain/health/ports';
import { withWatchActivity } from '@/domain/health/watchActivity';
import { watchCompositionFills } from '@/domain/health/watchComposition';
import type { EnergyLogRepository, MeasurementRepository } from '@/domain/repositories';

const MS_PER_DAY = 86_400_000;

/**
 * How far back the watch's muscle and water are looked for. Body composition is
 * measured a few times a week at most, so a year is still a short read, and it
 * reaches measurements imported long before the app could read Samsung Health.
 */
const COMPOSITION_HISTORY_DAYS = 365;

export interface HealthImportResult {
  measurementsImported: number;
  daysImported: number;
  /** Record kinds that actually returned data, to surface gaps to the user. */
  received: HealthRecordKind[];
  /** Days whose activity came straight from Samsung Health instead of Health Connect. */
  watchDays: number;
  /** Measurements whose muscle or water was filled in from Samsung Health. */
  compositionFilled: number;
}

export interface ImportHealthDataDeps {
  source: HealthDataSource;
  /** Samsung Health's own data, which adds what Health Connect lacks when it can be read. */
  activity?: ActivityDataSource;
  measurements: MeasurementRepository;
  energy: EnergyLogRepository;
}

/**
 * Pulls a window of Health Connect data into SQLite, with the watch's activity,
 * muscle and water from Samsung Health when it can be read.
 *
 * Every write upserts on an upstream key or fills empty fields, so running this
 * repeatedly is safe and a wider window simply re-confirms what is already stored.
 */
export async function importHealthData(
  deps: ImportHealthDataDeps,
  profileId: string,
  sinceDays: number,
  now: number = Date.now()
): Promise<HealthImportResult> {
  const since = now - sinceDays * MS_PER_DAY;
  const compositionSince = now - Math.max(sinceDays, COMPOSITION_HISTORY_DAYS) * MS_PER_DAY;
  // Samsung Health is an improvement on top: failing to read it must not stop the import.
  // It can also take seconds to start up, so a new weigh-in is saved without waiting for it.
  const watchActivity = deps.activity?.readDaily(since, now).catch(() => null) ?? null;
  const watchComposition =
    deps.activity?.readBodyComposition(compositionSince, now).catch(() => null) ?? null;

  const snapshot = await deps.source.read(since, now);
  const measurementsImported = await deps.measurements.importFromHealthConnect(
    profileId,
    snapshot.measurements
  );

  // The calories do wait, so Health Connect's partial figure never shows first.
  const activity = await watchActivity;
  const energy = activity ? withWatchActivity(snapshot.energy, activity) : snapshot.energy;
  await deps.energy.upsertMany(profileId, energy);

  let compositionFilled = 0;
  const composition = await watchComposition;
  if (composition && composition.length > 0) {
    // After the import, so the measurements it just brought in get their share.
    const stored = await deps.measurements.listByProfile(profileId);
    compositionFilled = await deps.measurements.fillComposition(
      watchCompositionFills(stored, composition)
    );
  }

  return {
    measurementsImported,
    daysImported: energy.length,
    received: snapshot.received,
    watchDays: activity?.filter((day) => day.activeKcal != null).length ?? 0,
    compositionFilled,
  };
}
