export const BACKUP_SCHEMA_VERSION = 3;
/** Marks a file as ours, so a JSON from anything else is refused outright. */
export const BACKUP_APP_ID = 'weight-control';

/** One table row, keyed by its SQLite column names. */
export type BackupRow = Record<string, string | number | null>;

/**
 * Format of the exported JSON file.
 *
 * Rows are copied column for column from SQLite, so the file stays readable and
 * an import is a plain re-insert. Version 1 files carried a subset of these
 * columns, no `app` marker and lacked `energy_logs`; version 2 files lack
 * `custom_foods`. They still import, with the missing columns falling back to
 * their defaults and the missing tables left empty. Older files may also hold
 * `food_favorites`, which is ignored: frequent foods come from `food_logs`.
 */
export interface BackupSnapshot {
  app?: string;
  version: number;
  exported_at: number;
  profile: BackupRow | null;
  measurements: BackupRow[];
  food_logs: BackupRow[];
  energy_logs?: BackupRow[];
  custom_foods?: BackupRow[];
}

export interface BackupSummary {
  exportedAt: number;
  measurementCount: number;
  foodLogCount: number;
  customFoodCount: number;
}

export function summarizeSnapshot(snapshot: BackupSnapshot): BackupSummary {
  return {
    exportedAt: snapshot.exported_at,
    measurementCount: snapshot.measurements.length,
    foodLogCount: snapshot.food_logs.length,
    customFoodCount: snapshot.custom_foods?.length ?? 0,
  };
}

/**
 * One file per person, rewritten on every save: `weight-control-tavo.json`.
 *
 * The name comes from the profile so two people sharing a folder never
 * overwrite each other; accents and symbols are dropped to keep it portable.
 */
export function backupFileName(snapshot: BackupSnapshot): string {
  const name = typeof snapshot.profile?.display_name === 'string' ? snapshot.profile.display_name : '';
  const slug = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `weight-control-${slug || 'respaldo'}.json`;
}

/** Dated copies written by earlier versions, one per day; replaced by the single file. */
export function isLegacyBackupFileName(name: string): boolean {
  return /^weight-control-\d{4}-\d{2}-\d{2}\.json$/.test(name);
}
