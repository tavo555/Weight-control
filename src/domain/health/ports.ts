import type { DailyEnergy } from '@/domain/entities/energy';
import type { ImportedMeasurement } from '@/domain/entities/measurement';
import type { AppCalories, DayCalories } from '@/domain/health/calorieSources';
import type { DaySteps } from '@/domain/health/stepPriority';
import type { DailyActivity } from '@/domain/health/watchActivity';
import type { WatchComposition } from '@/domain/health/watchComposition';

export type HealthAvailability =
  /** Not an Android device, or Health Connect is not installed. */
  | 'UNAVAILABLE'
  | 'UPDATE_REQUIRED'
  | 'AVAILABLE';

/**
 * The record kinds this app reads. Note there is no skeletal muscle entry:
 * Health Connect has no such record type, so the watch's figure comes from
 * Samsung Health directly.
 */
export type HealthRecordKind =
  | 'WEIGHT'
  | 'BODY_FAT'
  | 'BODY_WATER'
  | 'BONE_MASS'
  | 'LEAN_MASS'
  | 'ENERGY_TOTAL'
  | 'ENERGY_ACTIVE'
  | 'BASAL_RATE'
  | 'STEPS'
  | 'NUTRITION';

export const HEALTH_RECORD_LABELS: Record<HealthRecordKind, string> = {
  WEIGHT: 'Peso',
  BODY_FAT: 'Grasa corporal',
  BODY_WATER: 'Agua corporal',
  BONE_MASS: 'Masa ósea',
  LEAN_MASS: 'Masa magra',
  ENERGY_TOTAL: 'Calorías totales',
  ENERGY_ACTIVE: 'Calorías activas',
  BASAL_RATE: 'Metabolismo basal',
  STEPS: 'Pasos',
  NUTRITION: 'Nutrición',
};

export interface HealthSnapshot {
  measurements: ImportedMeasurement[];
  energy: DailyEnergy[];
  /** Kinds that actually returned rows, so the UI can show what really arrived. */
  received: HealthRecordKind[];
}

/** A day's steps as each app wrote them, to explain a total that looks wrong. */
export interface StepsCheck {
  /** What the app uses: the sources merged in priority order. */
  merged: DaySteps;
  /** Health Connect's own de-duplicated figure, following its app priority. */
  healthConnectTotal: number | null;
  /** Packages Health Connect counted for that figure. */
  healthConnectOrigins: string[];
}

/** A day's calories as each app wrote them, next to the figures the app imports. */
export interface CaloriesCheck extends DayCalories {
  byApp: AppCalories[];
  /** Packages Health Connect counted for the active figure. */
  activeOrigins: string[];
}

export interface HealthDataSource {
  checkAvailability(): Promise<HealthAvailability>;
  getGrantedKinds(): Promise<HealthRecordKind[]>;
  requestAccess(): Promise<HealthRecordKind[]>;
  read(since: number, until: number): Promise<HealthSnapshot>;
  /**
   * Whether a body composition record reached Health Connect after `since`, even
   * one measured earlier: an import that started then could not have seen it.
   */
  hasNewMeasurements(since: number): Promise<boolean>;
  /** Null when the step records cannot be read. */
  checkSteps(dayStart: number, dayEnd: number): Promise<StepsCheck | null>;
  /** Null when neither kind of calorie record can be read. */
  checkCalories(dayStart: number, dayEnd: number): Promise<CaloriesCheck | null>;
  openSettings(): void;
}

export const EMPTY_SNAPSHOT: HealthSnapshot = { measurements: [], energy: [], received: [] };

export type ActivityAccess = 'GRANTED' | 'NOT_GRANTED' | 'UNAVAILABLE';

/** Why Samsung Health cannot be read, one case per thing the user can do about it. */
export type ActivityProblem =
  /** This build does not include Samsung's SDK. */
  | 'NOT_LINKED'
  /** Samsung Health is missing, outdated, disabled or was never set up. */
  | 'PLATFORM'
  /** Samsung Health refused the app, as it does with its developer mode off. */
  | 'AUTHORIZATION'
  | 'OTHER';

export interface ActivityStatus {
  /** Whether the day's activity can be read. */
  access: ActivityAccess;
  /** Whether body composition can be read too: a permission of its own in Samsung Health. */
  bodyComposition: boolean;
  problem: ActivityProblem | null;
  /** Samsung Health's own message, when it gave one. */
  detail: string | null;
}

/**
 * What the watch measures, read from Samsung Health itself rather than through
 * Health Connect: the whole day's activity, and the muscle and water of each
 * body composition measurement.
 */
export interface ActivityDataSource {
  status(): Promise<ActivityStatus>;
  requestAccess(): Promise<ActivityStatus>;
  /** Each local day from `since` through `until`; null when Samsung Health cannot be read. */
  readDaily(since: number, until: number): Promise<DailyActivity[] | null>;
  /** Measurements taken from `since` through `until`; null when they cannot be read. */
  readBodyComposition(since: number, until: number): Promise<WatchComposition[] | null>;
}
