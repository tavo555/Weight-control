import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '@/presentation/theme';

/** One row of a sum shown on screen: what it is, where it comes from, how much. */
export function BreakdownLine({
  label,
  caption,
  value,
  strong,
}: {
  label: string;
  caption?: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <View style={styles.line}>
      <View style={styles.lineText}>
        <Text style={[styles.lineLabel, strong && styles.strong]}>{label}</Text>
        {caption && <Text style={styles.lineCaption}>{caption}</Text>}
      </View>
      <Text style={[styles.lineValue, strong && styles.strong]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.lg,
  },
  lineText: {
    flex: 1,
  },
  lineLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  lineCaption: {
    ...typography.caption,
    color: colors.textMuted,
  },
  lineValue: {
    ...typography.body,
    color: colors.textPrimary,
  },
  strong: {
    color: colors.textPrimary,
    fontWeight: '700',
  },
});
