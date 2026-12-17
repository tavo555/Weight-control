import { useEffect } from 'react';
import { AppState } from 'react-native';

import { saveBackupToFolder } from '@/data/export/backupFiles';
import { useAppData } from '@/presentation/providers/AppDataProvider';

/**
 * Writes today's backup whenever the app leaves the screen with unsaved changes.
 *
 * Only once a folder has been granted: this never opens a picker. Failures stay
 * silent, since the card in Ajustes keeps showing the changes as unsaved.
 */
export function AutoBackup() {
  const { backup, backupStatus } = useAppData();

  useEffect(() => {
    let running = false;

    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'background' || running) return;
      running = true;

      void (async () => {
        try {
          const status = await backupStatus.read();
          if (!status.folderUri || !status.hasUnsavedChanges) return;

          const snapshot = await backup.exportSnapshot();
          if (!snapshot.profile) return;
          const saved = await saveBackupToFolder(snapshot, status.folderUri, { silent: true });
          if (saved) await backupStatus.markSaved(snapshot.exported_at);
        } catch {
          // Shown as pending in Ajustes; the next time the app closes tries again.
        } finally {
          running = false;
        }
      })();
    });

    return () => subscription.remove();
  }, [backup, backupStatus]);

  return null;
}
