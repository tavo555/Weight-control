import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { canPickFiles } from '@/data/export/backupFiles';
import type { ProfileDraft } from '@/domain/entities/profile';
import { Button } from '@/presentation/components/Button';
import { ProfileForm } from '@/presentation/components/ProfileForm';
import { colors, spacing, typography } from '@/presentation/theme';
import { confirmImport, reportBackupError } from '@/presentation/utils/backupDialogs';
import { useBackup } from '@/presentation/viewmodels/useBackup';
import { useProfile } from '@/presentation/viewmodels/useProfile';

export default function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { createProfile } = useProfile();
  const { busy, pickFile, importSnapshot } = useBackup();

  const handleSubmit = async (draft: ProfileDraft) => {
    await createProfile(draft);
    router.replace('/dashboard');
  };

  const handleImport = async () => {
    try {
      const { snapshot, summary } = await pickFile();
      confirmImport(summary, () =>
        importSnapshot(snapshot)
          .then(() => router.replace('/dashboard'))
          .catch(reportBackupError)
      );
    } catch (error) {
      reportBackupError(error);
    }
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.xl }]}>
        <Text style={styles.title}>Empecemos</Text>
        <Text style={styles.subtitle}>
          Tus datos se guardan solo en este dispositivo. Desde Ajustes puedes guardar un respaldo
          en archivo o compartirlo.
        </Text>
        {canPickFiles() && (
          <Button
            label="Cargar un respaldo"
            icon="folder-open-outline"
            variant="secondary"
            onPress={() => void handleImport()}
            loading={busy === 'import'}
            style={styles.restore}
          />
        )}
      </View>

      <ProfileForm submitLabel="Crear perfil" onSubmit={handleSubmit} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.xs,
  },
  title: {
    ...typography.display,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
  },
  restore: {
    marginTop: spacing.md,
  },
});
