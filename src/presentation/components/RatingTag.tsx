import { StyleSheet, Text, View } from 'react-native';

import type { DayRating } from '@/domain/usecases/dayRating';
import { colors, radius, spacing, typography } from '@/presentation/theme';

/** One look per rating, shared by the day's progress and the history so the two always agree. */
export const RATING_STYLE: Record<DayRating, { label: string; tint: string; background: string }> = {
  ON_PLAN: { label: 'En tu meta', tint: colors.success, background: colors.successSoft },
  LIGHT_DEFICIT: { label: 'Déficit menor', tint: colors.warning, background: colors.warningSoft },
  MAINTENANCE: { label: 'Mantenimiento', tint: colors.warning, background: colors.warningSoft },
  SURPLUS: { label: 'Superávit', tint: colors.danger, background: colors.dangerSoft },
};

/** Colour of a day's figures: plain white while there is nothing to rate. */
export function ratingTint(rating: DayRating | null): string {
  return rating ? RATING_STYLE[rating].tint : colors.textPrimary;
}

export function RatingTag({ rating, emptyLabel }: { rating: DayRating | null; emptyLabel: string }) {
  const look = rating ? RATING_STYLE[rating] : null;

  return (
    <View style={[styles.tag, { backgroundColor: look ? look.background : colors.surfaceAlt }]}>
      <Text style={[styles.text, { color: look ? look.tint : colors.textPrimary }]}>
        {look ? look.label : emptyLabel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
  },
  text: {
    ...typography.caption,
    fontWeight: '700',
  },
});
