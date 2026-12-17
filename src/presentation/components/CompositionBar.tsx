import { StyleSheet, Text, View } from 'react-native';

import type { Composition } from '@/domain/usecases/bodyMetrics';
import { colors, radius, spacing, typography } from '@/presentation/theme';

// Fat stays amber so it never blends into the blue family used for lean tissue.
const FAT_COLOR = '#F59E0B';
const LEAN_COLOR = colors.accent;
const MUSCLE_COLOR = colors.accentStrong;
const WATER_COLOR = colors.chartRaw;

interface CompositionBarProps {
  composition: Composition;
}

/**
 * Fat and lean mass are the only two parts that add up to total weight, so they
 * are the stacked bar. Muscle and water are listed below as a breakdown *of* lean
 * mass instead of extra slices, since body water lives mostly inside muscle.
 */
export function CompositionBar({ composition }: CompositionBarProps) {
  const { fatKg, leanKg, fatShare, leanShare, muscleKg, waterKg, weightKg } = composition;

  return (
    <View style={styles.container}>
      <View style={styles.bar}>
        <View style={[styles.segment, { flex: fatShare, backgroundColor: FAT_COLOR }]} />
        <View style={[styles.segment, { flex: leanShare, backgroundColor: LEAN_COLOR }]} />
      </View>

      <View style={styles.legend}>
        <LegendEntry
          color={FAT_COLOR}
          label="Grasa"
          value={`${fatKg.toFixed(1)} kg`}
          share={fatShare}
        />
        <LegendEntry
          color={LEAN_COLOR}
          label="Masa magra"
          value={`${leanKg.toFixed(1)} kg`}
          share={leanShare}
        />
      </View>

      {(muscleKg != null || waterKg != null) && (
        <View style={styles.detail}>
          <Text style={styles.detailTitle}>Dentro de la masa magra</Text>
          {muscleKg != null && (
            <LegendEntry
              color={MUSCLE_COLOR}
              label="Músculo esquelético"
              value={`${muscleKg.toFixed(1)} kg`}
              share={muscleKg / weightKg}
            />
          )}
          {waterKg != null && (
            <LegendEntry
              color={WATER_COLOR}
              label="Agua corporal"
              value={`${waterKg.toFixed(1)} kg`}
              share={waterKg / weightKg}
            />
          )}
        </View>
      )}
    </View>
  );
}

function LegendEntry({
  color,
  label,
  value,
  share,
}: {
  color: string;
  label: string;
  value: string;
  share: number;
}) {
  return (
    <View style={styles.entry}>
      <View style={[styles.swatch, { backgroundColor: color }]} />
      <Text style={styles.entryLabel} numberOfLines={1}>
        {label}
      </Text>
      <Text style={styles.entryValue}>{value}</Text>
      <Text style={styles.entryShare}>{(share * 100).toFixed(1)}%</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  bar: {
    flexDirection: 'row',
    height: 16,
    borderRadius: radius.pill,
    overflow: 'hidden',
    backgroundColor: colors.surfaceAlt,
  },
  segment: {
    height: '100%',
  },
  legend: {
    gap: spacing.sm,
  },
  detail: {
    gap: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  detailTitle: {
    ...typography.caption,
    color: colors.textMuted,
  },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  swatch: {
    width: 9,
    height: 9,
    borderRadius: radius.pill,
  },
  entryLabel: {
    ...typography.body,
    color: colors.textSecondary,
    flex: 1,
  },
  entryValue: {
    ...typography.label,
    color: colors.textPrimary,
  },
  entryShare: {
    ...typography.caption,
    color: colors.textMuted,
    minWidth: 46,
    textAlign: 'right',
  },
});
