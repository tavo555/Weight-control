import type { SQLiteDatabase } from 'expo-sqlite';

import type { BackupStatusStore } from '@/domain/sync/ports';

/**
 * Kept in the `sync_state` row the schema already has: `last_synced_at` holds the
 * last export and `is_dirty` whether anything changed since.
 */
export function createBackupStatusStore(db: SQLiteDatabase): BackupStatusStore {
  return {
    async read() {
      const row = await db.getFirstAsync<{
        last_synced_at: number | null;
        is_dirty: number;
        backup_folder_uri: string | null;
      }>('SELECT last_synced_at, is_dirty, backup_folder_uri FROM sync_state WHERE id = 1');
      return {
        lastExportedAt: row?.last_synced_at ?? null,
        hasUnsavedChanges: row?.is_dirty === 1,
        folderUri: row?.backup_folder_uri ?? null,
      };
    },

    async markChanged() {
      await db.runAsync('UPDATE sync_state SET is_dirty = 1 WHERE id = 1 AND is_dirty = 0');
    },

    async markSaved(at: number) {
      await db.runAsync(
        'UPDATE sync_state SET is_dirty = 0, last_synced_at = ? WHERE id = 1',
        at
      );
    },

    async setFolderUri(uri: string | null) {
      await db.runAsync('UPDATE sync_state SET backup_folder_uri = ? WHERE id = 1', uri);
    },
  };
}
