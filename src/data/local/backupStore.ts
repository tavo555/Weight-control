import type { SQLiteDatabase } from 'expo-sqlite';

import {
  BACKUP_APP_ID,
  BACKUP_SCHEMA_VERSION,
  type BackupRow,
  type BackupSnapshot,
} from '@/domain/sync/backupSnapshot';
import type { LocalBackupStore } from '@/domain/sync/ports';

/**
 * Columns copied per table. Restores only write these, and table and column
 * names never come from the file, so its contents can only ever be bound values.
 */
const COLUMNS = {
  user_profiles: [
    'profile_id',
    'google_id',
    'display_name',
    'email',
    'height_cm',
    'gender',
    'date_of_birth',
    'created_at',
    'goal_weight_kg',
    'goal_body_fat_pct',
    'goal_date',
    'deficit_pct',
    'dashboard_layout',
  ],
  body_measurements: [
    'measurement_id',
    'profile_id',
    'recorded_at',
    'weight_kg',
    'fat_mass_kg',
    'body_fat_pct',
    'skeletal_muscle_kg',
    'body_water_kg',
    'bone_mass_kg',
    'notes',
    'source',
    'external_id',
  ],
  // photo_uri is left out: it points at a file on this phone, useless anywhere else.
  food_logs: [
    'log_id',
    'profile_id',
    'timestamp',
    'meal_type',
    'food_name',
    'brand',
    'quantity_g',
    'quantity_unit',
    'grams_per_piece',
    'calories',
    'protein_g',
    'carbs_g',
    'fat_g',
    'source_type',
    'external_id',
    'description',
  ],
  energy_logs: [
    'profile_id',
    'day',
    'total_kcal',
    'active_kcal',
    'basal_kcal',
    'steps',
    'intake_kcal',
    'imported_at',
  ],
  custom_foods: [
    'food_id',
    'profile_id',
    'name',
    'brand',
    'quantity',
    'quantity_unit',
    'grams_per_piece',
    'calories',
    'protein_g',
    'carbs_g',
    'fat_g',
    'created_at',
    'updated_at',
  ],
} as const;

type Table = keyof typeof COLUMNS;

export function createBackupStore(db: SQLiteDatabase, onRestored: () => void): LocalBackupStore {
  async function selectAll(table: Table): Promise<BackupRow[]> {
    return db.getAllAsync<BackupRow>(`SELECT ${COLUMNS[table].join(', ')} FROM ${table}`);
  }

  async function insert(table: Table, row: BackupRow): Promise<void> {
    const columns = COLUMNS[table].filter((column) => row[column] !== undefined);
    const placeholders = columns.map(() => '?').join(', ');
    await db.runAsync(
      `INSERT OR REPLACE INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`,
      columns.map((column) => row[column] ?? null)
    );
  }

  return {
    async exportSnapshot() {
      const [profiles, measurements, foodLogs, energy, customFoods] = await Promise.all([
        selectAll('user_profiles'),
        selectAll('body_measurements'),
        selectAll('food_logs'),
        selectAll('energy_logs'),
        selectAll('custom_foods'),
      ]);

      return {
        app: BACKUP_APP_ID,
        version: BACKUP_SCHEMA_VERSION,
        exported_at: Date.now(),
        profile: profiles[0] ?? null,
        measurements,
        food_logs: foodLogs,
        energy_logs: energy,
        custom_foods: customFoods,
      };
    },

    async restore(snapshot: BackupSnapshot) {
      const { profile } = snapshot;
      if (!profile) throw new Error('El respaldo no contiene un perfil');

      await db.withTransactionAsync(async () => {
        await db.execAsync(`
          DELETE FROM custom_foods;
          DELETE FROM energy_logs;
          DELETE FROM food_logs;
          DELETE FROM body_measurements;
          DELETE FROM user_profiles;
        `);

        await insert('user_profiles', profile);
        for (const row of snapshot.measurements) await insert('body_measurements', row);
        for (const row of snapshot.food_logs) await insert('food_logs', row);
        for (const row of snapshot.energy_logs ?? []) await insert('energy_logs', row);
        for (const row of snapshot.custom_foods ?? []) await insert('custom_foods', row);

        // The next Health Connect import fills whatever happened since the backup.
        await db.runAsync(
          'UPDATE health_import_state SET last_imported_at = NULL, last_error = NULL WHERE id = 1'
        );
      });

      onRestored();
    },
  };
}
