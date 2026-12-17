import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import type { ActivitySource, CalorieBudget, GoalDirection } from '@/domain/usecases/calorieBudget';
import { BreakdownLine } from '@/presentation/components/BreakdownLine';
import { CalorieBar } from '@/presentation/components/CalorieBar';
import { RatingTag, ratingTint } from '@/presentation/components/RatingTag';
import { colors, spacing, typography } from '@/presentation/theme';
import { formatLongDate, fromIsoDate } from '@/presentation/utils/date';
import { formatKcal, formatSigned } from '@/presentation/utils/format';

const ADJUSTMENT_LABEL: Record<GoalDirection, string> = {
  LOSE: 'Déficit para tu meta',
  GAIN: 'Extra para tu meta',
  MAINTAIN: 'Sin ajuste (mantener)',
};

function activityCaption(budget: CalorieBudget, isToday: boolean): string {
  const usual =
    budget.usualActiveKcal != null ? `tu promedio es ${formatKcal(budget.usualActiveKcal)}` : null;
  const captions: Record<ActivitySource, string> = {
    MEASURED: [isToday ? 'lo que llevas hoy según tu reloj' : 'según tu reloj', isToday ? usual : null]
      .filter(Boolean)
      .join(' · '),
    USUAL: 'tu promedio: el reloj no reportó actividad de este día',
    NONE: 'sin datos del reloj',
  };
  return captions[budget.activitySource];
}

function clockTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' });
}

function adjustmentCaption(budget: CalorieBudget): string | undefined {
  if (budget.minimumKcal != null) {
    const floor = budget.floorIsBasal
      ? 'para no comer menos que tu gasto en reposo'
      : `para no bajar de ${formatKcal(budget.minimumKcal)} kcal, el mínimo seguro`;
    const rises =
      budget.direction === 'LOSE' && budget.deficit
        ? ` · la meta empieza a subir cuando tu actividad pase de ${formatKcal(budget.minimumKcal - budget.basalKcal + budget.deficit.kcal)} kcal`
        : '';
    return `limitado ${floor}${rises}`;
  }
  const plan = budget.deficit;
  if (budget.direction !== 'LOSE' || !plan) return undefined;

  const share = `${Math.round(plan.pct)} % de tu gasto habitual (${formatKcal(plan.usualBurnKcal)})`;
  const eta = plan.etaDay ? `llegarías el ${formatLongDate(fromIsoDate(plan.etaDay).getTime())}` : null;
  const parts = {
    FIXED: [share, 'elegido por ti', eta],
    FROM_DATE: [share, 'para tu fecha meta', eta],
    DEFAULT: [share, 'elige una fecha en tu perfil'],
  }[plan.source];
  if (plan.limited) parts.push('limitado al máximo saludable');
  return parts.filter(Boolean).join(' · ');
}

/** What the day's rating means in numbers: what is left, or how far past the target and why. */
function statusLines(budget: CalorieBudget, isToday: boolean): { title: string; detail: string | null } {
  const overTarget = `Te pasaste de tu meta por ${formatKcal(budget.eatenKcal - budget.targetKcal)} kcal`;
  const balance = budget.eatenKcal - budget.burnedKcal;
  const soFar = isToday ? ' hasta ahora' : '';

  switch (budget.rating) {
    case 'LIGHT_DEFICIT':
      return {
        title: overTarget,
        detail: `Déficit menor: aun así comiste ${formatKcal(-balance)} kcal menos de lo que gastaste${soFar}. Bajas, pero menos de lo planeado.`,
      };
    case 'MAINTENANCE':
      return {
        title: overTarget,
        detail: `Mantenimiento: comiste casi lo mismo que gastaste${soFar} (${formatSigned(balance, 0)} kcal, dentro del margen de ±10 %).`,
      };
    case 'SURPLUS':
      return {
        title: overTarget,
        detail: `Superávit: comiste ${formatKcal(balance)} kcal más de lo que gastaste${soFar}, por encima del margen de 10 %.`,
      };
    default:
      return {
        title: `${isToday ? 'Te quedan' : 'Quedaron'} ${formatKcal(budget.remainingKcal)} kcal`,
        detail: null,
      };
  }
}

/**
 * "Llevas X de Y kcal" with a progress bar and the sum behind the target, so the
 * number is never a mystery: basal + activity ± the goal's adjustment.
 */
export function CalorieBudgetView({
  budget,
  steps,
  isToday,
  syncedAt,
}: {
  budget: CalorieBudget;
  steps: number | null;
  isToday: boolean;
  syncedAt: number | null;
}) {
  const tint = ratingTint(budget.rating);
  const status = statusLines(budget, isToday);

  return (
    <View>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{isToday ? 'Llevas' : 'Comiste'}</Text>
        <RatingTag rating={budget.rating} emptyLabel="Sin registro" />
      </View>
      <View style={styles.totalRow}>
        <Text style={styles.total}>{formatKcal(budget.eatenKcal)}</Text>
        <Text style={styles.of}>de {formatKcal(budget.targetKcal)} kcal</Text>
      </View>

      <CalorieBar
        eatenKcal={budget.eatenKcal}
        targetKcal={budget.targetKcal}
        burnedKcal={budget.burnedKcal}
      />

      <Text style={[styles.remaining, { color: tint }]}>{status.title}</Text>
      {status.detail && <Text style={styles.statusDetail}>{status.detail}</Text>}

      <View style={styles.breakdown}>
        <BreakdownLine label="Gasto en reposo" value={`${formatKcal(budget.basalKcal)}`} />
        <BreakdownLine
          label="Actividad"
          caption={activityCaption(budget, isToday)}
          value={`+${formatKcal(budget.activeKcal)}`}
        />
        <BreakdownLine
          label={ADJUSTMENT_LABEL[budget.direction]}
          caption={adjustmentCaption(budget)}
          value={budget.adjustmentKcal === 0 ? '0' : `${budget.adjustmentKcal > 0 ? '+' : '−'}${formatKcal(Math.abs(budget.adjustmentKcal))}`}
        />
        <View style={styles.sumDivider} />
        <BreakdownLine label="Meta del día" value={`${formatKcal(budget.targetKcal)} kcal`} strong />
      </View>

      {steps != null && steps > 0 && (
        <View style={styles.steps}>
          <Ionicons name="footsteps-outline" size={14} color={colors.textMuted} />
          <Text style={styles.stepsText}>
            {`${steps.toLocaleString('es-MX')} pasos ${isToday ? 'hoy' : 'ese día'}, según tu reloj`}
          </Text>
        </View>
      )}
      {isToday && (
        <Text style={styles.hint}>
          {budget.minimumKcal != null
            ? 'Tu meta no baja de ese mínimo. El déficit es fijo todo el día: en cuanto tu actividad lo cubra, cada caloría que quemes moviéndote es una más que puedes comer.'
            : 'El déficit es fijo todo el día, así que cada caloría que quemas moviéndote es una más que puedes comer.'}
          {syncedAt != null ? ` Datos del reloj al ${clockTime(syncedAt)}.` : ''}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  label: {
    ...typography.label,
    color: colors.textSecondary,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  total: {
    ...typography.display,
    color: colors.textPrimary,
  },
  of: {
    ...typography.heading,
    color: colors.textMuted,
  },
  remaining: {
    ...typography.label,
    marginTop: spacing.sm,
  },
  statusDetail: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 17,
  },
  breakdown: {
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  sumDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  steps: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  stepsText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  hint: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
});
