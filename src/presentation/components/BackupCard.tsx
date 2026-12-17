import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { BACKUP_FOLDER_NAME, canPickFiles } from '@/data/export/backupFiles';
import { Button } from '@/presentation/components/Button';
import { Card } from '@/presentation/components/Card';
import { colors, radius, spacing, typography } from '@/presentation/theme';
import { formatDateTime } from '@/presentation/utils/date';
import { confirmImport, reportBackupError } from '@/presentation/utils/backupDialogs';
import { notify } from '@/presentation/utils/dialogs';
import { useBackup } from '@/presentation/viewmodels/useBackup';

export function BackupCard() {
  const { status, busy, saveNow, changeFolder, share, pickFile, importSnapshot } = useBackup();
  const hasFolder = status.folderUri != null;

  const handleSave = async (choose: boolean) => {
    const firstTime = !hasFolder;
    try {
      const name = await (choose ? changeFolder() : saveNow());
      notify(
        'Respaldo guardado',
        firstTime || choose
          ? `Se guardó ${name} en la carpeta "${BACKUP_FOLDER_NAME}". Desde ahora ese mismo archivo se actualiza solo cada vez que salgas de la app con cambios.`
          : `Se actualizó ${name}.`
      );
    } catch (error) {
      reportBackupError(error);
    }
  };

  const handleShare = async () => {
    try {
      await share();
    } catch (error) {
      reportBackupError(error);
    }
  };

  const handleImport = async () => {
    try {
      const { snapshot, summary } = await pickFile();
      confirmImport(summary, () =>
        importSnapshot(snapshot)
          .then(() => notify('Respaldo cargado', 'Tus datos se reemplazaron con los del archivo.'))
          .catch(reportBackupError)
      );
    } catch (error) {
      reportBackupError(error);
    }
  };

  return (
    <Card title="Respaldo" subtitle="Tus datos viven solo en este teléfono">
      <View style={styles.rows}>
        <DetailRow
          label="Último respaldo"
          value={status.lastExportedAt ? formatDateTime(status.lastExportedAt) : 'Nunca'}
        />
        <DetailRow
          label="Cambios sin respaldar"
          value={status.hasUnsavedChanges ? 'Sí' : 'No'}
        />
        <DetailRow
          label="Respaldo automático"
          value={hasFolder ? `Activo, en "${BACKUP_FOLDER_NAME}"` : 'Sin activar'}
        />
      </View>

      {!hasFolder && canPickFiles() && (
        <View style={styles.notice}>
          <Ionicons name="information-circle-outline" size={16} color={colors.accent} />
          <Text style={styles.noticeText}>
            La primera vez, Android te pide confirmar dónde guardar: se abre en Documentos y solo
            tocas “Usar esta carpeta”. La app crea ahí la carpeta “{BACKUP_FOLDER_NAME}” y desde
            entonces respalda sola cada vez que sales con cambios. Es un solo archivo con tu
            nombre, que se actualiza cada vez.
          </Text>
        </View>
      )}

      <Button
        label={hasFolder ? 'Respaldar ahora' : 'Activar respaldo automático'}
        icon="download-outline"
        onPress={() => void handleSave(false)}
        loading={busy === 'save'}
        style={styles.action}
      />
      <Button
        label="Compartir (WhatsApp, correo…)"
        icon="share-outline"
        variant="secondary"
        onPress={() => void handleShare()}
        loading={busy === 'share'}
        style={styles.action}
      />
      {canPickFiles() && (
        <Button
          label="Cargar un respaldo"
          icon="folder-open-outline"
          variant="secondary"
          onPress={() => void handleImport()}
          loading={busy === 'import'}
          style={styles.action}
        />
      )}
      {hasFolder && (
        <Button
          label="Cambiar carpeta"
          variant="secondary"
          onPress={() => void handleSave(true)}
          loading={busy === 'folder'}
          style={styles.action}
        />
      )}
    </Card>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  rows: {
    gap: spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  detailLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  detailValue: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },
  notice: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.accentSoft,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  noticeText: {
    ...typography.caption,
    color: colors.textSecondary,
    flex: 1,
    lineHeight: 17,
  },
  action: {
    marginTop: spacing.md,
  },
});
