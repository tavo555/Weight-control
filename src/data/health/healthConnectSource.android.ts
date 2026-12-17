import {
  aggregateGroupByPeriod,
  aggregateRecord,
  getGrantedPermissions,
  getSdkStatus,
  initialize,
  openHealthConnectSettings,
  readRecords,
  requestPermission,
  SdkAvailabilityStatus,
  type AggregateResultRecordType,
  type AggregationGroupResult,
  type Permission,
  type ReadRecordsResult,
  type RecordResult,
  type RecordType,
} from 'react-native-health-connect';

import { debugLog } from '@/data/debugLog';
import { localDayKey, type DailyEnergy } from '@/domain/entities/energy';
import { COMPOSITION_WINDOW_MS, type ImportedMeasurement } from '@/domain/entities/measurement';
import {
  caloriesByApp,
  type CalorieKind,
  type CalorieSample,
} from '@/domain/health/calorieSources';
import {
  type HealthAvailability,
  type HealthDataSource,
  type HealthRecordKind,
  type HealthSnapshot,
} from '@/domain/health/ports';
import { mergeDaySteps, type StepSample } from '@/domain/health/stepPriority';

const KIND_BY_RECORD: Record<string, HealthRecordKind> = {
  Weight: 'WEIGHT',
  BodyFat: 'BODY_FAT',
  BodyWaterMass: 'BODY_WATER',
  BoneMass: 'BONE_MASS',
  LeanBodyMass: 'LEAN_MASS',
  TotalCaloriesBurned: 'ENERGY_TOTAL',
  ActiveCaloriesBurned: 'ENERGY_ACTIVE',
  BasalMetabolicRate: 'BASAL_RATE',
  Steps: 'STEPS',
  Nutrition: 'NUTRITION',
};

const READ_RECORD_TYPES = Object.keys(KIND_BY_RECORD) as RecordType[];

const REQUESTED_PERMISSIONS: Permission[] = READ_RECORD_TYPES.map((recordType) => ({
  accessType: 'read',
  recordType,
}));

function toKinds(permissions: { recordType?: string }[]): HealthRecordKind[] {
  const kinds = new Set<HealthRecordKind>();
  for (const permission of permissions) {
    const kind = permission.recordType ? KIND_BY_RECORD[permission.recordType] : undefined;
    if (kind) kinds.add(kind);
  }
  return [...kinds];
}

function msOf(value: string): number {
  return new Date(value).getTime();
}

/** Health Connect's largest page; a week of minute-by-minute steps fits in a few. */
const PAGE_SIZE = 5000;
/** A guard against a page token that never runs out. */
const MAX_PAGES = 40;

/**
 * How long after measuring a record can still turn up: the watch hands its
 * measurements to the phone once they connect, which can be hours later.
 */
const LATE_MEASUREMENT_MS = 2 * 86_400_000;

function toStepSample(record: RecordResult<'Steps'>): StepSample {
  return {
    startMs: msOf(record.startTime),
    endMs: msOf(record.endTime),
    count: record.count,
    origin: record.metadata?.dataOrigin ?? null,
    deviceType: record.metadata?.device?.type ?? null,
    deviceModel: record.metadata?.device?.model ?? null,
  };
}

function toCalorieSample(
  kind: CalorieKind,
  record: RecordResult<'ActiveCaloriesBurned'> | RecordResult<'TotalCaloriesBurned'>
): CalorieSample {
  return {
    kind,
    startMs: msOf(record.startTime),
    endMs: msOf(record.endTime),
    kcal: record.energy.inKilocalories,
    origin: record.metadata?.dataOrigin ?? null,
  };
}

/** Local midnights from the day of `fromMs` through the day of `untilMs`. */
function localDayStarts(fromMs: number, untilMs: number): number[] {
  const day = new Date(fromMs);
  day.setHours(0, 0, 0, 0);
  const starts: number[] = [];
  while (day.getTime() <= untilMs) {
    starts.push(day.getTime());
    day.setDate(day.getDate() + 1);
  }
  return starts;
}

function nextLocalMidnight(dayStart: number): number {
  const day = new Date(dayStart);
  day.setDate(day.getDate() + 1);
  return day.getTime();
}

/**
 * Below this share of true lean mass, a `LeanBodyMass` record is not lean mass.
 * Skeletal muscle is typically around half of body weight's lean portion, so the
 * gap is wide and the test is not a close call.
 */
const LEAN_MASS_MISLABEL_RATIO = 0.9;

/**
 * Recovers skeletal muscle from a mislabelled record.
 *
 * Health Connect has no skeletal muscle type, so a scale that measures it has
 * nowhere standard to put it and may publish it as `LeanBodyMass`. True lean mass
 * is exactly weight minus fat; anything well under that is muscle wearing the
 * wrong label, and storing it as lean mass would understate the user's build.
 */
function inferSkeletalMuscle(
  weightKg: number,
  fatMassKg: number | null,
  reportedLeanKg: number | null
): number | null {
  if (reportedLeanKg == null || fatMassKg == null) return null;

  const trueLeanKg = weightKg - fatMassKg;
  if (!(trueLeanKg > 0)) return null;

  return reportedLeanKg < trueLeanKg * LEAN_MASS_MISLABEL_RATIO ? reportedLeanKg : null;
}

/** Daily accumulator keyed by local calendar day. */
type EnergyDraft = {
  totalKcal: number | null;
  activeKcal: number | null;
  basalKcal: number | null;
  steps: number | null;
  intakeKcal: number | null;
};

function emptyDraft(): EnergyDraft {
  return { totalKcal: null, activeKcal: null, basalKcal: null, steps: null, intakeKcal: null };
}

export function createHealthConnectSource(): HealthDataSource {
  let initialized = false;

  async function ensureInitialized(): Promise<boolean> {
    if (initialized) return true;
    const status = await getSdkStatus();
    if (status !== SdkAvailabilityStatus.SDK_AVAILABLE) return false;
    initialized = await initialize();
    return initialized;
  }

  /** Never throws: a record type the user did not grant simply yields nothing. */
  async function readSafely<T extends RecordType>(
    recordType: T,
    startTime: string,
    endTime: string
  ): Promise<ReadRecordsResult<T>['records']> {
    try {
      const result = await readRecords(recordType, {
        timeRangeFilter: { operator: 'between', startTime, endTime },
      });
      return result.records;
    } catch {
      return [];
    }
  }

  /** Every page of a record type, or null if any page fails: a partial read would undercount. */
  async function readAll<T extends RecordType>(
    recordType: T,
    startTime: string,
    endTime: string
  ): Promise<RecordResult<T>[] | null> {
    const records: RecordResult<T>[] = [];
    let pageToken: string | undefined;
    try {
      for (let page = 0; page < MAX_PAGES; page += 1) {
        const result = await readRecords(recordType, {
          timeRangeFilter: { operator: 'between', startTime, endTime },
          pageSize: PAGE_SIZE,
          ...(pageToken ? { pageToken } : {}),
        });
        records.push(...result.records);
        if (!result.pageToken) break;
        pageToken = result.pageToken;
      }
      return records;
    } catch {
      return null;
    }
  }

  /**
   * Daily totals through Health Connect's own aggregation.
   *
   * Summing raw records would double-count: the phone and the watch both write
   * calories for the same minutes. Aggregation applies Health Connect's
   * data-origin priority and returns one de-duplicated figure per day. Steps
   * are merged from the raw records instead, so the watch comes first.
   */
  async function aggregateDaily<T extends AggregateResultRecordType>(
    recordType: T,
    startTime: string,
    endTime: string
  ): Promise<AggregationGroupResult<T>[]> {
    try {
      return await aggregateGroupByPeriod({
        recordType,
        timeRangeFilter: { operator: 'between', startTime, endTime },
        timeRangeSlicer: { period: 'DAYS', length: 1 },
      });
    } catch {
      return [];
    }
  }

  return {
    async checkAvailability(): Promise<HealthAvailability> {
      try {
        const status = await getSdkStatus();
        if (status === SdkAvailabilityStatus.SDK_AVAILABLE) return 'AVAILABLE';
        if (status === SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) {
          return 'UPDATE_REQUIRED';
        }
        return 'UNAVAILABLE';
      } catch {
        return 'UNAVAILABLE';
      }
    },

    async getGrantedKinds() {
      if (!(await ensureInitialized())) return [];
      return toKinds(await getGrantedPermissions());
    },

    async requestAccess() {
      if (!(await ensureInitialized())) return [];
      return toKinds(await requestPermission(REQUESTED_PERMISSIONS));
    },

    async read(since: number, until: number): Promise<HealthSnapshot> {
      if (!(await ensureInitialized())) {
        return { measurements: [], energy: [], received: [] };
      }

      const startTime = new Date(since).toISOString();
      const endTime = new Date(until).toISOString();
      // Daily slices start at the window's start, in local time. From midnight
      // they match calendar days, and the last one is today so far; from any
      // other hour every "day" straddles two dates and today has no slice.
      const firstMidnight = new Date(since);
      firstMidnight.setHours(0, 0, 0, 0);
      const dailyStart = firstMidnight.toISOString();

      const [
        weights,
        fats,
        waters,
        bones,
        leans,
        totals,
        actives,
        basals,
        steps,
        nutrition,
        stepRecords,
      ] = await Promise.all([
        readSafely('Weight', startTime, endTime),
        readSafely('BodyFat', startTime, endTime),
        readSafely('BodyWaterMass', startTime, endTime),
        readSafely('BoneMass', startTime, endTime),
        readSafely('LeanBodyMass', startTime, endTime),
        aggregateDaily('TotalCaloriesBurned', dailyStart, endTime),
        aggregateDaily('ActiveCaloriesBurned', dailyStart, endTime),
        aggregateDaily('BasalMetabolicRate', dailyStart, endTime),
        aggregateDaily('Steps', dailyStart, endTime),
        aggregateDaily('Nutrition', dailyStart, endTime),
        readAll('Steps', dailyStart, endTime),
      ]);

      const received: HealthRecordKind[] = [];
      const note = (kind: HealthRecordKind, rows: unknown[]) => {
        if (rows.length > 0) received.push(kind);
      };
      note('WEIGHT', weights);
      note('BODY_FAT', fats);
      note('BODY_WATER', waters);
      note('BONE_MASS', bones);
      note('LEAN_MASS', leans);
      note('ENERGY_TOTAL', totals);
      note('ENERGY_ACTIVE', actives);
      note('BASAL_RATE', basals);
      note('STEPS', stepRecords?.length ? stepRecords : steps);
      note('NUTRITION', nutrition);

      // Weight anchors each measurement: our schema requires it, and the watch
      // writes the rest of the composition alongside it.
      const measurements: ImportedMeasurement[] = [];
      for (const weight of weights) {
        const externalId = weight.metadata?.id;
        if (!externalId) continue;

        const recordedAt = msOf(weight.time);
        const weightKg = weight.weight.inKilograms;
        if (!(weightKg > 0)) continue;

        const nearest = <T extends { time: string }>(rows: T[]): T | null => {
          let best: T | null = null;
          let bestDelta = Number.POSITIVE_INFINITY;
          for (const row of rows) {
            const delta = Math.abs(msOf(row.time) - recordedAt);
            if (delta <= COMPOSITION_WINDOW_MS && delta < bestDelta) {
              best = row;
              bestDelta = delta;
            }
          }
          return best;
        };

        const bodyFatPct = nearest(fats)?.percentage ?? null;
        const reportedLeanKg = nearest(leans)?.mass.inKilograms ?? null;

        // Fat mass is not its own record type, so derive it from whichever of
        // the percentage or the reported lean mass came through.
        let fatMassKg: number | null = null;
        if (bodyFatPct != null) fatMassKg = weightKg * (bodyFatPct / 100);
        else if (reportedLeanKg != null) fatMassKg = weightKg - reportedLeanKg;

        measurements.push({
          recordedAt,
          weightKg,
          fatMassKg,
          bodyFatPct,
          skeletalMuscleKg: inferSkeletalMuscle(weightKg, fatMassKg, reportedLeanKg),
          bodyWaterKg: nearest(waters)?.mass.inKilograms ?? null,
          boneMassKg: nearest(bones)?.mass.inKilograms ?? null,
          notes: null,
          externalId,
        });
      }

      const days = new Map<string, EnergyDraft>();
      const draftFor = (day: string) => {
        const existing = days.get(day);
        if (existing) return existing;
        const created = emptyDraft();
        days.set(day, created);
        return created;
      };

      // Each group is already one de-duplicated total for its day, so these are
      // assignments rather than accumulations.
      for (const group of totals) {
        draftFor(localDayKey(msOf(group.startTime))).totalKcal =
          group.result.ENERGY_TOTAL.inKilocalories;
      }
      for (const group of actives) {
        draftFor(localDayKey(msOf(group.startTime))).activeKcal =
          group.result.ACTIVE_CALORIES_TOTAL.inKilocalories;
      }
      for (const group of basals) {
        draftFor(localDayKey(msOf(group.startTime))).basalKcal =
          group.result.BASAL_CALORIES_TOTAL.inKilocalories;
      }
      // Health Connect's figure stays only for a day the raw records do not cover.
      for (const group of steps) {
        draftFor(localDayKey(msOf(group.startTime))).steps = group.result.COUNT_TOTAL;
      }
      if (stepRecords) {
        const samples = stepRecords.map(toStepSample);
        for (const dayStart of localDayStarts(firstMidnight.getTime(), until)) {
          const merged = mergeDaySteps(samples, dayStart, nextLocalMidnight(dayStart));
          if (merged.total > 0) draftFor(localDayKey(dayStart)).steps = merged.total;
        }
      }
      for (const group of nutrition) {
        draftFor(localDayKey(msOf(group.startTime))).intakeKcal =
          group.result.ENERGY_TOTAL.inKilocalories;
      }

      const energy: DailyEnergy[] = [...days.entries()].map(([day, draft]) => ({
        day,
        ...draft,
      }));

      if (__DEV__) {
        const recent = [...energy].sort((a, b) => a.day.localeCompare(b.day)).slice(-3);
        debugLog('health-connect', 'energía por día (últimos 3)', { received, recent });
        // Which records make up today's active calories, without holding up the import.
        const todayStart = new Date(until);
        todayStart.setHours(0, 0, 0, 0);
        void readAll('ActiveCaloriesBurned', todayStart.toISOString(), endTime).then((records) =>
          debugLog(
            'health-connect',
            'calorías activas de hoy, registro por registro',
            records?.map((record) => toCalorieSample('ACTIVE', record))
          )
        );
      }

      return { measurements, energy, received };
    },

    async hasNewMeasurements(since: number) {
      if (!(await ensureInitialized())) return false;

      const now = Date.now();
      const startTime = new Date(now - LATE_MEASUREMENT_MS).toISOString();
      const endTime = new Date(now).toISOString();
      const records = (
        await Promise.all([
          readSafely('Weight', startTime, endTime),
          readSafely('BodyFat', startTime, endTime),
          readSafely('BodyWaterMass', startTime, endTime),
          readSafely('BoneMass', startTime, endTime),
          readSafely('LeanBodyMass', startTime, endTime),
        ])
      ).flat();
      // When Health Connect got each record, not when it was measured.
      return records.some((record) => {
        const writtenAt = record.metadata?.lastModifiedTime;
        return writtenAt != null && msOf(writtenAt) > since;
      });
    },

    async checkSteps(dayStart: number, dayEnd: number) {
      if (!(await ensureInitialized())) return null;

      const startTime = new Date(dayStart).toISOString();
      const endTime = new Date(dayEnd).toISOString();
      const [records, overall] = await Promise.all([
        readAll('Steps', startTime, endTime),
        aggregateRecord({
          recordType: 'Steps',
          timeRangeFilter: { operator: 'between', startTime, endTime },
        }).catch(() => null),
      ]);
      if (!records) return null;

      return {
        merged: mergeDaySteps(records.map(toStepSample), dayStart, dayEnd),
        healthConnectTotal: overall?.COUNT_TOTAL ?? null,
        healthConnectOrigins: overall?.dataOrigins ?? [],
      };
    },

    async checkCalories(dayStart: number, dayEnd: number) {
      if (!(await ensureInitialized())) return null;

      const startTime = new Date(dayStart).toISOString();
      const endTime = new Date(dayEnd).toISOString();
      const range = { operator: 'between', startTime, endTime } as const;
      // Health Connect's own totals for the day, the figures the import stores.
      const [actives, totals, active, total, basal] = await Promise.all([
        readAll('ActiveCaloriesBurned', startTime, endTime),
        readAll('TotalCaloriesBurned', startTime, endTime),
        aggregateRecord({ recordType: 'ActiveCaloriesBurned', timeRangeFilter: range }).catch(
          () => null
        ),
        aggregateRecord({ recordType: 'TotalCaloriesBurned', timeRangeFilter: range }).catch(
          () => null
        ),
        aggregateRecord({ recordType: 'BasalMetabolicRate', timeRangeFilter: range }).catch(
          () => null
        ),
      ]);
      if (!actives && !totals) return null;

      const samples = [
        ...(actives ?? []).map((record) => toCalorieSample('ACTIVE', record)),
        ...(totals ?? []).map((record) => toCalorieSample('TOTAL', record)),
      ];
      const check = {
        byApp: caloriesByApp(samples, dayStart, dayEnd),
        activeKcal: active?.ACTIVE_CALORIES_TOTAL.inKilocalories ?? null,
        totalKcal: total?.ENERGY_TOTAL.inKilocalories ?? null,
        basalKcal: basal?.BASAL_CALORIES_TOTAL.inKilocalories ?? null,
        activeOrigins: active?.dataOrigins ?? [],
      };
      debugLog('health-connect', `calorías por app del ${localDayKey(dayStart)}`, check);
      return check;
    },

    openSettings() {
      openHealthConnectSettings();
    },
  };
}
