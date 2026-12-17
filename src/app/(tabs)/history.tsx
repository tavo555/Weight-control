import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  METRICS,
  formatMetric,
  metricValue,
  type BodyMeasurement,
} from '@/domain/entities/measurement';
import { DayRow } from '@/presentation/components/DayRow';
import { EmptyState } from '@/presentation/components/EmptyState';
import { SegmentedControl } from '@/presentation/components/SegmentedControl';
import { colors, radius, spacing, typography } from '@/presentation/theme';
import { formatDateTime, relativeDayLabel } from '@/presentation/utils/date';
import { changeSentiment, formatSigned } from '@/presentation/utils/format';
import { useDailyHistory } from '@/presentation/viewmodels/useDailyHistory';
import { useMeasurements } from '@/presentation/viewmodels/useMeasurements';

type HistoryView = 'measurements' | 'days';

export default function HistoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { measurements, loading } = useMeasurements();
  const days = useDailyHistory(60);
  const [view, setView] = useState<HistoryView>('measurements');

  const header = (
    <SegmentedControl
      options={[
        { value: 'measurements', label: 'Peso' },
        { value: 'days', label: 'Alimentos' },
      ]}
      value={view}
      onChange={setView}
    />
  );

  const listProps = {
    style: styles.list,
    contentContainerStyle: [styles.content, { paddingBottom: insets.bottom + spacing.xxl }],
    ItemSeparatorComponent: Separator,
    ListHeaderComponent: <View style={styles.header}>{header}</View>,
  };

  if (view === 'days') {
    return (
      <FlatList
        {...listProps}
        data={days}
        keyExtractor={(item) => item.day}
        ListEmptyComponent={
          <EmptyState
            icon="calendar-outline"
            title="Sin comida registrada"
            message="Cada día que registres comida aparecerá aquí con su calificación y tus pasos."
          />
        }
        renderItem={({ item }) => (
          <DayRow
            summary={item}
            onPress={() => router.navigate({ pathname: '/food', params: { day: item.day } })}
          />
        )}
      />
    );
  }

  return (
    <FlatList
      {...listProps}
      data={measurements}
      keyExtractor={(item) => item.measurementId}
      ListEmptyComponent={
        loading ? null : (
          <EmptyState
            icon="list-outline"
            title="Historial vacío"
            message="Cada medición que registres aparecerá aquí, con su variación respecto a la anterior."
            actionLabel="Registrar medición"
            onAction={() => router.push('/measurement/new')}
          />
        )
      }
      renderItem={({ item, index }) => (
        <MeasurementRow
          measurement={item}
          // The list is newest first, so the chronologically previous sample is the next one.
          previous={measurements[index + 1] ?? null}
          onPress={() => router.push(`/measurement/${item.measurementId}`)}
        />
      )}
    />
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

interface MeasurementRowProps {
  measurement: BodyMeasurement;
  previous: BodyMeasurement | null;
  onPress: () => void;
}

function MeasurementRow({ measurement, previous, onPress }: MeasurementRowProps) {
  const delta = previous ? measurement.weightKg - previous.weightKg : null;

  const fatKg = metricValue(measurement, 'fatMassKg');
  const fatPct = metricValue(measurement, 'bodyFatPct');
  const leanKg = metricValue(measurement, 'leanMassKg');

  const chips = [
    fatKg != null
      ? `Grasa ${formatMetric(fatKg, 'fatMassKg')} kg${
          fatPct != null ? ` · ${formatMetric(fatPct, 'bodyFatPct')}%` : ''
        }`
      : null,
    leanKg != null ? `Magra ${formatMetric(leanKg, 'leanMassKg')} kg` : null,
    measurement.skeletalMuscleKg != null
      ? `Músculo ${formatMetric(measurement.skeletalMuscleKg, 'skeletalMuscleKg')} kg`
      : null,
    measurement.bodyWaterKg != null
      ? `Agua ${formatMetric(measurement.bodyWaterKg, 'bodyWaterKg')} kg`
      : null,
  ].filter((chip): chip is string => chip !== null);

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
      <View style={styles.rowMain}>
        <View style={styles.rowHeader}>
          <Text style={styles.dayLabel}>{relativeDayLabel(measurement.recordedAt)}</Text>
          <View style={styles.weightBlock}>
            <Text style={styles.weight}>{formatMetric(measurement.weightKg, 'weightKg')}</Text>
            <Text style={styles.weightUnit}>{METRICS.weightKg.unit}</Text>
          </View>
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.timestamp}>{formatDateTime(measurement.recordedAt)}</Text>
          <SourceTag source={measurement.source} />
        </View>

        {chips.length > 0 && (
          <View style={styles.chips}>
            {chips.map((chip) => (
              <View key={chip} style={styles.chip}>
                <Text style={styles.chipText}>{chip}</Text>
              </View>
            ))}
          </View>
        )}

        {measurement.notes ? (
          <Text style={styles.notes} numberOfLines={2}>
            {measurement.notes}
          </Text>
        ) : null}
      </View>

      <View style={styles.rowTrailing}>
        {delta != null && (
          <Text style={[styles.delta, deltaColor[changeSentiment(delta, true)]]}>
            {formatSigned(delta, 1)}
          </Text>
        )}
        <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
      </View>
    </Pressable>
  );
}

/** Readings that arrived from the watch through Health Connect, versus typed in the app. */
function SourceTag({ source }: { source: BodyMeasurement['source'] }) {
  const imported = source === 'HEALTH_CONNECT';
  return (
    <View style={[styles.source, imported ? styles.sourceImported : styles.sourceManual]}>
      <Ionicons
        name={imported ? 'watch-outline' : 'create-outline'}
        size={11}
        color={imported ? colors.accentStrong : colors.textSecondary}
      />
      <Text
        style={[
          styles.sourceText,
          { color: imported ? colors.accentStrong : colors.textSecondary },
        ]}>
        {imported ? 'Reloj' : 'App'}
      </Text>
    </View>
  );
}

const deltaColor = StyleSheet.create({
  neutral: { color: colors.textMuted },
  positive: { color: colors.success },
  negative: { color: colors.danger },
});

const styles = StyleSheet.create({
  list: {
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
  },
  separator: {
    height: spacing.md,
  },
  header: {
    marginBottom: spacing.lg,
  },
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
  rowMain: {
    flex: 1,
    gap: spacing.xs,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  dayLabel: {
    ...typography.heading,
    color: colors.textPrimary,
  },
  weightBlock: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3,
  },
  weight: {
    ...typography.heading,
    color: colors.textPrimary,
  },
  weightUnit: {
    ...typography.caption,
    color: colors.textMuted,
  },
  timestamp: {
    ...typography.caption,
    color: colors.textMuted,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  source: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 1,
  },
  sourceImported: {
    backgroundColor: colors.accentSoft,
  },
  sourceManual: {
    backgroundColor: colors.surfaceAlt,
  },
  sourceText: {
    ...typography.caption,
    fontSize: 11,
    fontWeight: '600',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
    marginTop: spacing.xs,
  },
  chip: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
  },
  chipText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  notes: {
    ...typography.caption,
    color: colors.textSecondary,
    fontStyle: 'italic',
    marginTop: spacing.xs,
  },
  rowTrailing: {
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  delta: {
    ...typography.label,
  },
});
