import { StyleSheet, Text, View } from 'react-native';

import { METRICS, formatMetric } from '@/domain/entities/measurement';
import type { GoalProjection } from '@/domain/usecases/goalProjection';
import { MIN_WEIGH_IN_DAYS, MIN_WEIGH_IN_SPAN_DAYS } from '@/domain/usecases/linearFit';
import { Card } from '@/presentation/components/Card';
import { colors, radius, spacing, typography } from '@/presentation/theme';
import { formatLongDate } from '@/presentation/utils/date';

const STATUS_COPY: Record<GoalProjection['status'], string> = {
  REACHED: '¡Meta alcanzada!',
  ON_TRACK: 'Vas en camino',
  MOVING_AWAY: 'Te estás alejando',
  STALLED: 'Tendencia plana',
  NEEDS_DATA: 'Faltan pesajes',
};

function missingWeighIns({ readingDays, spanDays }: GoalProjection): string {
  const soFar =
    readingDays === 1
      ? 'En el último mes tienes 1 pesaje.'
      : `En el último mes tienes ${readingDays} pesajes, con ${spanDays} ${spanDays === 1 ? 'día' : 'días'} entre el primero y el último.`;
  return `${soFar} Para calcular tu ritmo y una fecha hacen falta al menos ${MIN_WEIGH_IN_DAYS}, con ${MIN_WEIGH_IN_SPAN_DAYS / 7} semanas o más entre el primero y el último.`;
}

export function GoalCard({ projection }: { projection: GoalProjection }) {
  const definition = METRICS[projection.goal.metric];
  const { status, remaining, daysRemaining, etaAt } = projection;

  return (
    <Card title="Meta" subtitle={STATUS_COPY[status]}>
      <View style={styles.headline}>
        <Text style={styles.current}>
          {formatMetric(projection.current, projection.goal.metric)}
        </Text>
        <Text style={styles.arrow}>→</Text>
        <Text style={styles.target}>
          {formatMetric(projection.goal.target, projection.goal.metric)}
        </Text>
        <Text style={styles.unit}>{definition.unit}</Text>
      </View>

      <Text style={styles.detail}>
        {status === 'REACHED'
          ? `Estás en tu ${definition.label.toLowerCase()} objetivo.`
          : `Te faltan ${Math.abs(remaining).toFixed(definition.precision)} ${definition.unit}.`}
      </Text>

      {status === 'ON_TRACK' && etaAt != null && daysRemaining != null && (
        <View style={styles.eta}>
          <Text style={styles.etaLabel}>Al ritmo del último mes llegarías el</Text>
          <Text style={styles.etaValue}>{formatLongDate(etaAt)}</Text>
          <Text style={styles.etaCaption}>
            En {daysRemaining} días. La proyección es lineal, y el progreso suele frenarse al
            acercarse, así que tómalo como el mejor caso.
          </Text>
        </View>
      )}

      {status === 'MOVING_AWAY' && (
        <Text style={styles.warning}>
          En el último mes tu tendencia va en dirección contraria a la meta, así que no hay fecha
          que proyectar.
        </Text>
      )}

      {status === 'STALLED' && (
        <Text style={styles.warning}>
          En el último mes tu tendencia está demasiado plana para extrapolar una fecha.
        </Text>
      )}

      {status === 'NEEDS_DATA' && <Text style={styles.warning}>{missingWeighIns(projection)}</Text>}
    </Card>
  );
}

const styles = StyleSheet.create({
  headline: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  current: {
    ...typography.title,
    color: colors.textPrimary,
  },
  arrow: {
    ...typography.heading,
    color: colors.textMuted,
  },
  target: {
    ...typography.title,
    color: colors.accent,
  },
  unit: {
    ...typography.caption,
    color: colors.textMuted,
  },
  detail: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  eta: {
    marginTop: spacing.md,
    backgroundColor: colors.accentSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 2,
  },
  etaLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  etaValue: {
    ...typography.heading,
    color: colors.accentStrong,
  },
  etaCaption: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 17,
    marginTop: spacing.xs,
  },
  warning: {
    ...typography.caption,
    color: colors.textSecondary,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginTop: spacing.md,
    lineHeight: 17,
  },
});
