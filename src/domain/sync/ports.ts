import type { BackupSnapshot } from '@/domain/sync/backupSnapshot';

/** Reads and replaces the whole local database as a snapshot. */
export interface LocalBackupStore {
  exportSnapshot(): Promise<BackupSnapshot>;
  /** Replaces every local row with the snapshot's, atomically. */
  restore(snapshot: BackupSnapshot): Promise<void>;
}

/** Whether the data on the phone has a copy outside it. */
export interface BackupStatus {
  lastExportedAt: number | null;
  /** Something was written after the last export or import. */
  hasUnsavedChanges: boolean;
  /** Folder backups are written to, once the user has granted one. */
  folderUri: string | null;
}

export interface BackupStatusStore {
  read(): Promise<BackupStatus>;
  markChanged(): Promise<void>;
  /** Records a copy as taken: after an export, or after importing a file. */
  markSaved(at: number): Promise<void>;
  setFolderUri(uri: string | null): Promise<void>;
}
