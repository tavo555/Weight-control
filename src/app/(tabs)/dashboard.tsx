import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DASHBOARD_CARDS, type DashboardCardId } from '@/domain/entities/dashboardLayout';
import {
  METRICS,
  METRIC_ORDER,
  formatMetric,
  type MetricKey,
} from '@/domain/entities/measurement';
import {
  BMI_CATEGORY_LABELS,
  bmiCategory,
  bodyMassIndex,
  composition,
} from '@/domain/usecases/bodyMetrics';
import { activeGoal, GOAL_PACE_DAYS, projectGoal } from '@/domain/usecases/goalProjection';
import { MIN_WEIGH_IN_SPAN_DAYS } from '@/domain/usecases/linearFit';
import { RANGES, buildMetricSeries, type RangeKey } from '@/domain/usecases/metricSeries';
import { Button } from '@/presentation/components/Button';
import { Card } from '@/presentation/components/Card';
import { CompositionBar } from '@/presentation/components/CompositionBar';
import { DashboardEditor } from '@/presentation/components/DashboardEditor';
import { EmptyState } from '@/presentation/components/EmptyState';
import { GoalCard } from '@/presentation/components/GoalCard';
import { MetabolismCard } from '@/presentation/components/MetabolismCard';
import { SegmentedControl } from '@/presentation/components/SegmentedControl';
import { StatTile } from '@/presentation/components/StatTile';
import { TrendChart } from '@/presentation/components/TrendChart';
import { colors, radius, shadow, spacing, typography } from '@/presentation/theme';
import { fromIsoDate, relativeDayLabel } from '@/presentation/utils/date';
import { changeSentiment, formatSigned } from '@/presentation/utils/format';
import { useCalorieBudget } from '@/presentation/viewmodels/useCalorieBudget';
import { useDashboardLayout } from '@/presentation/viewmodels/useDashboardLayout';
import { useFoodLogs } from '@/presentation/viewmodels/useFoodLogs';
import { useMeasurements } from '@/presentation/viewmodels/useMeasurements';
import { useObservedMaintenance } from '@/presentation/viewmodels/useObservedMaintenance';
import { useProfile } from '@/presentation/viewmodels/useProfile';
import { useToday } from '@/presentation/viewmodels/useToday';

export default function DashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // Settings opens the editor through `?edit=1`.
  const params = useLocalSearchParams<{ edit?: string }>();
  const { profile } = useProfile();
  const { measurements, loading } = useMeasurements();
  const { layout, hide, show, reorder, reset } = useDashboardLayout(profile);

  const [metric, setMetric] = useState<MetricKey>('weightKg');
  const [range, setRange] = useState<RangeKey>('30D');
  const [showChartInfo, setShowChartInfo] = useState(false);
  const [editingHere, setEditingHere] = useState(false);
  const [dragging, setDragging] = useState(false);
  const editing = editingHere || params.edit === '1';

  const finishEditing = () => {
    setEditingHere(false);
    setDragging(false);
    if (params.edit) router.setParams({ edit: undefined });
  };

  const definition = METRICS[metric];
  const rangeDays = RANGES.find((option) => option.key === range)?.days ?? null;

  const series = useMemo(
    () => buildMetricSeries(measurements, metric, rangeDays, profile?.heightCm ?? null),
    [measurements, metric, rangeDays, profile?.heightCm]
  );

  const latest = measurements[0] ?? null;
  const today = useToday();
  const { totals: todayTotals } = useFoodLogs(fromIsoDate(today));
  const { budget, steps, syncedAt } = useCalorieBudget(today, todayTotals.calories);
  const observed = useObservedMaintenance();

  // Always from the smoothed weight, so numbers do not jump with daily noise.
  const weightSeries = useMemo(
    () => buildMetricSeries(measurements, 'weightKg', rangeDays),
    [measurements, rangeDays]
  );

  const bmi =
    profile && weightSeries.latestTrend
      ? bodyMassIndex(weightSeries.latestTrend.value, profile.heightCm)
      : null;

  const breakdown = latest ? composition(latest) : null;

  const goal = profile ? activeGoal(profile) : null;
  const goalProjection = useMemo(
    () =>
      goal ? projectGoal(goal, buildMetricSeries(measurements, goal.metric, GOAL_PACE_DAYS)) : null,
    [goal, measurements]
  );

  const rangeLabel = RANGES.find((option) => option.key === range)?.label ?? '';

  if (!loading && measurements.length === 0) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + spacing.lg }]}>
        <Header name={profile?.displayName ?? ''} editing={false} />
        <EmptyState
          icon="scale-outline"
          title="Aún no hay mediciones"
          message="Registra tu primer peso para empezar a ver la tendencia suavizada."
          actionLabel="Registrar medición"
          onAction={() => router.push('/measurement/new')}
        />
      </View>
    );
  }

  const sections: Record<DashboardCardId, ReactNode> = {
    summary: (
      <Card style={styles.heroCard}>
        <Text style={styles.heroLabel}>{definition.label} · tendencia</Text>
        <View style={styles.heroValueRow}>
          <Text style={styles.heroValue}>
            {formatMetric(series.latestTrend?.value ?? null, metric)}
          </Text>
          <Text style={styles.heroUnit}>{definition.unit}</Text>
        </View>
        <Text style={styles.heroCaption}>
          {series.latestRaw
            ? `Báscula: ${formatMetric(series.latestRaw.value, metric)} ${definition.unit} · ${relativeDayLabel(series.latestRaw.t)}`
            : 'Sin lecturas en este periodo'}
        </Text>
      </Card>
    ),

    goal: goalProjection ? <GoalCard projection={goalProjection} /> : null,

    chart: (
      <View style={styles.section}>
        <SegmentedControl
          scrollable
          value={metric}
          onChange={setMetric}
          options={METRIC_ORDER.map((key) => ({
            value: key,
            label: METRICS[key].shortLabel,
          }))}
        />

        <Card>
          <View style={styles.chartHeader}>
            <View style={styles.rangePicker}>
              <SegmentedControl
                value={range}
                onChange={setRange}
                options={RANGES.map((option) => ({
                  value: option.key,
                  label: option.shortLabel,
                }))}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cómo leer la gráfica"
              hitSlop={10}
              onPress={() => setShowChartInfo((current) => !current)}>
              <Ionicons
                name={showChartInfo ? 'information-circle' : 'information-circle-outline'}
                size={22}
                color={colors.textSecondary}
              />
            </Pressable>
          </View>

          {showChartInfo && (
            <Text style={styles.chartInfo}>
              Cada punto es una medición de tu báscula o de tu reloj, unida a la anterior. La
              línea gruesa es la tendencia: un promedio móvil de 7 días que aplana las subidas y
              bajadas diarias de agua, para que veas hacia dónde vas de verdad. Toca la gráfica o
              desliza el dedo de lado para ver el dato de cada fecha.
            </Text>
          )}

          <TrendChart series={series} definition={definition} />
        </Card>
      </View>
    ),

    bodyComposition:
      latest && breakdown ? (
        <Card
          title="Composición corporal"
          subtitle={`Última medición · ${relativeDayLabel(latest.recordedAt)}`}>
          <CompositionBar composition={breakdown} />
        </Card>
      ) : null,

    calories:
      latest && budget ? (
        <MetabolismCard
          latest={latest}
          budget={budget}
          steps={steps}
          syncedAt={syncedAt}
          observed={observed}
        />
      ) : null,

    periodStats: (
      <View style={styles.statsGrid}>
        <StatTile
          label={`Cambio (${rangeLabel})`}
          value={formatSigned(series.change, definition.precision)}
          unit={definition.unit}
          sentiment={changeSentiment(series.change, definition.lowerIsBetter)}
        />
        <StatTile
          label="Ritmo semanal"
          value={formatSigned(series.weeklyRate, definition.precision)}
          unit={`${definition.unit}/sem`}
          caption={
            series.weeklyRate != null
              ? undefined
              : rangeDays != null && rangeDays < MIN_WEIGH_IN_SPAN_DAYS
                ? 'Elige 1M o más'
                : 'Faltan pesajes'
          }
          sentiment={changeSentiment(series.weeklyRate, definition.lowerIsBetter)}
        />
      </View>
    ),

    bodyStats: (
      <View style={styles.statsGrid}>
        <StatTile
          label="IMC"
          value={bmi != null ? bmi.toFixed(1) : '—'}
          caption={bmi != null ? BMI_CATEGORY_LABELS[bmiCategory(bmi)] : 'Falta estatura o peso'}
        />
      </View>
    ),
  };

  const available = Object.fromEntries(
    DASHBOARD_CARDS.map((id) => [id, sections[id] != null])
  ) as Record<DashboardCardId, boolean>;

  return (
    <View style={styles.screen}>
      <ScrollView
        scrollEnabled={!dragging}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xxl },
        ]}
        showsVerticalScrollIndicator={false}>
        <Header
          name={profile?.displayName ?? ''}
          editing={editing}
          onEdit={() => setEditingHere(true)}
          onDone={finishEditing}
        />

        {editing ? (
          <DashboardEditor
            layout={layout}
            available={available}
            onReorder={reorder}
            onHide={hide}
            onShow={show}
            onReset={reset}
            onDragStateChange={setDragging}
          />
        ) : layout.visible.length === 0 ? (
          <Card>
            <Text style={styles.emptyLayout}>
              Quitaste todas las tarjetas del resumen. Puedes agregarlas de nuevo cuando quieras.
            </Text>
            <Button
              label="Agregar tarjetas"
              icon="add-circle-outline"
              variant="secondary"
              onPress={() => setEditingHere(true)}
              style={styles.emptyAction}
            />
          </Card>
        ) : (
          layout.visible.map((id) =>
            sections[id] != null ? <Fragment key={id}>{sections[id]}</Fragment> : null
          )
        )}
      </ScrollView>

      {!editing && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Registrar medición"
          onPress={() => router.push('/measurement/new')}
          style={({ pressed }) => [
            styles.fab,
            { bottom: insets.bottom + spacing.lg },
            pressed && styles.fabPressed,
          ]}>
          <Ionicons name="add" size={26} color={colors.textInverse} />
        </Pressable>
      )}
    </View>
  );
}

function Header({
  name,
  editing,
  onEdit,
  onDone,
}: {
  name: string;
  editing: boolean;
  onEdit?: () => void;
  onDone?: () => void;
}) {
  const firstName = name.trim().split(' ')[0];

  return (
    <View style={styles.header}>
      <View style={styles.headerText}>
        <Text style={styles.greeting}>
          {editing ? 'Editar resumen' : `Hola${firstName ? `, ${firstName}` : ''}`}
        </Text>
        <Text style={styles.headerSubtitle}>
          {editing ? 'Ordena y elige tus tarjetas' : 'Tu progreso de un vistazo'}
        </Text>
      </View>
      {editing && onDone ? (
        <Pressable
          accessibilityRole="button"
          onPress={onDone}
          hitSlop={8}
          style={({ pressed }) => [styles.doneButton, pressed && styles.headerPressed]}>
          <Text style={styles.doneText}>Listo</Text>
        </Pressable>
      ) : onEdit ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Editar el resumen"
          onPress={onEdit}
          hitSlop={8}
          style={({ pressed }) => [styles.editButton, pressed && styles.headerPressed]}>
          <Ionicons name="options-outline" size={18} color={colors.textPrimary} />
          <Text style={styles.editText}>Editar</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
  },
  section: {
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  greeting: {
    ...typography.title,
    color: colors.textPrimary,
  },
  headerSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  editText: {
    ...typography.label,
    color: colors.textPrimary,
  },
  doneButton: {
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  doneText: {
    ...typography.label,
    color: colors.textInverse,
  },
  headerPressed: {
    opacity: 0.8,
  },
  heroCard: {
    gap: 2,
  },
  heroLabel: {
    ...typography.label,
    color: colors.textSecondary,
  },
  heroValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  heroValue: {
    ...typography.display,
    color: colors.textPrimary,
  },
  heroUnit: {
    ...typography.heading,
    color: colors.textMuted,
  },
  heroCaption: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  rangePicker: {
    flex: 1,
  },
  chartInfo: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 17,
    marginBottom: spacing.md,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  emptyLayout: {
    ...typography.body,
    color: colors.textSecondary,
  },
  emptyAction: {
    marginTop: spacing.md,
  },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.floating,
  },
  fabPressed: {
    opacity: 0.85,
  },
});
