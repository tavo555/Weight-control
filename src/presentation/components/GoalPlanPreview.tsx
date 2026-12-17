import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import {
  DEFAULT_DEFICIT_PCT,
  GAIN_SURPLUS_KCAL,
  type ResolvedPlan,
} from '@/domain/usecases/calorieBudget';
import { colors, radius, spacing, typography } from '@/presentation/theme';
import { formatLongDate, fromIsoDate } from '@/presentation/utils/date';
import { formatKcal } from '@/presentation/utils/format';

function longDate(day: string): string {
  return formatLongDate(fromIsoDate(day).getTime());
}

/** What the goal settings being edited mean in calories and dates, before saving. */
export function GoalPlanPreview({
  plan,
  goalDate,
  hasInputs,
}: {
  plan: ResolvedPlan;
  goalDate: string | null;
  hasInputs: boolean;
}) {
  if (!plan.goal) {
    return <Note>Pon una meta de peso o de grasa para calcular tu plan.</Note>;
  }
  if (!hasInputs) {
    return (
      <Note>
        Cuando registres tu peso, aquí verás el déficit que necesitas y la fecha en que llegarías.
      </Note>
    );
  }
  if (plan.direction === 'MAINTAIN') {
    return <Note>Ya estás en tu meta: la meta diaria es lo que gastas, para mantenerte.</Note>;
  }
  if (plan.direction === 'GAIN') {
    return (
      <Note>{`Tu meta es subir: la app suma ${GAIN_SURPLUS_KCAL} kcal a lo que gastas cada día.`}</Note>
    );
  }

  const deficit = plan.deficit;
  if (!deficit) return null;

  const target =
    plan.goal.metric === 'weightKg' ? `${plan.goal.target} kg` : `${plan.goal.target} % de grasa`;
  const requiredKcal =
    deficit.requiredPct != null ? (deficit.requiredPct / 100) * deficit.usualBurnKcal : null;
  const unsafe = deficit.requiredPct != null && deficit.requiredPct > deficit.maxSafePct + 0.01;
  const floor = deficit.floorIsBasal
    ? `menos que tu gasto en reposo (${formatKcal(deficit.floorKcal)} kcal)`
    : `menos de ${formatKcal(deficit.floorKcal)} kcal al día`;

  if (deficit.maxSafePct < 1) {
    return (
      <View style={styles.box}>
        <View style={styles.warning}>
          <Ionicons name="warning-outline" size={16} color={colors.warning} />
          <Text style={styles.warningText}>
            {`Con tu actividad de siempre no hay margen para un déficit sin comer ${floor}. Para bajar, el déficit tiene que salir de moverte más: lo que actives por encima de tu promedio es lo que bajas.`}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.box}>
      {goalDate && requiredKcal != null && (
        <Text style={styles.text}>
          {`Para llegar a ${target} el ${longDate(goalDate)} necesitas un déficit de ${formatKcal(requiredKcal)} kcal al día: ${Math.round(deficit.requiredPct ?? 0)} % de tu gasto habitual (${formatKcal(deficit.usualBurnKcal)} kcal).`}
        </Text>
      )}

      {unsafe && (
        <View style={styles.warning}>
          <Ionicons name="warning-outline" size={16} color={colors.warning} />
          <Text style={styles.warningText}>
            {`Es más de lo saludable. Lo máximo para ti es ${Math.round(deficit.maxSafePct)} %: nunca más de 25 % de tu gasto ni comer ${floor}. Elige una fecha más lejana o muévete más: más actividad habitual da más margen.`}
          </Text>
        </View>
      )}

      {deficit.source === 'DEFAULT' && (
        <Text style={styles.text}>
          {`Sin fecha meta, la app usa ${Math.round(deficit.pct)} %${deficit.limited ? ` (${DEFAULT_DEFICIT_PCT} % pasaría del máximo saludable)` : ''}. Elige una fecha para que te sugiera el déficit justo.`}
        </Text>
      )}

      {deficit.source === 'FIXED' && deficit.limited && (
        <Text style={styles.text}>
          {`Ese porcentaje se limita a ${Math.round(deficit.maxSafePct)} % para no pasar del máximo saludable.`}
        </Text>
      )}

      <Text style={[styles.text, styles.strong]}>
        {`Con ${Math.round(deficit.pct)} % (${formatKcal(deficit.kcal)} kcal al día) bajarías unos ${deficit.kgPerWeek.toFixed(2)} kg de grasa por semana${deficit.etaDay ? ` y llegarías el ${longDate(deficit.etaDay)}` : ''}.`}
      </Text>
    </View>
  );
}

function Note({ children }: { children: string }) {
  return (
    <View style={styles.box}>
      <Text style={styles.text}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    gap: spacing.sm,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
    padding: spacing.md,
  },
  text: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  strong: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  warning: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  warningText: {
    ...typography.caption,
    color: colors.warning,
    flex: 1,
    lineHeight: 17,
  },
});
