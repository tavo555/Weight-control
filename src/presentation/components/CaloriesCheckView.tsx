import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  activityFrom,
  type ActivitySource,
  type AppCalories,
  type DayCalories,
} from '@/domain/health/calorieSources';
import type { ActivityStatus, CaloriesCheck } from '@/domain/health/ports';
import { appLabel } from '@/domain/health/stepPriority';
import type { DailyActivity } from '@/domain/health/watchActivity';
import { SegmentedControl } from '@/presentation/components/SegmentedControl';
import { watchProblemText } from '@/presentation/content/watchStatus';
import { colors, radius, spacing, typography } from '@/presentation/theme';
import { formatTime } from '@/presentation/utils/date';
import { formatKcal } from '@/presentation/utils/format';
import type { CaloriesCheckResult } from '@/presentation/viewmodels/useCaloriesCheck';

type Day = 'yesterday' | 'today';

const NO_FIGURES: DayCalories = { activeKcal: null, totalKcal: null, basalKcal: null };

/** Each app's calories beside the activity the app takes, to explain a gap with the watch. */
export function CaloriesCheckView({ result }: { result: CaloriesCheckResult }) {
  // Yesterday first: a whole day is what can be compared with the watch.
  const [day, setDay] = useState<Day>('yesterday');
  const check = result[day];
  const watchDay = result.watch[day];
  const activity = activityFrom(check ?? NO_FIGURES, watchDay?.activeKcal ?? null);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{`Calorías por app · ${formatTime(result.checkedAt)}`}</Text>
      <SegmentedControl
        options={[
          { value: 'yesterday', label: 'Ayer' },
          { value: 'today', label: 'Hoy' },
        ]}
        value={day}
        onChange={setDay}
      />

      <WatchRow status={result.watch.status} day={watchDay} />

      <View style={styles.divider} />
      <Text style={styles.caption}>En Health Connect:</Text>
      {check ? (
        <HealthConnectApps check={check} />
      ) : (
        <Text style={styles.warning}>
          No se pudieron leer las calorías de Health Connect. Revisa que los permisos de Calorías
          activas y Calorías totales sigan activos.
        </Text>
      )}

      <View style={styles.divider} />
      <Row
        label="Actividad que usa la app"
        value={activity ? formatKcal(activity.kcal) : 'sin datos'}
        strong
      />
      {activity && <Text style={styles.caption}>{activityNote(activity.source, check)}</Text>}
      {activity?.source !== 'WATCH' && (
        <Text style={styles.caption}>
          El reloj puede marcar más: según Samsung, Samsung Health no comparte con Health Connect
          las calorías de actividad que el reloj suma en el día, solo las de los ejercicios.
        </Text>
      )}
    </View>
  );
}

/** Samsung Health's own figure, the one the watch shows, or why there is none. */
function WatchRow({ status, day }: { status: ActivityStatus; day: DailyActivity | null }) {
  if (day?.activeKcal != null) {
    const details = [
      day.totalKcal != null ? `${formatKcal(day.totalKcal)} totales` : null,
      'lo mismo que cuenta el reloj',
    ].filter(Boolean);
    return (
      <View>
        <Row label="Samsung Health, directo" value={`${formatKcal(day.activeKcal)} activas`} />
        <Text style={styles.caption}>{details.join(' · ')}</Text>
      </View>
    );
  }
  return (
    <View>
      <Row label="Samsung Health, directo" value="sin datos" muted />
      <Text style={styles.caption}>
        {status.access === 'GRANTED'
          ? 'Samsung Health no tiene actividad de ese día.'
          : watchProblemText(status)}
      </Text>
    </View>
  );
}

function HealthConnectApps({ check }: { check: CaloriesCheck }) {
  if (check.byApp.length === 0) {
    return (
      <Text style={styles.caption}>Ninguna app escribió calorías ese día en Health Connect.</Text>
    );
  }
  return (
    <>
      {check.byApp.map((app) => (
        <AppRow key={app.origin} app={app} />
      ))}
    </>
  );
}

function activityNote(source: ActivitySource, check: CaloriesCheck | null): string {
  if (source === 'WATCH') {
    return 'Es la actividad del día que Samsung Health le da al reloj, leída directo: reemplaza a la de Health Connect.';
  }
  if (source === 'TOTAL_MINUS_BASAL') {
    return `Ninguna app escribió calorías activas, así que es el total de Health Connect (${formatKcal(check?.totalKcal ?? 0)}) menos el gasto en reposo (${formatKcal(check?.basalKcal ?? 0)}).`;
  }
  const origins = (check?.activeOrigins ?? []).map(appLabel).join(', ');
  return `Son las calorías activas que juntó Health Connect${origins ? ` de ${origins}` : ''}. Si escriben varias apps, sigue el orden de sus propios ajustes, no el de esta app.`;
}

function AppRow({ app }: { app: AppCalories }) {
  const details = [
    app.totalKcal > 0 ? `${formatKcal(app.totalKcal)} totales` : null,
    `${app.records} ${app.records === 1 ? 'registro' : 'registros'}`,
    app.lastEndMs != null ? `hasta ${formatTime(app.lastEndMs)}` : null,
  ].filter(Boolean);
  const active = app.activeKcal > 0;

  return (
    <View>
      <Row
        label={app.origin ? appLabel(app.origin) : 'App sin nombre'}
        value={active ? `${formatKcal(app.activeKcal)} activas` : 'sin activas'}
        muted={!active}
      />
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
