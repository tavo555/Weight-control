import { memo, useMemo, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import type { MetricDefinition } from '@/domain/entities/measurement';
import type { SeriesPoint } from '@/domain/usecases/ema';
import type { MetricSeries } from '@/domain/usecases/metricSeries';
import { colors, radius, spacing, typography } from '@/presentation/theme';
import { formatLongDate, formatShortDate, formatTime } from '@/presentation/utils/date';

const PADDING = { top: 16, right: 14, bottom: 26, left: 46 };
const GRID_LINES = 4;
/** Past this many readings the dots shrink so the line joining them stays readable. */
const DENSE_READINGS = 90;
/** Space between the selected point and the box when the box has to drop below it. */
const TOOLTIP_GAP = 12;

interface TrendChartProps {
  series: MetricSeries;
  definition: MetricDefinition;
  height?: number;
}

interface Selection {
  series: MetricSeries;
  index: number;
}

export function TrendChart({ series, definition, height = 240 }: TrendChartProps) {
  const [width, setWidth] = useState(0);
  // Tied to its series, so switching metric or range drops it.
  const [selection, setSelection] = useState<Selection | null>(null);

  const onLayout = (event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
  };

  const geometry = useMemo(
    () => buildGeometry(series, width, height),
    [series, width, height]
  );

  const gesture = useMemo(() => {
    const select = (x: number, toggle: boolean) => {
      if (!geometry) return;
      const index = nearestReading(geometry.readings, x);
      setSelection((current) => {
        if (current?.series !== series || current.index !== index) return { series, index };
        return toggle ? null : current;
      });
    };

    // Only a horizontal drag scrubs; a vertical one fails here and scrolls the summary.
    const scrub = Gesture.Pan()
      .runOnJS(true)
      .activeOffsetX([-8, 8])
      .failOffsetY([-12, 12])
      .onStart((event) => select(event.x, false))
      .onUpdate((event) => select(event.x, false));

    // Without a distance limit a quick vertical swipe would also count as a tap.
    const tap = Gesture.Tap()
      .runOnJS(true)
      .maxDistance(10)
      .onEnd((event, success) => {
        if (success) select(event.x, true);
      });

    return Gesture.Race(scrub, tap);
  }, [geometry, series]);

  const selected =
    geometry && selection?.series === series ? (geometry.readings[selection.index] ?? null) : null;

  return (
    <View style={styles.container} onLayout={onLayout}>
      {series.raw.length === 0 ? (
        <View style={[styles.placeholder, { height }]}>
          <Text style={styles.placeholderText}>
            Sin datos de {definition.label.toLowerCase()} en este periodo
          </Text>
        </View>
      ) : (
        geometry && (
          <GestureDetector gesture={gesture}>
            <View style={{ height }}>
              <ChartLayers
                geometry={geometry}
                width={width}
                height={height}
                precision={definition.precision}
              />
              {selected && (
                <View style={styles.overlay}>
                  <Svg width={width} height={height}>
                    <Line
                      x1={selected.x}
                      y1={PADDING.top}
                      x2={selected.x}
                      y2={height - PADDING.bottom}
                      stroke={colors.textMuted}
                      strokeWidth={1}
                      strokeDasharray="4 4"
                    />
                    <Circle
                      cx={selected.x}
                      cy={selected.y}
                      r={9}
                      fill={colors.chartRaw}
                      opacity={0.3}
                    />
                    <Circle
                      cx={selected.x}
                      cy={selected.y}
                      r={5}
                      fill={colors.chartRaw}
                      stroke={colors.textPrimary}
                      strokeWidth={2}
                    />
                  </Svg>
                  <ReadingTooltip
                    reading={selected}
                    trend={trendOnDay(series.trend, selected.t)}
                    definition={definition}
                    showYear={geometry.spansYears}
                    chartWidth={width}
                    chartHeight={height}
                  />
                </View>
              )}
            </View>
          </GestureDetector>
        )
      )}

      <View style={styles.legend}>
        <LegendItem color={colors.chartRaw} label="Mediciones" shape="dot" />
        <LegendItem color={colors.chartTrend} label="Tendencia EMA-7" shape="line" />
      </View>
    </View>
  );
}

/** Memoized so scrubbing only redraws the overlay, not every point. */
const ChartLayers = memo(function ChartLayers({
  geometry,
  width,
  height,
  precision,
}: {
  geometry: Geometry;
  width: number;
  height: number;
  precision: number;
}) {
  const dotRadius = geometry.readings.length > DENSE_READINGS ? 2 : 3;

  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.chartTrend} stopOpacity={0.18} />
          <Stop offset="1" stopColor={colors.chartTrend} stopOpacity={0} />
        </LinearGradient>
      </Defs>

      {geometry.gridLines.map((line) => (
        <Line
          key={`grid-${line.y}`}
          x1={PADDING.left}
          y1={line.y}
          x2={width - PADDING.right}
          y2={line.y}
          stroke={colors.chartGrid}
          strokeWidth={1}
        />
      ))}

      {geometry.gridLines.map((line) => (
        <SvgText
          key={`label-${line.y}`}
          x={PADDING.left - 8}
          y={line.y + 4}
          fill={colors.textMuted}
          fontSize={10}
          textAnchor="end">
          {line.value.toFixed(precision)}
        </SvgText>
      ))}

      {geometry.areaPath && <Path d={geometry.areaPath} fill="url(#trendFill)" />}

      {geometry.readingPath && (
        <Path
          d={geometry.readingPath}
          stroke={colors.chartRaw}
          strokeWidth={1.5}
          strokeLinejoin="round"
          opacity={0.6}
          fill="none"
        />
      )}

      {geometry.readings.map((point) => (
        <Circle
          key={`raw-${point.key}`}
          cx={point.x}
          cy={point.y}
          r={dotRadius}
          fill={colors.chartRaw}
        />
      ))}

      {geometry.trendPath && (
        <Path
          d={geometry.trendPath}
          stroke={colors.chartTrend}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      )}

      {geometry.lastTrendPoint && (
        <>
          <Circle
            cx={geometry.lastTrendPoint.x}
            cy={geometry.lastTrendPoint.y}
            r={7}
            fill={colors.chartTrend}
            opacity={0.18}
          />
          <Circle
            cx={geometry.lastTrendPoint.x}
            cy={geometry.lastTrendPoint.y}
            r={4}
            fill={colors.chartTrend}
          />
        </>
      )}

      {geometry.xLabels.map((label) => (
        <SvgText
          key={`x-${label.key}`}
          x={label.x}
          y={height - 6}
          fill={colors.textMuted}
          fontSize={10}
          textAnchor={label.anchor}>
          {label.text}
        </SvgText>
      ))}
    </Svg>
  );
});

function ReadingTooltip({
  reading,
  trend,
  definition,
  showYear,
  chartWidth,
  chartHeight,
}: {
  reading: PlottedReading;
  trend: number | null;
  definition: MetricDefinition;
  showYear: boolean;
  chartWidth: number;
  chartHeight: number;
}) {
  const [size, setSize] = useState({ width: 0, height: 0 });

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((current) =>
      current.width === width && current.height === height ? current : { width, height }
    );
  };

  // Moved with a transform rather than `left`, so the box always sizes to its text
  // instead of wrapping when it starts near the right edge.
  const left = Math.min(
    Math.max(reading.x - size.width / 2, 0),
    Math.max(chartWidth - size.width, 0)
  );
  // Rides at the top, clear of the finger, unless that would cover the point itself.
  const top =
    reading.y - TOOLTIP_GAP < size.height
      ? Math.min(reading.y + TOOLTIP_GAP, chartHeight - size.height)
      : 0;

  const date = showYear ? formatLongDate(reading.t) : formatShortDate(reading.t);
  const unit = definition.unit;

  return (
    <View
      onLayout={onLayout}
      style={[
        styles.tooltip,
        { top, transform: [{ translateX: left }] },
        size.width === 0 && styles.measuring,
      ]}>
      <View style={styles.tooltipValueRow}>
        <Text style={styles.tooltipValue}>{reading.value.toFixed(definition.precision)}</Text>
        {unit !== '' && <Text style={styles.tooltipUnit}>{unit}</Text>}
      </View>
      <Text style={styles.tooltipDate}>{`${date} · ${formatTime(reading.t)}`}</Text>
      {trend != null && (
        <Text style={styles.tooltipTrend}>
          {`Tendencia ${trend.toFixed(definition.precision)} ${unit}`.trim()}
        </Text>
      )}
    </View>
  );
}

function LegendItem({
  color,
  label,
  shape,
}: {
  color: string;
  label: string;
  shape: 'dot' | 'line';
}) {
  return (
    <View style={styles.legendItem}>
      <View
        style={[
          shape === 'dot' ? styles.legendDot : styles.legendLine,
          { backgroundColor: color },
        ]}
      />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

interface PlottedReading extends SeriesPoint {
  key: string;
  x: number;
  y: number;
}

interface Geometry {
  gridLines: { y: number; value: number }[];
  /** Same order as `series.raw`, which is chronological. */
  readings: PlottedReading[];
  readingPath: string | null;
  trendPath: string | null;
  areaPath: string | null;
  lastTrendPoint: { x: number; y: number } | null;
  xLabels: { key: string; x: number; text: string; anchor: 'start' | 'middle' | 'end' }[];
  spansYears: boolean;
}

function buildGeometry(series: MetricSeries, width: number, height: number): Geometry | null {
  if (width <= 0 || series.raw.length === 0) return null;

  const plotWidth = width - PADDING.left - PADDING.right;
  const plotHeight = height - PADDING.top - PADDING.bottom;
  if (plotWidth <= 0 || plotHeight <= 0) return null;

  const allValues = [...series.raw, ...series.trend].map((point) => point.value);
  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  // A flat series would collapse to a zero-height range, so give it a visible band.
  const span = rawMax - rawMin || Math.max(Math.abs(rawMax) * 0.02, 1);
  const yMin = rawMin - span * 0.12;
  const yMax = rawMax + span * 0.12;

  const times = series.raw.map((point) => point.t);
  const tMin = Math.min(...times);
  const tMax = Math.max(...times);
  const tSpan = tMax - tMin;

  const toX = (t: number) =>
    tSpan === 0 ? PADDING.left + plotWidth / 2 : PADDING.left + ((t - tMin) / tSpan) * plotWidth;
  const toY = (value: number) =>
    PADDING.top + plotHeight - ((value - yMin) / (yMax - yMin)) * plotHeight;

  const gridLines = Array.from({ length: GRID_LINES + 1 }, (_, index) => {
    const ratio = index / GRID_LINES;
    return {
      y: PADDING.top + plotHeight * ratio,
      value: yMax - (yMax - yMin) * ratio,
    };
  });

  const readings = series.raw.map((point, index) => ({
    ...point,
    key: `${point.t}-${index}`,
    x: toX(point.t),
    y: toY(point.value),
  }));
  const readingPath =
    readings.length > 1
      ? readings.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ')
      : null;

  const project = (points: readonly SeriesPoint[]) =>
    points.map((point) => ({ x: toX(point.t), y: toY(point.value) }));

  const trendCoords = project(series.trend);
  const trendPath = buildSmoothPath(trendCoords);
  const areaPath =
    trendPath && trendCoords.length > 1
      ? `${trendPath} L ${trendCoords[trendCoords.length - 1].x} ${PADDING.top + plotHeight} L ${
          trendCoords[0].x
        } ${PADDING.top + plotHeight} Z`
      : null;

  const lastTrendPoint = trendCoords[trendCoords.length - 1] ?? null;

  const xLabels: Geometry['xLabels'] =
    tSpan === 0
      ? [{ key: 'only', x: toX(tMin), text: formatShortDate(tMin), anchor: 'middle' }]
      : [
          { key: 'start', x: PADDING.left, text: formatShortDate(tMin), anchor: 'start' },
          {
            key: 'mid',
            x: PADDING.left + plotWidth / 2,
            text: formatShortDate(tMin + tSpan / 2),
            anchor: 'middle',
          },
          { key: 'end', x: width - PADDING.right, text: formatShortDate(tMax), anchor: 'end' },
        ];

  const spansYears = new Date(tMin).getFullYear() !== new Date(tMax).getFullYear();

  return {
    gridLines,
    readings,
    readingPath,
    trendPath,
    areaPath,
    lastTrendPoint,
    xLabels,
    spansYears,
  };
}

/** Binary search over x, which grows with time because the readings are chronological. */
function nearestReading(readings: readonly PlottedReading[], x: number): number {
  let low = 0;
  let high = readings.length - 1;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (readings[middle].x < x) low = middle + 1;
    else high = middle;
  }
  return low > 0 && x - readings[low - 1].x <= readings[low].x - x ? low - 1 : low;
}

/** The trend has one point per day, dated with that day's last reading. */
function trendOnDay(trend: readonly SeriesPoint[], t: number): number | null {
  const day = new Date(t).toDateString();
  return trend.find((point) => new Date(point.t).toDateString() === day)?.value ?? null;
}

/** Catmull-Rom style smoothing so the EMA reads as a curve rather than a polyline. */
function buildSmoothPath(points: { x: number; y: number }[]): string | null {
  if (points.length === 0) return null;
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let path = `M ${points[0].x} ${points[0].y}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    const controlX = (current.x + next.x) / 2;
    path += ` C ${controlX} ${current.y}, ${controlX} ${next.y}, ${next.x} ${next.y}`;
  }
  return path;
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
  },
  placeholderText: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    pointerEvents: 'none',
  },
  tooltip: {
    position: 'absolute',
    left: 0,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    gap: 1,
  },
  measuring: {
    opacity: 0,
  },
  tooltipValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs,
  },
  tooltipValue: {
    ...typography.heading,
    color: colors.textPrimary,
  },
  tooltipUnit: {
    ...typography.caption,
    color: colors.textMuted,
  },
  tooltipDate: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  tooltipTrend: {
    ...typography.caption,
    color: colors.chartTrend,
  },
  legend: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginTop: spacing.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: radius.pill,
  },
  legendLine: {
    width: 16,
    height: 3,
    borderRadius: radius.pill,
  },
  legendText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});
