import type { FoodLog, PastFood } from '@/domain/entities/foodLog';
import { plainText } from '@/domain/food/text';

/** Uses older than this stop counting, so a food the user dropped fades out. */
export const FREQUENT_WINDOW_DAYS = 30;
/**
 * Different days a food needs within the window. Days rather than entries, so
 * two servings at one meal, or a single week of something, do not pass as a habit.
 */
export const FREQUENT_MIN_DAYS = 3;
const MAX_FREQUENT = 20;
const MAX_MATCHES = 6;
const MS_PER_DAY = 86_400_000;

/** "Café con leche." and "cafe con leche" are the same food. */
export function foodKey(name: string, brand: string | null): string {
  const nameKey = plainText(name) || name.trim().toLowerCase();
  const brandKey = brand ? plainText(brand) : '';
  return brandKey ? `${nameKey}|${brandKey}` : nameKey;
}

/** Oldest entry that can still count, so callers only fetch what matters. */
export function frequentWindowStart(now: number): number {
  return now - FREQUENT_WINDOW_DAYS * MS_PER_DAY;
}

function localDay(timestamp: number): string {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

/**
 * Every food among the entries, the most habitual first and, among equals, the
 * most recent.
 *
 * Each comes with the portion and numbers of its latest entry, the best guess
 * for the next one.
 */
export function pastFoods(logs: readonly FoodLog[]): PastFood[] {
  const groups = new Map<string, { days: Set<string>; latest: FoodLog }>();

  for (const log of logs) {
    const key = foodKey(log.foodName, log.brand);
    if (!key) continue;

    const group = groups.get(key);
    if (!group) {
      groups.set(key, { days: new Set([localDay(log.timestamp)]), latest: log });
      continue;
    }
    group.days.add(localDay(log.timestamp));
    if (log.timestamp > group.latest.timestamp) group.latest = log;
  }

  return [...groups]
    .sort(([, a], [, b]) => b.days.size - a.days.size || b.latest.timestamp - a.latest.timestamp)
    .map(([key, { days, latest }]) => ({
      key,
      days: days.size,
      foodName: latest.foodName,
      brand: latest.brand,
      quantity: latest.quantity,
      quantityUnit: latest.quantityUnit,
      gramsPerPiece: latest.gramsPerPiece,
      calories: latest.calories,
      proteinG: latest.proteinG,
      carbsG: latest.carbsG,
      fatG: latest.fatG,
    }));
}

/**
 * Foods logged on at least `FREQUENT_MIN_DAYS` different days of the last
 * `FREQUENT_WINDOW_DAYS`.
 */
export function frequentFoods(logs: readonly FoodLog[], now: number): PastFood[] {
  const since = frequentWindowStart(now);
  return pastFoods(logs.filter((log) => log.timestamp >= since))
    .filter((food) => food.days >= FREQUENT_MIN_DAYS)
    .slice(0, MAX_FREQUENT);
}

/**
 * Foods with a word starting with each word typed, in any order and spelling:
 * "asado poll" finds "Pollo asado.", while "te" skips "chocolate".
 */
export function searchFoods(foods: readonly PastFood[], query: string): PastFood[] {
  const typed = plainText(query).split(' ').filter(Boolean);
  if (typed.length === 0) return [];
  return foods
    .filter((food) => {
      const words = food.key.split(/[ |]/);
      return typed.every((start) => words.some((word) => word.startsWith(start)));
    })
    .slice(0, MAX_MATCHES);
}
