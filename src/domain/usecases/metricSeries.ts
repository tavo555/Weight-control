import { localDayNumber } from '@/domain/entities/energy';
import { metricValue, type BodyMeasurement, type MetricKey } from '@/domain/entities/measurement';
import {
  averageByDay,
  exponentialMovingAverage,
  DEFAULT_EMA_PERIOD,
  type SeriesPoint,
} from '@/domain/usecases/ema';
import { fitLine, MIN_WEIGH_IN_DAYS, MIN_WEIGH_IN_SPAN_DAYS } from '@/domain/usecases/linearFit';

export type RangeKey = '7D' | '30D' | '90D' | '1A' | 'TODO';

export interface RangeDefinition {
  key: RangeKey;
  label: string;
  /** Compact form for the range selector, where five options share one row. */
  shortLabel: string;
  /** `null` means every stored sample. */
  days: number | null;
}

export const RANGES: RangeDefinition[] = [
  { key: '7D', label: '7 días', shortLabel: '7D', days: 7 },
  { key: '30D', label: '30 días', shortLabel: '1M', days: 30 },
  { key: '90D', label: '90 días', shortLabel: '3M', days: 90 },
  { key: '1A', label: '1 año', shortLabel: '1A', days: 365 },
  { key: 'TODO', label: 'Todo', shortLabel: 'Todo', days: null },
];

const MS_PER_DAY = 86_400_000;

export interface MetricSeries {
  metric: MetricKey;
  /** Raw scale readings, chronologically ascending. */
  raw: SeriesPoint[];
  /** EMA overlay computed from the day-averaged raw series. */
  trend: SeriesPoint[];
  latestRaw: SeriesPoint | null;
  latestTrend: SeriesPoint | null;
  /** How much the least-squares line through the window moves from the first reading to the last. */
  change: number | null;
  /**
   * That line's slope, in kg (or unit) per week; null until the window holds
   * `MIN_WEIGH_IN_DAYS` days with readings spanning `MIN_WEIGH_IN_SPAN_DAYS`.
   */
  weeklyRate: number | null;
  /** Days with a reading in the window. */
  readingDays: number;
  /** Days between the first of them and the last. */
  spanDays: number;
}

export function buildMetricSeries(
  measurements: readonly BodyMeasurement[],
  metric: MetricKey,
  rangeDays: number | null,
  /** Only needed for BMI, which is derived from weight and height. */
  heightCm: number | null = null,
  emaPeriod: number = DEFAULT_EMA_PERIOD
): MetricSeries {
  const cutoff = rangeDays == null ? Number.NEGATIVE_INFINITY : Date.now() - rangeDays * MS_PER_DAY;

  const raw: SeriesPoint[] = [];
  for (const measurement of measurements) {
    if (measurement.recordedAt < cutoff) continue;
    const value = metricValue(measurement, metric, heightCm);
    if (value == null) continue;
    raw.push({ t: measurement.recordedAt, value });
  }
  raw.sort((a, b) => a.t - b.t);

  const daily = averageByDay(raw);
  const trend = exponentialMovingAverage(daily, emaPeriod);

  const latestRaw = raw.length > 0 ? raw[raw.length - 1] : null;
  const latestTrend = trend.length > 0 ? trend[trend.length - 1] : null;

  const days = daily.map((point) => ({ day: localDayNumber(point.t), value: point.value }));
  const fit = fitLine(days);
  const spanDays = days.length > 0 ? days[days.length - 1].day - days[0].day : 0;
  const enough = days.length >= MIN_WEIGH_IN_DAYS && spanDays >= MIN_WEIGH_IN_SPAN_DAYS;

  return {
    metric,
    raw,
    trend,
    latestRaw,
    latestTrend,
    change: fit ? fit.slope * spanDays : null,
    weeklyRate: fit && enough ? fit.slope * 7 : null,
    readingDays: days.length,
    spanDays,
  };
}
