import { useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

import { wholeKcal } from '@/domain/entities/energy';
import { surplusFromKcal } from '@/domain/usecases/dayRating';
import { colors, radius, spacing, typography } from '@/presentation/theme';
import { formatKcal } from '@/presentation/utils/format';

/** Room drawn past the surplus line, so the red zone shows before it is reached. */
const RED_ROOM = 0.15;
const TRACK_HEIGHT = 10;
const RULER_HEIGHT = 4;
const RULER_GAP = 3;
/** Wide enough for "Superávit" in caption type. */
const LABEL_WIDTH = 72;

export type BarZone = 'GREEN' | 'YELLOW' | 'RED';

const ZONE_TINT: Record<BarZone, string> = {
  GREEN: colors.success,
  YELLOW: colors.warning,
  RED: colors.danger,
};

export interface BarSpan {
  zone: BarZone;
  /** Percentages of the bar's width. */
  fromPct: number;
  toPct: number;
}

export interface CalorieBarLayout {
  /** What the full width stands for. */
  scaleKcal: number;
  surplusFromKcal: number;
  goalPct: number;
  surplusPct: number;
  /** Where each colour starts and ends; yellow is missing when the target is past the line. */
  zones: BarSpan[];
  /** The part eaten so far, split the same way. */
  fills: BarSpan[];
}

/**
 * Green up to the target, yellow up to the surplus line and red past it: the
 * thresholds that rate the day, drawn to scale so the zones ahead show too.
 */
export function calorieBarLayout(
  eatenKcal: number,
  targetKcal: number,
  burnedKcal: number
): CalorieBarLayout {
  const surplusFrom = surplusFromKcal(burnedKcal, targetKcal);
  const scaleKcal = Math.max(eatenKcal, surplusFrom * (1 + RED_ROOM), 1);
  const pct = (kcal: number) => (Math.max(kcal, 0) / scaleKcal) * 100;
  const goalPct = pct(targetKcal);
  const surplusPct = pct(surplusFrom);
  const eatenPct = pct(eatenKcal);

  const spans: BarSpan[] = [
    { zone: 'GREEN', fromPct: 0, toPct: goalPct },
    { zone: 'YELLOW', fromPct: goalPct, toPct: surplusPct },
    { zone: 'RED', fromPct: surplusPct, toPct: 100 },
  ];
  const zones = spans.filter((span) => span.toPct > span.fromPct);
  const fills = zones
    .map((span) => ({ ...span, toPct: Math.min(span.toPct, eatenPct) }))
    .filter((span) => span.toPct > span.fromPct);

  return { scaleKcal, surplusFromKcal: surplusFrom, goalPct, surplusPct, zones, fills };
}

function Span({ span }: { span: BarSpan }) {
  return (
    <View
      style={[
        styles.span,
        {
          left: `${span.fromPct}%`,
          width: `${span.toPct - span.fromPct}%`,
          backgroundColor: ZONE_TINT[span.zone],
        },
      ]}
    />
  );
}

/** The day's intake against its target, with a mark at the target and the zones past it. */
export function CalorieBar({
  eatenKcal,
  targetKcal,
  burnedKcal,
}: {
  eatenKcal: number;
  targetKcal: number;
  burnedKcal: number;
}) {
  // Labels are placed in points, to keep them inside the bar and apart.
  const [width, setWidth] = useState(0);
  const layout = calorieBarLayout(eatenKcal, targetKcal, burnedKcal);
  const hasYellow = layout.surplusPct > layout.goalPct;

  const labels = [{ text: 'Meta', pct: layout.goalPct }];
  if (hasYellow && ((layout.surplusPct - layout.goalPct) / 100) * width >= LABEL_WIDTH) {
    labels.push({ text: 'Superávit', pct: layout.surplusPct });
  }
  const goal = `Verde hasta tu meta de ${formatKcal(targetKcal)} kcal`;

  return (
    <View
      style={styles.bar}
      onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={
        hasYellow
          ? `${goal}, amarillo hasta ${formatKcal(layout.surplusFromKcal)} y rojo después`
          : `${goal} y rojo después`
      }
      accessibilityValue={{
        min: 0,
        max: wholeKcal(layout.scaleKcal),
        now: wholeKcal(eatenKcal),
      }}
    >
      <View style={styles.track}>
        {layout.fills.map((span) => (
          <Span key={span.zone} span={span} />
        ))}
      </View>
      <View style={styles.ruler}>
        {layout.zones.map((span) => (
          <Span key={span.zone} span={span} />
        ))}
      </View>
      <View style={[styles.goal, { left: `${layout.goalPct}%` }]} />
      <View style={styles.labels}>
        {width > 0 &&
          labels.map((label) => {
            const x = (label.pct / 100) * width;
            const left = Math.min(Math.max(x - LABEL_WIDTH / 2, 0), width - LABEL_WIDTH);
            const align = left === 0 ? 'left' : left === width - LABEL_WIDTH ? 'right' : 'center';
            return (
              <Text key={label.text} style={[styles.label, { left, textAlign: align }]}>
                {label.text}
              </Text>
            );
          })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    marginTop: spacing.sm,
  },
  track: {
    height: TRACK_HEIGHT,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
  },
  ruler: {
    height: RULER_HEIGHT,
    marginTop: RULER_GAP,
    borderRadius: radius.pill,
    overflow: 'hidden',
    opacity: 0.9,
  },
  span: {
    position: 'absolute',
    top: 0,
    bottom: 0,
  },
  goal: {
    position: 'absolute',
    top: -2,
    width: 2,
    height: TRACK_HEIGHT + RULER_GAP + RULER_HEIGHT + 4,
    marginLeft: -1,
    borderRadius: 1,
    backgroundColor: colors.textPrimary,
  },
  labels: {
    height: 16,
    marginTop: 2,
  },
  label: {
    ...typography.caption,
    position: 'absolute',
    top: 0,
    width: LABEL_WIDTH,
    color: colors.textSecondary,
  },
});
