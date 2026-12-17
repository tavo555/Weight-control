import type { SQLiteDatabase } from 'expo-sqlite';

import type { MutationHook } from '@/data/local/profileRepository';
import type { DailyEnergy } from '@/domain/entities/energy';
import type { EnergyLogRepository } from '@/domain/repositories';

interface EnergyRow {
  day: string;
  total_kcal: number | null;
  active_kcal: number | null;
  basal_kcal: number | null;
  steps: number | null;
  intake_kcal: number | null;
}

export function createEnergyLogRepository(
  db: SQLiteDatabase,
  onMutate: MutationHook
): EnergyLogRepository {
  return {
    async listByProfile(profileId: string, sinceDay: string) {
      const rows = await db.getAllAsync<EnergyRow>(
        `SELECT day, total_kcal, active_kcal, basal_kcal, steps, intake_kcal
           FROM energy_logs
          WHERE profile_id = ? AND day >= ?
          ORDER BY day DESC`,
        profileId,
        sinceDay
      );

      return rows.map<DailyEnergy>((row) => ({
        day: row.day,
        totalKcal: row.total_kcal,
        activeKcal: row.active_kcal,
        basalKcal: row.basal_kcal,
        steps: row.steps,
        intakeKcal: row.intake_kcal,
      }));
    },

    async upsertMany(profileId: string, entries: readonly DailyEnergy[]) {
      if (entries.length === 0) return;

      await db.withTransactionAsync(async () => {
        for (const entry of entries) {
          // A re-import of a partial day must not blank out fields that arrived
          // in an earlier pass, hence COALESCE on every optional column.
          await db.runAsync(
            `INSERT INTO energy_logs
               (profile_id, day, total_kcal, active_kcal, basal_kcal, steps, intake_kcal, imported_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(profile_id, day) DO UPDATE SET
                total_kcal = COALESCE(excluded.total_kcal, energy_logs.total_kcal),
                active_kcal = COALESCE(excluded.active_kcal, energy_logs.active_kcal),
                basal_kcal = COALESCE(excluded.basal_kcal, energy_logs.basal_kcal),
                steps = COALESCE(excluded.steps, energy_logs.steps),
                intake_kcal = COALESCE(excluded.intake_kcal, energy_logs.intake_kcal),
                imported_at = excluded.imported_at`,
            profileId,
            entry.day,
            entry.totalKcal,
            entry.activeKcal,
            entry.basalKcal,
            entry.steps,
            entry.intakeKcal,
            Date.now()
          );
        }
      });

      onMutate();
    },
  };
}
