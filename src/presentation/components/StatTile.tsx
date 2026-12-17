import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/presentation/theme';

export type Sentiment = 'neutral' | 'positive' | 'negative';

interface StatTileProps {
  label: string;
  value: string;
  unit?: string;
  caption?: string;
  sentiment?: Sentiment;
}

export function StatTile({ label, value, unit, caption, sentiment = 'neutral' }: StatTileProps) {
  return (
    <View style={styles.tile}>
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
      <View style={styles.valueRow}>
        <Text style={[styles.value, sentimentColor[sentiment]]}>{value}</Text>
        {unit && <Text style={styles.unit}>{unit}</Text>}
      </View>
      {caption && (
        <Text style={styles.caption} numberOfLines={1}>
          {caption}
        </Text>
      )}
    </View>
  );
}

const sentimentColor = StyleSheet.create({
  neutral: { color: colors.textPrimary },
  positive: { color: colors.success },
  negative: { color: colors.danger },
});

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minWidth: 130,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 2,
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs,
  },
  value: {
    ...typography.title,
  },
  unit: {
    ...typography.caption,
    color: colors.textMuted,
  },
  caption: {
    ...typography.caption,
    color: colors.textMuted,
  },
});
