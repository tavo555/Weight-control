import type { SQLiteDatabase } from 'expo-sqlite';

import type { MutationHook } from '@/data/local/profileRepository';
import type { MaintenanceRepository } from '@/domain/repositories';

export function createMaintenanceRepository(
  db: SQLiteDatabase,
  onMutate: MutationHook
): MaintenanceRepository {
  return {
    async clearHistory(profileId: string) {
      // Keeps the profile, its goals and the saved foods, so nothing has to be set up again.
      await db.withTransactionAsync(async () => {
        await db.runAsync('DELETE FROM body_measurements WHERE profile_id = ?', profileId);
        await db.runAsync('DELETE FROM food_logs WHERE profile_id = ?', profileId);
        await db.runAsync('DELETE FROM energy_logs WHERE profile_id = ?', profileId);
        await db.runAsync(
          'UPDATE health_import_state SET last_imported_at = NULL, last_error = NULL WHERE id = 1'
        );
      });
      onMutate();
    },

    async clearEverything() {
      // Deleting the profile cascades to every table that references it.
      await db.execAsync('DELETE FROM user_profiles');
      await db.execAsync(
        'UPDATE health_import_state SET last_imported_at = NULL, last_error = NULL WHERE id = 1'
      );
      onMutate();
    },
  };
}
