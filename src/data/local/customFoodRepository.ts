import { randomUUID } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { toCustomFood, type CustomFoodRow } from '@/data/local/mappers';
import type { MutationHook } from '@/data/local/profileRepository';
import type { CustomFoodDraft } from '@/domain/entities/customFood';
import type { CustomFoodRepository } from '@/domain/repositories';

export function createCustomFoodRepository(
  db: SQLiteDatabase,
  onMutate: MutationHook
): CustomFoodRepository {
  const read = async (foodId: string) => {
    const row = await db.getFirstAsync<CustomFoodRow>(
      'SELECT * FROM custom_foods WHERE food_id = ?',
      foodId
    );
    if (!row) throw new Error(`Custom food ${foodId} not found`);
    return toCustomFood(row);
  };

  return {
    async listByProfile(profileId: string) {
      const rows = await db.getAllAsync<CustomFoodRow>(
        'SELECT * FROM custom_foods WHERE profile_id = ?',
        profileId
      );
      // SQLite's NOCASE only folds ASCII, which would put "Ávena" after "Zanahoria".
      return rows
        .map(toCustomFood)
        .sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }));
    },

    async getById(foodId: string) {
      const row = await db.getFirstAsync<CustomFoodRow>(
        'SELECT * FROM custom_foods WHERE food_id = ?',
        foodId
      );
      return row ? toCustomFood(row) : null;
    },

    async create(profileId: string, draft: CustomFoodDraft) {
      const foodId = randomUUID();
      const now = Date.now();
      await db.runAsync(
        `INSERT INTO custom_foods
           (food_id, profile_id, name, brand, quantity, quantity_unit, grams_per_piece,
            calories, protein_g, carbs_g, fat_g, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        foodId,
        profileId,
        draft.name,
        draft.brand,
        draft.quantity,
        draft.unit,
        draft.gramsPerPiece,
        draft.calories,
        draft.proteinG,
        draft.carbsG,
        draft.fatG,
        now,
        now
      );

      onMutate();
      return read(foodId);
    },

    async update(foodId: string, draft: CustomFoodDraft) {
      await db.runAsync(
        `UPDATE custom_foods
            SET name = ?, brand = ?, quantity = ?, quantity_unit = ?, grams_per_piece = ?,
                calories = ?, protein_g = ?, carbs_g = ?, fat_g = ?, updated_at = ?
          WHERE food_id = ?`,
        draft.name,
        draft.brand,
        draft.quantity,
        draft.unit,
        draft.gramsPerPiece,
        draft.calories,
        draft.proteinG,
        draft.carbsG,
        draft.fatG,
        Date.now(),
        foodId
      );

      onMutate();
      return read(foodId);
    },

    async remove(foodId: string) {
      await db.runAsync('DELETE FROM custom_foods WHERE food_id = ?', foodId);
      onMutate();
    },
  };
}
