import { wholeKcal } from '@/domain/entities/energy';
import type { FoodUnit } from '@/domain/food/ports';

export type FoodSourceType =
  | 'MANUAL'
  | 'OPEN_FOOD_FACTS'
  | 'AI_VISION'
  | 'RESTAURANT_API'
  | 'HEALTH_CONNECT';

export type MealType = 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACK';

export const MEAL_ORDER: MealType[] = ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK'];

export const MEAL_LABELS: Record<MealType, string> = {
  BREAKFAST: 'Desayuno',
  LUNCH: 'Comida',
  DINNER: 'Cena',
  SNACK: 'Snacks',
};

export interface FoodLog {
  logId: string;
  profileId: string;
  timestamp: number;
  mealType: MealType;
  foodName: string;
  brand: string | null;
  /** Portion actually consumed. Null for entries typed straight as a total. */
  quantity: number | null;
  /** Unit of `quantity`: grams for solids, millilitres for drinks. */
  quantityUnit: FoodUnit;
  /**
   * Weight of a single piece, when the food is counted rather than weighed.
   * The portion itself stays in `quantity`; this only lets it be shown as
   * "2 piezas" instead of "100 g".
   */
  gramsPerPiece: number | null;
  calories: number;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  sourceType: FoodSourceType;
  /** Barcode for Open Food Facts, record id for Health Connect. */
  externalId: string | null;
  /** Local file URI of the meal photo, when one was taken. */
  photoUri: string | null;
  /** What the dish was, either described by the user or by the vision model. */
  description: string | null;
}

export type FoodLogDraft = Omit<FoodLog, 'logId' | 'profileId'>;

/** A food already logged, summed up from its entries and offered for one-tap reuse. */
export interface PastFood {
  /** Name without accents, capitals or punctuation, shared by every spelling of it. */
  key: string;
  /** Different days it was logged among the entries considered. */
  days: number;
  foodName: string;
  brand: string | null;
  quantity: number | null;
  quantityUnit: FoodUnit;
  gramsPerPiece: number | null;
  calories: number;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
}

export interface DailyNutrition {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  byMeal: Record<MealType, number>;
}

export function summarizeDay(logs: readonly FoodLog[]): DailyNutrition {
  const byMeal: Record<MealType, number> = {
    BREAKFAST: 0,
    LUNCH: 0,
    DINNER: 0,
    SNACK: 0,
  };

  let calories = 0;
  let proteinG = 0;
  let carbsG = 0;
  let fatG = 0;

  for (const log of logs) {
    const kcal = wholeKcal(log.calories);
    calories += kcal;
    proteinG += log.proteinG ?? 0;
    carbsG += log.carbsG ?? 0;
    fatG += log.fatG ?? 0;
    byMeal[log.mealType] += kcal;
  }

  return { calories, proteinG, carbsG, fatG, byMeal };
}

/** Representative hour used when logging into a day that already passed. */
const MEAL_HOURS: Record<MealType, number> = {
  BREAKFAST: 8,
  LUNCH: 14,
  DINNER: 20,
  SNACK: 17,
};

/**
 * Timestamp to store for an entry.
 *
 * Logging into today keeps the real clock. Backfilling an earlier day has no real
 * time to preserve, so the meal's usual hour keeps the order within the day sane.
 */
export function timestampForDay(day: Date, meal: MealType, now: number): number {
  const reference = new Date(now);
  const sameDay =
    day.getFullYear() === reference.getFullYear() &&
    day.getMonth() === reference.getMonth() &&
    day.getDate() === reference.getDate();

  if (sameDay) return now;

  const target = new Date(day);
  target.setHours(MEAL_HOURS[meal], 0, 0, 0);
  return target.getTime();
}

/** Energy per 100 units implied by a stored entry, when it recorded its portion. */
export function caloriesPer100(log: FoodLog): number | null {
  if (log.quantity == null || !(log.quantity > 0)) return null;
  return (log.calories * 100) / log.quantity;
}

/** How many pieces the stored portion amounts to, for food counted by the unit. */
export function piecesOf(log: FoodLog): number | null {
  if (log.quantity == null || log.gramsPerPiece == null || !(log.gramsPerPiece > 0)) return null;
  return log.quantity / log.gramsPerPiece;
}

/** `2 piezas` reads better than `2` for whole counts, and `1.5` keeps halves honest. */
export function formatPieces(pieces: number): string {
  const rounded = Math.round(pieces * 2) / 2;
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return `${text} ${rounded === 1 ? 'pieza' : 'piezas'}`;
}
