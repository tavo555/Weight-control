/**
 * Where step counts come from, in the order the app trusts them.
 *
 * Health Connect de-duplicates with the app priority set in its own settings,
 * which can rank the phone ahead of the watch and then drop the watch's steps
 * wherever the two overlap. Merging the raw records here keeps the watch first
 * whatever that setting says.
 */
export const STEP_SOURCES = ['WATCH', 'SAMSUNG_HEALTH', 'GOOGLE_FIT', 'OTHER'] as const;

export type StepSource = (typeof STEP_SOURCES)[number];

export const STEP_SOURCE_LABELS: Record<StepSource, string> = {
  WATCH: 'Reloj (Samsung Health)',
  SAMSUNG_HEALTH: 'Samsung Health (teléfono)',
  GOOGLE_FIT: 'Google Fit',
  OTHER: 'Otras apps',
};

export const SAMSUNG_HEALTH_PACKAGE = 'com.sec.android.app.shealth';
export const GOOGLE_FIT_PACKAGE = 'com.google.android.apps.fitness';

const APP_LABELS: Record<string, string> = {
  [SAMSUNG_HEALTH_PACKAGE]: 'Samsung Health',
  [GOOGLE_FIT_PACKAGE]: 'Google Fit',
  'com.google.android.apps.healthdata': 'Health Connect',
  'com.fitbit.FitbitMobile': 'Fitbit',
};

/** A readable name for the package that wrote a record. */
export function appLabel(packageName: string): string {
  return APP_LABELS[packageName] ?? packageName;
}

/** Health Connect's `Device.TYPE_WATCH`, which the library's enum leaves out. */
const DEVICE_TYPE_WATCH = 1;
/** Galaxy Watch models, for records that leave the device type unknown. */
const GALAXY_WATCH_MODEL = /^SM-[LR]\d/i;

export interface StepSample {
  startMs: number;
  endMs: number;
  count: number;
  /** Package of the app that wrote the record. */
  origin: string | null;
  deviceType: number | null;
  deviceModel: string | null;
}

export function stepSourceOf(sample: StepSample): StepSource {
  if (sample.origin === SAMSUNG_HEALTH_PACKAGE) {
    const watch =
      sample.deviceType === DEVICE_TYPE_WATCH ||
      (sample.deviceModel != null && GALAXY_WATCH_MODEL.test(sample.deviceModel));
    return watch ? 'WATCH' : 'SAMSUNG_HEALTH';
  }
  if (sample.origin === GOOGLE_FIT_PACKAGE) return 'GOOGLE_FIT';
  return 'OTHER';
}

export interface StepSourceSummary {
  /** Everything the source wrote for the day. */
  steps: number;
  /** What made it into the total once higher-priority sources took their time. */
  counted: number;
  records: number;
  /** End of the source's latest record, which shows how fresh its data is. */
  lastEndMs: number | null;
  /** Device models named in the records, to tell the watch from the phone. */
  models: string[];
}

export interface DaySteps {
  total: number;
  bySource: Record<StepSource, StepSourceSummary>;
}

interface Span {
  start: number;
  end: number;
  count: number;
}

/** The part of a record inside the day, with its steps in proportion to that part. */
function clipToDay(sample: StepSample, dayStartMs: number, dayEndMs: number): Span | null {
  if (!(sample.count > 0)) return null;

  const length = sample.endMs - sample.startMs;
  if (length <= 0) {
    const inside = sample.startMs >= dayStartMs && sample.startMs < dayEndMs;
    return inside ? { start: sample.startMs, end: sample.startMs + 1, count: sample.count } : null;
  }

  const start = Math.max(sample.startMs, dayStartMs);
  const end = Math.min(sample.endMs, dayEndMs);
  if (end <= start) return null;
  return { start, end, count: (sample.count * (end - start)) / length };
}

/** Index of the first taken span that ends after `time`; taken spans never overlap. */
function firstEndingAfter(taken: readonly Span[], time: number): number {
  let low = 0;
  let high = taken.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (taken[middle].end <= time) low = middle + 1;
    else high = middle;
  }
  return low;
}

/**
 * One day's steps, taking the sources in priority order.
 *
 * A record counts only when no record already taken overlaps it, so the watch's
 * records all count and the other sources fill only the time the watch has no
 * record for. An overlapping record is dropped whole rather than in part: a
 * coarse phone record's steps were most likely taken during the minutes the
 * watch already covers, and keeping the rest would count them twice.
 *
 * A record that crosses midnight counts for each day in proportion to its time on it.
 */
export function mergeDaySteps(
  samples: readonly StepSample[],
  dayStartMs: number,
  dayEndMs: number
): DaySteps {
  const bySource = {} as Record<StepSource, StepSourceSummary>;
  const tiers = {} as Record<StepSource, Span[]>;
  for (const source of STEP_SOURCES) {
    bySource[source] = { steps: 0, counted: 0, records: 0, lastEndMs: null, models: [] };
    tiers[source] = [];
  }

  for (const sample of samples) {
    const span = clipToDay(sample, dayStartMs, dayEndMs);
    if (!span) continue;

    const source = stepSourceOf(sample);
    const summary = bySource[source];
    summary.steps += span.count;
    summary.records += 1;
    summary.lastEndMs = Math.max(summary.lastEndMs ?? span.end, span.end);
    if (sample.deviceModel && !summary.models.includes(sample.deviceModel)) {
      summary.models.push(sample.deviceModel);
    }
    tiers[source].push(span);
  }

  const taken: Span[] = [];
  let total = 0;
  for (const source of STEP_SOURCES) {
    const spans = tiers[source].sort((a, b) => a.start - b.start);
    for (const span of spans) {
      const index = firstEndingAfter(taken, span.start);
      if (index < taken.length && taken[index].start < span.end) continue;

      taken.splice(index, 0, span);
      bySource[source].counted += span.count;
      total += span.count;
    }
  }

  for (const source of STEP_SOURCES) {
    bySource[source].steps = Math.round(bySource[source].steps);
    bySource[source].counted = Math.round(bySource[source].counted);
  }
  return { total: Math.round(total), bySource };
}
