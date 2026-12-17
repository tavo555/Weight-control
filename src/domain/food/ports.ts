/** Solids are measured in grams, drinks in millilitres. */
export type FoodUnit = 'g' | 'ml';

export const UNIT_LABELS: Record<FoodUnit, string> = { g: 'g', ml: 'ml' };
