import { randomUUID } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { toFoodLog, type FoodLogRow } from '@/data/local/mappers';
import type { MutationHook } from '@/data/local/profileRepository';
import type { FoodLogDraft } from '@/domain/entities/foodLog';
import type { FoodLogRepository } from '@/domain/repositories';

export function createFoodLogRepository(
  db: SQLiteDatabase,
  onMutate: MutationHook
): FoodLogRepository {
  return {
    async listByDay(profileId: string, dayStart: number, dayEnd: number) {
      const rows = await db.getAllAsync<FoodLogRow>(
        `SELECT * FROM food_logs
          WHERE profile_id = ? AND timestamp >= ? AND timestamp < ?
          ORDER BY timestamp ASC`,
        profileId,
        dayStart,
        dayEnd
      );
      return rows.map(toFoodLog);
    },

    async create(profileId: string, draft: FoodLogDraft) {
      const logId = randomUUID();
      await db.runAsync(
        `INSERT INTO food_logs
           (log_id, profile_id, timestamp, meal_type, food_name, brand, quantity_g,
            quantity_unit, grams_per_piece, calories, protein_g, carbs_g, fat_g,
            source_type, external_id, photo_uri, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        logId,
        profileId,
        draft.timestamp,
        draft.mealType,
        draft.foodName,
        draft.brand,
        draft.quantity,
        draft.quantityUnit,
        draft.gramsPerPiece,
        draft.calories,
        draft.proteinG,
        draft.carbsG,
        draft.fatG,
        draft.sourceType,
        draft.externalId,
        draft.photoUri,
        draft.description
      );

      onMutate();
      const row = await db.getFirstAsync<FoodLogRow>(
        'SELECT * FROM food_logs WHERE log_id = ?',
        logId
      );
      if (!row) throw new Error(`Food log ${logId} not found`);
      return toFoodLog(row);
    },

    async getById(logId: string) {
      const row = await db.getFirstAsync<FoodLogRow>(
        'SELECT * FROM food_logs WHERE log_id = ?',
        logId
      );
      return row ? toFoodLog(row) : null;
    },

    async update(logId: string, draft: FoodLogDraft) {
      await db.runAsync(
        `UPDATE food_logs
            SET timestamp = ?, meal_type = ?, food_name = ?, brand = ?, quantity_g = ?,
                quantity_unit = ?, grams_per_piece = ?, calories = ?, protein_g = ?,
                carbs_g = ?, fat_g = ?, description = ?
          WHERE log_id = ?`,
        draft.timestamp,
        draft.mealType,
        draft.foodName,
        draft.brand,
        draft.quantity,
        draft.quantityUnit,
        draft.gramsPerPiece,
        draft.calories,
        draft.proteinG,
        draft.carbsG,
        draft.fatG,
        draft.description,
        logId
      );

      onMutate();
      const row = await db.getFirstAsync<FoodLogRow>(
        'SELECT * FROM food_logs WHERE log_id = ?',
        logId
      );
      if (!row) throw new Error(`Food log ${logId} not found`);
      return toFoodLog(row);
    },

    async remove(logId: string) {
      await db.runAsync('DELETE FROM food_logs WHERE log_id = ?', logId);
      onMutate();
    },
  };
}
