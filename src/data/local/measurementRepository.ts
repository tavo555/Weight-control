import { randomUUID } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import type { MutationHook } from '@/data/local/profileRepository';
import { toMeasurement, type MeasurementRow } from '@/data/local/mappers';
import type { BodyMeasurement, MeasurementDraft } from '@/domain/entities/measurement';
import type { MeasurementRepository } from '@/domain/repositories';

export function createMeasurementRepository(
  db: SQLiteDatabase,
  onMutate: MutationHook
): MeasurementRepository {
  async function requireById(measurementId: string): Promise<BodyMeasurement> {
    const row = await db.getFirstAsync<MeasurementRow>(
      'SELECT * FROM body_measurements WHERE measurement_id = ?',
      measurementId
    );
    if (!row) throw new Error(`Measurement ${measurementId} not found`);
    return toMeasurement(row);
  }

  return {
    async listByProfile(profileId: string) {
      // Matches idx_measurements_profile_time, so the chart query stays an index scan.
      const rows = await db.getAllAsync<MeasurementRow>(
        'SELECT * FROM body_measurements WHERE profile_id = ? ORDER BY recorded_at DESC',
        profileId
      );
      return rows.map(toMeasurement);
    },

    async getById(measurementId: string) {
      const row = await db.getFirstAsync<MeasurementRow>(
        'SELECT * FROM body_measurements WHERE measurement_id = ?',
        measurementId
      );
      return row ? toMeasurement(row) : null;
    },

    async create(profileId: string, draft: MeasurementDraft) {
      const measurementId = randomUUID();
      await db.runAsync(
        `INSERT INTO body_measurements
           (measurement_id, profile_id, recorded_at, weight_kg, fat_mass_kg, body_fat_pct,
            skeletal_muscle_kg, body_water_kg, bone_mass_kg, notes, source)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'MANUAL')`,
        measurementId,
        profileId,
        draft.recordedAt,
        draft.weightKg,
        draft.fatMassKg,
        draft.bodyFatPct,
        draft.skeletalMuscleKg,
        draft.bodyWaterKg,
        draft.boneMassKg,
        draft.notes
      );

      onMutate();
      return requireById(measurementId);
    },

    async update(measurementId: string, draft: MeasurementDraft) {
      await db.runAsync(
        `UPDATE body_measurements
            SET recorded_at = ?, weight_kg = ?, fat_mass_kg = ?, body_fat_pct = ?,
                skeletal_muscle_kg = ?, body_water_kg = ?, bone_mass_kg = ?, notes = ?
          WHERE measurement_id = ?`,
        draft.recordedAt,
        draft.weightKg,
        draft.fatMassKg,
        draft.bodyFatPct,
        draft.skeletalMuscleKg,
        draft.bodyWaterKg,
        draft.boneMassKg,
        draft.notes,
        measurementId
      );

      onMutate();
      return requireById(measurementId);
    },

    async remove(measurementId: string) {
      await db.runAsync('DELETE FROM body_measurements WHERE measurement_id = ?', measurementId);
      onMutate();
    },

    async importFromHealthConnect(profileId: string, readings) {
      if (readings.length === 0) return 0;

      await db.withTransactionAsync(async () => {
        for (const reading of readings) {
          // COALESCE keeps anything the user filled in by hand on an imported row:
          // skeletal muscle in particular has no Health Connect record type.
          await db.runAsync(
            `INSERT INTO body_measurements
               (measurement_id, profile_id, recorded_at, weight_kg, fat_mass_kg, body_fat_pct,
                skeletal_muscle_kg, body_water_kg, bone_mass_kg, notes, source, external_id)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 'HEALTH_CONNECT', ?)
             ON CONFLICT(external_id) WHERE external_id IS NOT NULL DO UPDATE SET
                recorded_at = excluded.recorded_at,
                weight_kg = excluded.weight_kg,
                fat_mass_kg = COALESCE(excluded.fat_mass_kg, body_measurements.fat_mass_kg),
                body_fat_pct = COALESCE(excluded.body_fat_pct, body_measurements.body_fat_pct),
                skeletal_muscle_kg =
                  COALESCE(excluded.skeletal_muscle_kg, body_measurements.skeletal_muscle_kg),
                body_water_kg = COALESCE(excluded.body_water_kg, body_measurements.body_water_kg),
                bone_mass_kg = COALESCE(excluded.bone_mass_kg, body_measurements.bone_mass_kg)`,
            randomUUID(),
            profileId,
            reading.recordedAt,
            reading.weightKg,
            reading.fatMassKg,
            reading.bodyFatPct,
            reading.skeletalMuscleKg,
            reading.bodyWaterKg,
            reading.boneMassKg,
            reading.externalId
          );
        }
      });

      onMutate();
      return readings.length;
    },

    async fillComposition(fills) {
      if (fills.length === 0) return 0;

      let changed = 0;
      await db.withTransactionAsync(async () => {
        for (const fill of fills) {
          // Only into empty fields: whatever the user typed meanwhile stays.
          const result = await db.runAsync(
            `UPDATE body_measurements
                SET skeletal_muscle_kg = COALESCE(skeletal_muscle_kg, ?),
                    body_water_kg = COALESCE(body_water_kg, ?)
              WHERE measurement_id = ?
                AND ((skeletal_muscle_kg IS NULL AND ? IS NOT NULL)
                  OR (body_water_kg IS NULL AND ? IS NOT NULL))`,
            fill.skeletalMuscleKg,
            fill.bodyWaterKg,
            fill.measurementId,
            fill.skeletalMuscleKg,
            fill.bodyWaterKg
          );
          changed += result.changes;
        }
      });

      if (changed > 0) onMutate();
      return changed;
    },
  };
}
