import type { FoodUnit } from '@/domain/food/ports';

/**
 * A food the user saved with the figures from its label, so it is logged with a tap
 * and found before the history or the table when a meal is described.
 */
export interface CustomFood {
  foodId: string;
  profileId: string;
  name: string;
  brand: string | null;
  /** The portion the figures are for, as the label prints it: 100 g, or a 30 g serving. */
  quantity: number;
  unit: FoodUnit;
  /** Weight of one piece, when it is eaten by the unit, so it can be counted. */
  gramsPerPiece: number | null;
  calories: number;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  createdAt: number;
  updatedAt: number;
}

export type CustomFoodDraft = Omit<CustomFood, 'foodId' | 'profileId' | 'createdAt' | 'updatedAt'>;
