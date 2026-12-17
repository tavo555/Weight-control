import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { DaySummary, UnratedReason } from '@/domain/usecases/dailyBalance';
import { RatingTag } from '@/presentation/components/RatingTag';
import { colors, radius, spacing, typography } from '@/presentation/theme';
import { fromIsoDate, relativeDayLabel } from '@/presentation/utils/date';
import { formatKcal, formatSigned } from '@/presentation/utils/format';

const UNRATED_LABEL: Record<UnratedReason, string> = {
  NO_FOOD: 'Sin registro',
  NO_EXPENDITURE: 'Sin gasto',
};

function burnedLine(summary: DaySummary): string | null {
  const { burnedKcal, burnedSource, basalKcal, activeKcal, inProgress } = summary;
  if (burnedKcal == null) return null;
  if (burnedSource === 'USUAL') return `~${formatKcal(burnedKcal)} gasto usual: el reloj no reportó actividad`;

  const verb = inProgress ? 'Llevas gastadas' : 'Gastaste';
  return basalKcal != null && activeKcal != null
    ? `${verb} ${formatKcal(burnedKcal)}: reposo ${formatKcal(basalKcal)} + actividad ${formatKcal(activeKcal)}`
    : `${verb} ${formatKcal(burnedKcal)}`;
}

/** Tapping it opens that day in the food tab, with everything logged and edited. */
export function DayRow({ summary, onPress }: { summary: DaySummary; onPress: () => void }) {
  const { rating, unratedReason, intakeKcal, targetKcal, balanceKcal, inProgress } = summary;
  const burned = burnedLine(summary);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Abre lo que registraste ese día"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
      <View style={styles.main}>
        <Text style={styles.day}>
          {relativeDayLabel(fromIsoDate(summary.day).getTime())}
          {inProgress ? <Text style={styles.inProgress}> · en curso</Text> : null}
        </Text>
        <Text style={styles.meta}>
          {targetKcal != null
            ? `Comiste ${formatKcal(intakeKcal)} de ${formatKcal(targetKcal)} kcal`
            : `Comiste ${formatKcal(intakeKcal)} kcal`}
        </Text>
        {burned && <Text style={styles.detail}>{burned}</Text>}
        {balanceKcal != null && (
          <Text style={styles.detail}>{`${formatSigned(balanceKcal, 0)} kcal contra lo gastado`}</Text>
        )}
        {summary.steps != null && summary.steps > 0 && (
          <View style={styles.steps}>
            <Ionicons name="footsteps-outline" size={13} color={colors.textMuted} />
            <Text style={styles.detail}>{`${summary.steps.toLocaleString('es-MX')} pasos`}</Text>
          </View>
        )}
      </View>

      <RatingTag rating={rating} emptyLabel={unratedReason ? UNRATED_LABEL[unratedReason] : '—'} />
      <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  rowPressed: {
    opacity: 0.7,
  },
  main: {
    flex: 1,
    gap: 2,
  },
  day: {
    ...typography.heading,
    color: colors.textPrimary,
  },
  inProgress: {
    ...typography.caption,
    color: colors.textMuted,
  },
  meta: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  detail: {
    ...typography.caption,
    color: colors.textMuted,
  },
  steps: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
