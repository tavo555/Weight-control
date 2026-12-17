import { StyleSheet, Text, View } from 'react-native';

import { MIN_WEIGH_IN_DAYS, MIN_WEIGH_IN_SPAN_DAYS } from '@/domain/usecases/linearFit';
import {
  MIN_LOGGED_DAYS,
  OBSERVED_WINDOW_DAYS,
  type EstimateCheck,
  type ObservedMaintenance,
} from '@/domain/usecases/observedMaintenance';
import { BreakdownLine } from '@/presentation/components/BreakdownLine';
import { colors, spacing, typography } from '@/presentation/theme';
import { formatKcal, formatSigned } from '@/presentation/utils/format';

type Ready = Extract<ObservedMaintenance, { status: 'READY' }>;

const WINDOW_WEEKS = OBSERVED_WINDOW_DAYS / 7;

function dayCount(count: number): string {
  return `${count} ${count === 1 ? 'día' : 'días'}`;
}

function storesLine(fromStoresKcal: number): { label: string; value: string } {
  if (fromStoresKcal > 0) {
    return { label: 'Salió de tus reservas', value: `+${formatKcal(fromStoresKcal)}` };
  }
  if (fromStoresKcal < 0) {
    return { label: 'Se guardó en tus reservas', value: `−${formatKcal(-fromStoresKcal)}` };
  }
  return { label: 'Tus reservas', value: '0' };
}

function weightCaption(weeklyChangeKg: number): string {
  const kg = Math.abs(weeklyChangeKg).toFixed(2);
  if (kg === '0.00') return 'tu peso casi no se movió';
  return `tu peso ${weeklyChangeKg < 0 ? 'bajó' : 'subió'} ${kg} kg por semana`;
}

const VERDICTS: Record<EstimateCheck, string> = {
  FITS: 'Cae dentro de tu rango, que ya es de ±10 % o menos: la estimación va bien.',
  UNDER: 'Queda abajo de tu rango: la estimación de la app se queda corta.',
  OVER: 'Queda arriba de tu rango: la estimación de la app se pasa.',
  UNCLEAR:
    'Cae dentro de tu rango, pero el rango todavía es de más de ±10 %, así que aún no se puede saber si va bien. Se cierra conforme te pesas más.',
};

function comparison(kcal: number, estimatedKcal: number, check: EstimateCheck): string {
  const difference = kcal - estimatedKcal;
  const pct = Math.round((difference / estimatedKcal) * 100);
  const share = pct === 0 ? 'menos de 1 %' : `${formatSigned(pct, 0)} %`;
  const figures =
    difference === 0
      ? `Lo mismo que estimó la app esos días (${formatKcal(estimatedKcal)} kcal).`
      : `Según tu peso gastas ${formatKcal(Math.abs(difference))} kcal ${difference > 0 ? 'más' : 'menos'} de lo que estimó la app esos días (${formatKcal(estimatedKcal)} kcal, ${share}).`;
  return `${figures} ${VERDICTS[check]}`;
}

function Figures({ observed }: { observed: Ready }) {
  const stores = storesLine(observed.fromStoresKcal);
  const notes = [
    observed.skippedDays > 0
      ? `No cuenta ${dayCount(observed.skippedDays)} con menos de la mitad de lo que gastaste: casi siempre falta algo por registrar.`
      : null,
    'El rango solo cuenta cuánto varía tu peso de un día a otro: si no registras todo lo que comes, la cifra sale más baja. No cambia tu meta.',
  ];

  return (
    <>
      <View style={styles.breakdown}>
        <BreakdownLine
          label="Comiste en promedio"
          caption={`${dayCount(observed.loggedDays)} con comida en las últimas ${WINDOW_WEEKS} semanas`}
          value={formatKcal(observed.intakeKcal)}
        />
        <BreakdownLine
          label={stores.label}
          caption={weightCaption(observed.weeklyChangeKg)}
          value={stores.value}
        />
        <View style={styles.divider} />
        <BreakdownLine
          label="Tu mantenimiento"
          caption={`entre ${formatKcal(observed.lowKcal)} y ${formatKcal(observed.highKcal)}, con 95 % de confianza`}
          value={`${formatKcal(observed.kcal)} kcal`}
          strong
        />
      </View>
      {observed.estimatedKcal != null && observed.estimateCheck != null && (
        <Text style={styles.detail}>
          {comparison(observed.kcal, observed.estimatedKcal, observed.estimateCheck)}
        </Text>
      )}
      <Text style={styles.hint}>{notes.filter(Boolean).join(' ')}</Text>
    </>
  );
}

function Missing({ observed }: { observed: ObservedMaintenance }) {
  const skipped =
    observed.skippedDays > 0
      ? `; no ${observed.skippedDays === 1 ? 'cuenta' : 'cuentan'} ${dayCount(observed.skippedDays)} con menos de la mitad de lo que gastaste`
      : '';
  const needs = [
    observed.loggedDays < MIN_LOGGED_DAYS
      ? `Tu comida registrada ${MIN_LOGGED_DAYS} días de las últimas ${WINDOW_WEEKS} semanas: llevas ${observed.loggedDays}${skipped}.`
      : null,
    observed.weighInDays < MIN_WEIGH_IN_DAYS
      ? `Pesarte al menos ${MIN_WEIGH_IN_DAYS} días en ese tiempo: llevas ${observed.weighInDays}.`
      : null,
    observed.weighInDays > 1 && observed.weighInSpanDays < MIN_WEIGH_IN_SPAN_DAYS
      ? `${MIN_WEIGH_IN_SPAN_DAYS / 7} semanas o más entre tu primer y tu último pesaje: van ${dayCount(observed.weighInSpanDays)}.`
      : null,
  ];

  return (
    <>
      <Text style={styles.detail}>
        Con tu peso y lo que registras, la app calcula cuánto gastas de verdad. Le falta:
      </Text>
      {needs.map((need) =>
        need ? (
          <Text key={need} style={styles.need}>
            {`• ${need}`}
          </Text>
        ) : null
      )}
    </>
  );
}

/** Maintenance going by the weight, set under the estimate it checks. */
export function ObservedMaintenanceView({ observed }: { observed: ObservedMaintenance }) {
  return (
    <View style={styles.section}>
      <Text style={styles.title}>Mantenimiento según tu peso</Text>
      {observed.status === 'READY' ? <Figures observed={observed} /> : <Missing observed={observed} />}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  title: {
    ...typography.label,
    color: colors.textSecondary,
  },
  breakdown: {
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  detail: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.md,
    lineHeight: 17,
  },
  need: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    lineHeight: 17,
  },
  hint: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
});
