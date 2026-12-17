import type { CustomFood, CustomFoodDraft } from '@/domain/entities/customFood';
import type { DashboardLayout } from '@/domain/entities/dashboardLayout';
import type { DailyEnergy } from '@/domain/entities/energy';
import type { FoodLog, FoodLogDraft } from '@/domain/entities/foodLog';
import type {
  BodyMeasurement,
  ImportedMeasurement,
  MeasurementDraft,
} from '@/domain/entities/measurement';
import type { ProfileDraft, UserProfile } from '@/domain/entities/profile';
import type { CompositionFill } from '@/domain/health/watchComposition';

export interface ProfileRepository {
  getActive(): Promise<UserProfile | null>;
  create(draft: ProfileDraft): Promise<UserProfile>;
  update(profileId: string, draft: ProfileDraft): Promise<UserProfile>;
  setDashboardLayout(profileId: string, layout: DashboardLayout): Promise<void>;
  deleteAll(): Promise<void>;
}

export interface MeasurementRepository {
  listByProfile(profileId: string): Promise<BodyMeasurement[]>;
  getById(measurementId: string): Promise<BodyMeasurement | null>;
  create(profileId: string, draft: MeasurementDraft): Promise<BodyMeasurement>;
  update(measurementId: string, draft: MeasurementDraft): Promise<BodyMeasurement>;
  remove(measurementId: string): Promise<void>;
  /** Upserts readings keyed by their Health Connect record id. Returns how many were applied. */
  importFromHealthConnect(
    profileId: string,
    readings: readonly ImportedMeasurement[]
  ): Promise<number>;
  /** Writes each fill into fields that are still empty. Returns how many measurements changed. */
  fillComposition(fills: readonly CompositionFill[]): Promise<number>;
}

export interface MaintenanceRepository {
  /** Wipes measurements, food and energy but keeps the profile, its goals and the saved foods. */
  clearHistory(profileId: string): Promise<void>;
  /** Wipes everything, profile included, returning the app to onboarding. */
  clearEverything(): Promise<void>;
}

export interface EnergyLogRepository {
  listByProfile(profileId: string, sinceDay: string): Promise<DailyEnergy[]>;
  upsertMany(profileId: string, entries: readonly DailyEnergy[]): Promise<void>;
}

export interface FoodLogRepository {
  /** Entries from `dayStart` up to, not including, `dayEnd`; the range may span many days. */
  listByDay(profileId: string, dayStart: number, dayEnd: number): Promise<FoodLog[]>;
  getById(logId: string): Promise<FoodLog | null>;
  create(profileId: string, draft: FoodLogDraft): Promise<FoodLog>;
  update(logId: string, draft: FoodLogDraft): Promise<FoodLog>;
  remove(logId: string): Promise<void>;
}

export interface CustomFoodRepository {
  /** Sorted by name. */
  listByProfile(profileId: string): Promise<CustomFood[]>;
  getById(foodId: string): Promise<CustomFood | null>;
  create(profileId: string, draft: CustomFoodDraft): Promise<CustomFood>;
  update(foodId: string, draft: CustomFoodDraft): Promise<CustomFood>;
  remove(foodId: string): Promise<void>;
}
