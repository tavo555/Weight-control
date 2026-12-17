import type { CustomFood } from '@/domain/entities/customFood';
import { parseDashboardLayout } from '@/domain/entities/dashboardLayout';
import type { FoodLog, FoodSourceType, MealType } from '@/domain/entities/foodLog';
import type { BodyMeasurement } from '@/domain/entities/measurement';
import type { Gender, UserProfile } from '@/domain/entities/profile';

export interface ProfileRow {
  profile_id: string;
  google_id: string;
  display_name: string;
  email: string;
  height_cm: number;
  gender: string | null;
  date_of_birth: string;
  created_at: number;
  goal_weight_kg: number | null;
  goal_body_fat_pct: number | null;
  goal_date: string | null;
  deficit_pct: number | null;
  dashboard_layout: string | null;
}

export interface MeasurementRow {
  measurement_id: string;
  profile_id: string;
  recorded_at: number;
  weight_kg: number;
  fat_mass_kg: number | null;
  body_fat_pct: number | null;
  skeletal_muscle_kg: number | null;
  body_water_kg: number | null;
  bone_mass_kg: number | null;
  notes: string | null;
  source: string | null;
  external_id: string | null;
}

export interface FoodLogRow {
  log_id: string;
  profile_id: string;
  timestamp: number;
  meal_type: string | null;
  food_name: string;
  brand: string | null;
  quantity_g: number | null;
  quantity_unit: string | null;
  grams_per_piece: number | null;
  calories: number;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  source_type: string | null;
  external_id: string | null;
  photo_uri: string | null;
  description: string | null;
}

export interface CustomFoodRow {
  food_id: string;
  profile_id: string;
  name: string;
  brand: string | null;
  quantity: number;
  quantity_unit: string;
  grams_per_piece: number | null;
  calories: number;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  created_at: number;
  updated_at: number;
}

const GENDERS: readonly string[] = ['MALE', 'FEMALE', 'OTHER'];
const SOURCE_TYPES: readonly string[] = [
  'MANUAL',
  'OPEN_FOOD_FACTS',
  'AI_VISION',
  'RESTAURANT_API',
  'HEALTH_CONNECT',
];
const MEAL_TYPES: readonly string[] = ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK'];

export function toProfile(row: ProfileRow): UserProfile {
  return {
    profileId: row.profile_id,
    googleId: row.google_id,
    displayName: row.display_name,
    heightCm: row.height_cm,
    gender: GENDERS.includes(row.gender ?? '') ? (row.gender as Gender) : 'OTHER',
    dateOfBirth: row.date_of_birth,
    createdAt: row.created_at,
    goalWeightKg: row.goal_weight_kg,
    goalBodyFatPct: row.goal_body_fat_pct,
    goalDate: row.goal_date,
    deficitPct: row.deficit_pct,
    dashboardLayout: parseDashboardLayout(row.dashboard_layout ?? null),
  };
}

export function toMeasurement(row: MeasurementRow): BodyMeasurement {
  return {
    measurementId: row.measurement_id,
    profileId: row.profile_id,
    recordedAt: row.recorded_at,
    weightKg: row.weight_kg,
    fatMassKg: row.fat_mass_kg,
    bodyFatPct: row.body_fat_pct,
    skeletalMuscleKg: row.skeletal_muscle_kg,
    bodyWaterKg: row.body_water_kg,
    boneMassKg: row.bone_mass_kg,
    notes: row.notes,
    source: row.source === 'HEALTH_CONNECT' ? 'HEALTH_CONNECT' : 'MANUAL',
    externalId: row.external_id,
  };
}

export function toFoodLog(row: FoodLogRow): FoodLog {
  return {
    logId: row.log_id,
    profileId: row.profile_id,
    timestamp: row.timestamp,
    mealType: MEAL_TYPES.includes(row.meal_type ?? '') ? (row.meal_type as MealType) : 'SNACK',
    foodName: row.food_name,
    brand: row.brand,
    quantity: row.quantity_g,
    quantityUnit: row.quantity_unit === 'ml' ? 'ml' : 'g',
    gramsPerPiece: row.grams_per_piece,
    calories: row.calories,
    proteinG: row.protein_g,
    carbsG: row.carbs_g,
    fatG: row.fat_g,
    sourceType: SOURCE_TYPES.includes(row.source_type ?? '')
      ? (row.source_type as FoodSourceType)
      : 'MANUAL',
    externalId: row.external_id,
    photoUri: row.photo_uri,
    description: row.description,
  };
}

export function toCustomFood(row: CustomFoodRow): CustomFood {
  return {
    foodId: row.food_id,
    profileId: row.profile_id,
    name: row.name,
    brand: row.brand,
    quantity: row.quantity,
    unit: row.quantity_unit === 'ml' ? 'ml' : 'g',
    gramsPerPiece: row.grams_per_piece,
    calories: row.calories,
    proteinG: row.protein_g,
    carbsG: row.carbs_g,
    fatG: row.fat_g,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
