import type { SQLiteDatabase } from 'expo-sqlite';

export interface HealthImportState {
  lastImportedAt: number | null;
  lastError: string | null;
}

export interface HealthImportStore {
  read(): Promise<HealthImportState>;
  write(state: HealthImportState): Promise<void>;
}

/** `onWritten` refreshes screens showing the sync time; it is not user data, so no backup is due. */
export function createHealthImportStore(
  db: SQLiteDatabase,
  onWritten: () => void = () => undefined
): HealthImportStore {
  return {
    async read() {
      const row = await db.getFirstAsync<{
        last_imported_at: number | null;
        last_error: string | null;
      }>('SELECT last_imported_at, last_error FROM health_import_state WHERE id = 1');

      return {
        lastImportedAt: row?.last_imported_at ?? null,
        lastError: row?.last_error ?? null,
      };
    },

    async write(state: HealthImportState) {
      await db.runAsync(
        'UPDATE health_import_state SET last_imported_at = ?, last_error = ? WHERE id = 1',
        state.lastImportedAt,
        state.lastError
      );
      onWritten();
    },
  };
}
