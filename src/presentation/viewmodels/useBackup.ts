import { useCallback, useEffect, useState } from 'react';

import {
  chooseBackupFolder,
  pickBackupFile,
  saveBackupToFolder,
  shareBackup,
} from '@/data/export/backupFiles';
import { summarizeSnapshot, type BackupSnapshot, type BackupSummary } from '@/domain/sync/backupSnapshot';
import type { BackupStatus } from '@/domain/sync/ports';
import { useAppData } from '@/presentation/providers/AppDataProvider';

type BusyAction = 'save' | 'share' | 'import' | 'folder';

export interface BackupViewModel {
  status: BackupStatus;
  busy: BusyAction | null;
  /** Writes today's file to the backup folder, asking for one the first time. */
  saveNow(): Promise<string>;
  /** Picks a different folder and saves there straight away. */
  changeFolder(): Promise<string>;
  share(): Promise<void>;
  /** Opens the picker and validates the file; nothing is replaced yet. */
  pickFile(): Promise<{ snapshot: BackupSnapshot; summary: BackupSummary }>;
  /** Replaces every local row with the file's. */
  importSnapshot(snapshot: BackupSnapshot): Promise<void>;
}

const EMPTY_STATUS: BackupStatus = {
  lastExportedAt: null,
  hasUnsavedChanges: false,
  folderUri: null,
};

export function useBackup(): BackupViewModel {
  const { backup, backupStatus, revision } = useAppData();
  const [status, setStatus] = useState<BackupStatus>(EMPTY_STATUS);
  const [busy, setBusy] = useState<BusyAction | null>(null);

  const refresh = useCallback(async () => {
    setStatus(await backupStatus.read());
  }, [backupStatus]);

  useEffect(() => {
    let cancelled = false;
    backupStatus
      .read()
      .then((next) => {
        if (!cancelled) setStatus(next);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [backupStatus, revision]);

  const run = useCallback(async <T>(action: BusyAction, task: () => Promise<T>): Promise<T> => {
    setBusy(action);
    try {
      return await task();
    } finally {
      setBusy(null);
    }
  }, []);

  const saveTo = useCallback(
    async (folderUri: string | null) => {
      const snapshot = await backup.exportSnapshot();
      const saved = await saveBackupToFolder(snapshot, folderUri);
      if (!saved) throw new Error('No se pudo guardar el respaldo.');
      await backupStatus.setFolderUri(saved.folderUri || null);
      await backupStatus.markSaved(snapshot.exported_at);
      await refresh();
      return saved.fileName;
    },
    [backup, backupStatus, refresh]
  );

  const saveNow = useCallback(
    () => run('save', async () => saveTo((await backupStatus.read()).folderUri)),
    [run, saveTo, backupStatus]
  );

  const changeFolder = useCallback(
    () => run('folder', async () => saveTo((await chooseBackupFolder()).uri)),
    [run, saveTo]
  );

  // The share sheet resolves even when dismissed, so a share counts as saved.
  const share = useCallback(
    () =>
      run('share', async () => {
        const snapshot = await backup.exportSnapshot();
        await shareBackup(snapshot);
        await backupStatus.markSaved(snapshot.exported_at);
        await refresh();
      }),
    [run, backup, backupStatus, refresh]
  );

  const pickFile = useCallback(
    () =>
      run('import', async () => {
        const snapshot = await pickBackupFile((await backupStatus.read()).folderUri);
        return { snapshot, summary: summarizeSnapshot(snapshot) };
      }),
    [run, backupStatus]
  );

  const importSnapshot = useCallback(
    (snapshot: BackupSnapshot) =>
      run('import', async () => {
        await backup.restore(snapshot);
        await backupStatus.markSaved(snapshot.exported_at);
        await refresh();
      }),
    [run, backup, backupStatus, refresh]
  );

  return { status, busy, saveNow, changeFolder, share, pickFile, importSnapshot };
}
