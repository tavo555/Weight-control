import { PickerCancelledError } from '@/data/export/backupFiles';
import type { BackupSummary } from '@/domain/sync/backupSnapshot';
import { formatDateTime } from '@/presentation/utils/date';
import { confirmAction, errorMessage, notify } from '@/presentation/utils/dialogs';

export function describeBackup(summary: BackupSummary): string {
  const measurements = `${summary.measurementCount} mediciones`;
  const logs = `${summary.foodLogCount} alimentos registrados`;
  const contents =
    summary.customFoodCount > 0
      ? `${measurements}, ${logs} y ${summary.customFoodCount} en Mis alimentos`
      : `${measurements} y ${logs}`;
  return `Respaldo del ${formatDateTime(summary.exportedAt)} con ${contents}.`;
}

export function confirmImport(summary: BackupSummary, onConfirm: () => void) {
  confirmAction(
    'Cargar respaldo',
    `${describeBackup(summary)}\n\nReemplaza todo lo que hay en este teléfono. No se puede deshacer.`,
    'Cargar',
    onConfirm,
    true
  );
}

export function reportBackupError(error: unknown) {
  if (error instanceof PickerCancelledError) return;
  notify('Respaldo', errorMessage(error));
}
