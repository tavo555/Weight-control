import { randomUUID } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { toProfile, type ProfileRow } from '@/data/local/mappers';
import {
  serializeDashboardLayout,
  type DashboardLayout,
} from '@/domain/entities/dashboardLayout';
import type { ProfileDraft, UserProfile } from '@/domain/entities/profile';
import type { ProfileRepository } from '@/domain/repositories';

export type MutationHook = () => void;

export function createProfileRepository(
  db: SQLiteDatabase,
  onMutate: MutationHook
): ProfileRepository {
  async function requireById(profileId: string): Promise<UserProfile> {
    const row = await db.getFirstAsync<ProfileRow>(
      'SELECT * FROM user_profiles WHERE profile_id = ?',
      profileId
    );
    if (!row) throw new Error(`Profile ${profileId} not found`);
    return toProfile(row);
  }

  return {
    async getActive() {
      const row = await db.getFirstAsync<ProfileRow>(
        'SELECT * FROM user_profiles ORDER BY created_at ASC LIMIT 1'
      );
      return row ? toProfile(row) : null;
    },

    async create(draft: ProfileDraft) {
      const profileId = randomUUID();

      // `google_id` and `email` are NOT NULL in the schema but no longer used:
      // the id gets a unique `local:` value and the email stays empty.
      await db.runAsync(
        `INSERT INTO user_profiles
           (profile_id, google_id, display_name, email, height_cm, gender, date_of_birth,
            created_at, goal_weight_kg, goal_body_fat_pct, goal_date, deficit_pct)
         VALUES (?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?, ?)`,
        profileId,
        `local:${profileId}`,
        draft.displayName,
        draft.heightCm,
        draft.gender,
        draft.dateOfBirth,
        Date.now(),
        draft.goalWeightKg,
        draft.goalBodyFatPct,
        draft.goalDate,
        draft.deficitPct
      );

      onMutate();
      return requireById(profileId);
    },

    async update(profileId: string, draft: ProfileDraft) {
      await db.runAsync(
        `UPDATE user_profiles
            SET display_name = ?, email = '', height_cm = ?, gender = ?, date_of_birth = ?,
                goal_weight_kg = ?, goal_body_fat_pct = ?, goal_date = ?, deficit_pct = ?
          WHERE profile_id = ?`,
        draft.displayName,
        draft.heightCm,
        draft.gender,
        draft.dateOfBirth,
        draft.goalWeightKg,
        draft.goalBodyFatPct,
        draft.goalDate,
        draft.deficitPct,
        profileId
      );

      onMutate();
      return requireById(profileId);
    },

    async setDashboardLayout(profileId: string, layout: DashboardLayout) {
      await db.runAsync(
        'UPDATE user_profiles SET dashboard_layout = ? WHERE profile_id = ?',
        serializeDashboardLayout(layout),
        profileId
      );
      onMutate();
    },

    async deleteAll() {
      await db.execAsync('DELETE FROM user_profiles');
      onMutate();
    },
  };
}
