import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ageInYears, type ProfileDraft, type UserProfile } from '@/domain/entities/profile';
import { resolvePlan, type DeficitPlan } from '@/domain/usecases/calorieBudget';
import { Button } from '@/presentation/components/Button';
import { Card } from '@/presentation/components/Card';
import { BackupCard } from '@/presentation/components/BackupCard';
import { DashboardCardsCard } from '@/presentation/components/DashboardCardsCard';
import { HealthConnectCard } from '@/presentation/components/HealthConnectCard';
import { ProfileForm } from '@/presentation/components/ProfileForm';
import { useAppData } from '@/presentation/providers/AppDataProvider';
import { colors, spacing, typography } from '@/presentation/theme';
import { formatLongDate, fromIsoDate } from '@/presentation/utils/date';
import { confirmAction } from '@/presentation/utils/dialogs';
import { formatKcal } from '@/presentation/utils/format';
import { useMeasurements } from '@/presentation/viewmodels/useMeasurements';
import { usePlanInputs } from '@/presentation/viewmodels/usePlanInputs';
import { useProfile } from '@/presentation/viewmodels/useProfile';

const GENDER_LABELS: Record<string, string> = {
  MALE: 'Hombre',
  FEMALE: 'Mujer',
  OTHER: 'Otro',
};

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, updateProfile } = useProfile();
  const { measurements } = useMeasurements();
  const { maintenance } = useAppData();
  const { inputs: planInputs } = usePlanInputs();

  const [editing, setEditing] = useState(false);

  const handleUpdate = async (draft: ProfileDraft) => {
    await updateProfile(draft);
    setEditing(false);
  };

  const handleClearHistory = () => {
    if (!profile) return;
    confirmAction(
      'Borrar los datos',
      'Se eliminarán tus mediciones, tu registro de comida y la energía importada. Tu perfil, tus metas y Mis alimentos se conservan. No se puede deshacer.',
      'Borrar',
      () => void maintenance.clearHistory(profile.profileId),
      true
    );
  };

  const handleDeleteEverything = () => {
    confirmAction(
      'Borrar todo, perfil incluido',
      'Se eliminará también tu perfil y volverás a la pantalla inicial. No se puede deshacer.',
      'Borrar',
      () => {
        // Without a profile the tabs have nothing to show, so start over.
        void maintenance.clearEverything().then(() => router.replace('/onboarding'));
      },
      true
    );
  };

  if (editing && profile) {
    return (
      <ProfileForm
        initial={profile}
        submitLabel="Guardar cambios"
        onSubmit={handleUpdate}
        planInputs={planInputs}
      />
    );
  }

  const age = profile ? ageInYears(profile.dateOfBirth) : null;
  const deficit = profile ? resolvePlan(profile, planInputs).deficit : null;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxl }]}
      showsVerticalScrollIndicator={false}>
      <Card title="Perfil">
        <View style={styles.rows}>
          <DetailRow label="Nombre" value={profile?.displayName ?? '—'} />
          <DetailRow label="Estatura" value={profile ? `${profile.heightCm} cm` : '—'} />
          <DetailRow
            label="Género"
            value={profile ? (GENDER_LABELS[profile.gender] ?? 'Otro') : '—'}
          />
          <DetailRow
            label="Nacimiento"
            value={
              profile
                ? `${formatLongDate(new Date(`${profile.dateOfBirth}T00:00:00`).getTime())}${
                    age != null ? ` · ${age} años` : ''
                  }`
                : '—'
            }
          />
          <DetailRow label="Meta" value={describeGoal(profile)} />
          {deficit && (
            <DetailRow label="Déficit" value={describeDeficit(deficit, profile?.deficitPct ?? null)} />
          )}
        </View>
        <Button
          label="Editar perfil"
          variant="secondary"
          onPress={() => setEditing(true)}
          style={styles.action}
        />
      </Card>

      <DashboardCardsCard
        profile={profile}
        onReorder={() => router.navigate({ pathname: '/dashboard', params: { edit: '1' } })}
      />

      <Card
        title="Mis alimentos"
        subtitle="Lo que comes seguido, con los datos de su etiqueta, para agregarlo sin Gemini.">
        <Button
          label="Ver mis alimentos"
          icon="nutrition-outline"
          variant="secondary"
          onPress={() => router.push('/my-foods')}
          style={styles.action}
        />
      </Card>

      <Card
        title="Diccionario"
        subtitle="Qué significa cada dato: IMC, masa magra, músculo, déficit…">
        <Button
          label="Ver definiciones"
          icon="book-outline"
          variant="secondary"
          onPress={() => router.push('/glossary')}
          style={styles.action}
        />
      </Card>

      <HealthConnectCard />

      <BackupCard />

      <Card title="Datos locales">
        <View style={styles.rows}>
          <DetailRow label="Mediciones guardadas" value={String(measurements.length)} />
        </View>
        <Button
          label="Borrar datos, conservar perfil"
          variant="secondary"
          onPress={handleClearHistory}
          style={styles.action}
        />
        <Button
          label="Borrar todo, perfil incluido"
          variant="danger"
          onPress={handleDeleteEverything}
          style={styles.action}
        />
      </Card>
    </ScrollView>
  );
}

function describeGoal(profile: UserProfile | null): string {
  if (!profile) return '—';
  const target =
    profile.goalWeightKg != null
      ? `${profile.goalWeightKg} kg`
      : profile.goalBodyFatPct != null
        ? `${profile.goalBodyFatPct} % de grasa`
        : null;
  if (!target) return 'Sin meta';
  return profile.goalDate
    ? `${target} para el ${formatLongDate(fromIsoDate(profile.goalDate).getTime())}`
    : `${target}, sin fecha`;
}

function describeDeficit(deficit: DeficitPlan, chosenPct: number | null): string {
  const applied = `${Math.round(deficit.pct)} % (${formatKcal(deficit.kcal)} kcal al día)`;
  if (deficit.source === 'FIXED') {
    return deficit.limited
      ? `${chosenPct} % elegido, limitado a ${applied}`
      : `${applied}, elegido por ti`;
  }
  if (deficit.source === 'FROM_DATE') {
    return `${applied}, según tu fecha${deficit.limited ? ', el máximo saludable' : ''}`;
  }
  return `${applied}, automático`;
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
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  rows: {
    gap: spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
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
  action: {
    marginTop: spacing.md,
  },
});
