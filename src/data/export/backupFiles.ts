import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import {
  backupFileName,
  isLegacyBackupFileName,
  type BackupSnapshot,
} from '@/domain/sync/backupSnapshot';
import { MAX_BACKUP_BYTES, parseBackup } from '@/domain/sync/backupValidation';

export const BACKUP_FOLDER_NAME = 'Weight Control';
/** Opens the folder picker on internal storage › Documents. */
const DOCUMENTS_URI = 'content://com.android.externalstorage.documents/document/primary%3ADocuments';

/** Thrown when the user backs out of a system picker; not worth an error dialog. */
export class PickerCancelledError extends Error {
  constructor() {
    super('Cancelado');
    this.name = 'PickerCancelledError';
  }
}

function serialize(snapshot: BackupSnapshot): string {
  return JSON.stringify(snapshot, null, 2);
}

/** The granted folder, if it is still there and still accessible. */
function openFolder(uri: string | null): Directory | null {
  if (!uri) return null;
  try {
    const folder = new Directory(uri);
    return folder.exists ? folder : null;
  } catch {
    return null;
  }
}

/**
 * Asks once for a place to keep backups and returns the app's own folder in it.
 *
 * Android only lets an app write to shared storage where the user allowed it,
 * so the first save needs one tap on "Usar esta carpeta". Picking Documents
 * creates `Documents/Weight Control`; picking a folder already named that uses it.
 */
export async function chooseBackupFolder(): Promise<Directory> {
  let picked: Directory;
  try {
    picked = await Directory.pickDirectoryAsync(DOCUMENTS_URI);
  } catch {
    // The picker rejects when dismissed; there is no separate cancel signal.
    throw new PickerCancelledError();
  }
  if (picked.name === BACKUP_FOLDER_NAME) return picked;

  const existing = picked
    .list()
    .find((entry) => entry instanceof Directory && entry.name === BACKUP_FOLDER_NAME);
  return (existing as Directory | undefined) ?? picked.createDirectory(BACKUP_FOLDER_NAME);
}

export interface SavedBackup {
  folderUri: string;
  fileName: string;
}

/**
 * Rewrites the backup file in the backup folder, asking for a folder only when
 * none was granted yet (or it was deleted). With `silent`, never opens the picker.
 */
export async function saveBackupToFolder(
  snapshot: BackupSnapshot,
  folderUri: string | null,
  { silent = false }: { silent?: boolean } = {}
): Promise<SavedBackup | null> {
  const name = backupFileName(snapshot);
  const payload = serialize(snapshot);

  if (Platform.OS === 'web') {
    if (silent) return null;
    downloadOnWeb(payload, name);
    return { folderUri: '', fileName: name };
  }

  let folder = openFolder(folderUri);
  if (!folder) {
    if (silent) return null;
    folder = await chooseBackupFolder();
  }

  // Shared storage can neither rename nor reliably truncate, and creating a name
  // that exists yields "name (1).json"; so the old file goes right before the new
  // one is written. The data itself stays in the app if this is interrupted.
  for (const entry of folder.list()) {
    if (entry instanceof File && entry.name === name) entry.delete();
  }
  folder.createFile(name, 'application/json').write(payload);

  removeLegacyBackups(folder);
  return { folderUri: folder.uri, fileName: name };
}

function removeLegacyBackups(folder: Directory): void {
  for (const entry of folder.list()) {
    if (!(entry instanceof File) || !isLegacyBackupFileName(entry.name)) continue;
    try {
      entry.delete();
    } catch {
      // A leftover copy is harmless; the next save tries again.
    }
  }
}

/** Hands the file to the share sheet: WhatsApp, correo, Drive, etc. */
export async function shareBackup(snapshot: BackupSnapshot): Promise<void> {
  const name = backupFileName(snapshot);

  if (Platform.OS === 'web') {
    downloadOnWeb(serialize(snapshot), name);
    return;
  }

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Este dispositivo no permite compartir archivos');
  }

  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(serialize(snapshot));

  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    dialogTitle: 'Compartir respaldo',
    UTI: 'public.json',
  });
}

/** Opens the system file picker and validates the chosen backup. */
export async function pickBackupFile(folderUri: string | null): Promise<BackupSnapshot> {
  // Files received over WhatsApp or mail often lose their JSON MIME type, so
  // anything can be picked and the content decides.
  const picked = await File.pickFileAsync({
    mimeTypes: '*/*',
    initialUri: folderUri ?? DOCUMENTS_URI,
  });
  if (picked.canceled) throw new PickerCancelledError();

  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_BYTES) {
    throw new Error('El archivo es demasiado grande para ser un respaldo.');
  }
  return parseBackup(await file.text());
}

export function canPickFiles(): boolean {
  return Platform.OS !== 'web';
}

function downloadOnWeb(payload: string, name: string): void {
  const url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}
