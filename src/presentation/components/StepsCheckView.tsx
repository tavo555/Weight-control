import { StyleSheet, Text, View } from 'react-native';

import {
  STEP_SOURCES,
  STEP_SOURCE_LABELS,
  appLabel,
  type StepSourceSummary,
} from '@/domain/health/stepPriority';
import { colors, radius, spacing, typography } from '@/presentation/theme';
import { formatTime } from '@/presentation/utils/date';
import type { StepsCheckResult } from '@/presentation/viewmodels/useStepsCheck';

/** Past this, Samsung Health's newest record may mean it has not synced yet. */
const STALE_MS = 60 * 60_000;

function formatSteps(value: number): string {
  return Math.round(value).toLocaleString('es-MX');
}

/** Today's steps from each app next to the total the app keeps, to explain a mismatch. */
export function StepsCheckView({ result }: { result: StepsCheckResult }) {
  const { check, checkedAt } = result;
  if (!check) {
    return (
      <Text style={styles.warning}>
        No se pudieron leer los pasos de Health Connect. Revisa que el permiso de Pasos siga
        activo.
      </Text>
    );
  }

  const { merged, healthConnectTotal, healthConnectOrigins } = check;
  const samsungLast = Math.max(
    merged.bySource.WATCH.lastEndMs ?? 0,
    merged.bySource.SAMSUNG_HEALTH.lastEndMs ?? 0
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{`Pasos de hoy por app · ${formatTime(checkedAt)}`}</Text>

      {STEP_SOURCES.map((source) => (
        <SourceRow key={source} label={STEP_SOURCE_LABELS[source]} summary={merged.bySource[source]} />
      ))}

      <View style={styles.divider} />
      <Row label="Total de la app" value={formatSteps(merged.total)} strong />
      <Text style={styles.caption}>
        Primero el reloj, luego Samsung Health y luego Google Fit: cada app solo suma el tiempo que
        las anteriores no cubren.
      </Text>

      {healthConnectTotal != null && (
        <>
          <Row label="Health Connect por su cuenta" value={formatSteps(healthConnectTotal)} />
          <Text style={styles.caption}>
            {healthConnectOrigins.length > 0
              ? `Contó: ${healthConnectOrigins.map(appLabel).join(', ')}. `
              : ''}
            Sigue el orden de apps de sus propios ajustes, no el de esta app.
          </Text>
        </>
      )}

      {samsungLast === 0 ? (
        <Text style={styles.warning}>
          Samsung Health no ha escrito pasos de hoy en Health Connect. En Samsung Health → Ajustes →
          Health Connect revisa que Pasos esté activado.
        </Text>
      ) : (
        checkedAt - samsungLast > STALE_MS && (
          <Text style={styles.warning}>
            {`El último registro de Samsung Health es de las ${formatTime(samsungLast)}. Si caminaste después y no aparece, abre Samsung Health para que sincronice.`}
          </Text>
        )
      )}
    </View>
  );
}

function SourceRow({ label, summary }: { label: string; summary: StepSourceSummary }) {
  if (summary.records === 0) return <Row label={label} value="sin datos" muted />;

  const details = [
    `${summary.records} ${summary.records === 1 ? 'registro' : 'registros'}`,
    summary.lastEndMs != null ? `hasta ${formatTime(summary.lastEndMs)}` : null,
    summary.counted !== summary.steps ? `cuentan ${formatSteps(summary.counted)}` : null,
    ...summary.models,
  ].filter(Boolean);

  return (
    <View>
      <Row label={label} value={formatSteps(summary.steps)} />
      <Text style={styles.caption}>{details.join(' · ')}</Text>
    </View>
  );
}

function Row({
  label,
  value,
  strong,
  muted,
}: {
  label: string;
  value: string;
  strong?: boolean;
  muted?: boolean;
}) {
  return (
    <View style={styles.row}>
      <Text style={[styles.label, strong && styles.strong]}>{label}</Text>
      <Text style={[styles.value, strong && styles.strong, muted && styles.muted]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
  },
  title: {
    ...typography.label,
    color: colors.textSecondary,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  label: {
    ...typography.body,
    color: colors.textPrimary,
    flex: 1,
  },
  value: {
    ...typography.body,
    color: colors.textPrimary,
  },
  strong: {
    fontWeight: '700',
  },
  muted: {
    color: colors.textMuted,
  },
  caption: {
    ...typography.caption,
    color: colors.textMuted,
    lineHeight: 17,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  warning: {
    ...typography.caption,
    color: colors.warning,
    lineHeight: 17,
  },
});
