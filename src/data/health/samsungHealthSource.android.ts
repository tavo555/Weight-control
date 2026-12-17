import { requireOptionalNativeModule } from 'expo';

import { debugLog } from '@/data/debugLog';
import { localDayKey } from '@/domain/entities/energy';
import type {
  ActivityDataSource,
  ActivityProblem,
  ActivityStatus,
} from '@/domain/health/ports';
import type { DailyActivity } from '@/domain/health/watchActivity';
import type { WatchComposition } from '@/domain/health/watchComposition';

/** Each kind of data is a permission of its own in Samsung Health. */
type WatchData = 'ACTIVITY' | 'BODY_COMPOSITION';

interface NativeComposition {
  uid: string;
  /** Epoch milliseconds. */
  recordedAt: number;
  weightKg: number | null;
  skeletalMuscleKg: number | null;
  bodyWaterLiters: number | null;
}

interface SamsungHealthModule {
  /** False in a build made without Samsung's SDK. */
  isLinked(): boolean;
  /** The kinds of data the user lets the app read. */
  getAccess(): Promise<WatchData[]>;
  requestAccess(): Promise<WatchData[]>;
  /** Local days in [startDay, endDay), as `YYYY-MM-DD`. */
  readDailyActivity(startDay: string, endDay: string): Promise<DailyActivity[]>;
  /** Measurements taken from `startMs` to `endMs`, oldest first. */
  readBodyComposition(startMs: number, endMs: number): Promise<NativeComposition[]>;
}

const PROBLEM_BY_CODE: Record<string, ActivityProblem> = {
  ERR_SAMSUNG_HEALTH_NOT_LINKED: 'NOT_LINKED',
  ERR_SAMSUNG_HEALTH_PLATFORM: 'PLATFORM',
  ERR_SAMSUNG_HEALTH_AUTHORIZATION: 'AUTHORIZATION',
};

const NOT_LINKED: ActivityStatus = {
  access: 'UNAVAILABLE',
  bodyComposition: false,
  problem: 'NOT_LINKED',
  detail: null,
};

function unavailable(error: unknown): ActivityStatus {
  const { code, message } = (error ?? {}) as { code?: unknown; message?: unknown };
  return {
    access: 'UNAVAILABLE',
    bodyComposition: false,
    problem: (typeof code === 'string' && PROBLEM_BY_CODE[code]) || 'OTHER',
    detail: typeof message === 'string' ? message : String(error),
  };
}

/**
 * Samsung Health may have to start up before it answers, which takes a few
 * seconds; a call it never answers must still let the import finish.
 */
const READ_TIMEOUT_MS = 30_000;

function withinTimeout<T>(call: Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Samsung Health no contestó en ${READ_TIMEOUT_MS / 1000} s`)),
      READ_TIMEOUT_MS
    );
    call.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

function nextDayKey(timestamp: number): string {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + 1);
  return localDayKey(date.getTime());
}

/** Samsung Health's own data, through the local `samsung-health` module. */
export function createSamsungHealthSource(): ActivityDataSource {
  // Absent from a build older than the module, and from Expo Go.
  const native = requireOptionalNativeModule<SamsungHealthModule>('SamsungHealth');
  const linked = native?.isLinked() ?? false;

  async function settle(
    action: string,
    run: (module: SamsungHealthModule) => Promise<WatchData[]>
  ): Promise<ActivityStatus> {
    if (!native || !linked) {
      debugLog('samsung', `${action}: sin SDK`, { module: native != null, linked });
      return NOT_LINKED;
    }
    try {
      const granted = await run(native);
      const status: ActivityStatus = {
        access: granted.includes('ACTIVITY') ? 'GRANTED' : 'NOT_GRANTED',
        bodyComposition: granted.includes('BODY_COMPOSITION'),
        problem: null,
        detail: null,
      };
      debugLog('samsung', action, status);
      return status;
    } catch (error) {
      const status = unavailable(error);
      debugLog('samsung', `${action}: error`, status);
      return status;
    }
  }

  return {
    status: () => settle('acceso', (module) => module.getAccess()),
    requestAccess: () => settle('pedir acceso', (module) => module.requestAccess()),

    async readDaily(since, until) {
      if (!native || !linked) return null;
      // The end is exclusive, so the day after `until` makes the range include it.
      const range = { startDay: localDayKey(since), endDay: nextDayKey(until) };
      try {
        const days = await withinTimeout(native.readDailyActivity(range.startDay, range.endDay));
        debugLog('samsung', 'actividad por día', { ...range, days });
        // Nothing past `until` may reach the import, whatever the SDK makes of the range's end.
        return days.filter((entry) => entry.day >= range.startDay && entry.day < range.endDay);
      } catch (error) {
        debugLog('samsung', 'actividad por día: error', { ...range, ...unavailable(error) });
        return null;
      }
    },

    async readBodyComposition(since, until) {
      if (!native || !linked) return null;
      try {
        const points = await withinTimeout(native.readBodyComposition(since, until));
        debugLog('samsung', 'composición corporal', { since, until, points });
        return points.map(
          (point): WatchComposition => ({
            recordedAt: point.recordedAt,
            skeletalMuscleKg: point.skeletalMuscleKg,
            // Samsung Health keeps body water in liters, and a liter of it weighs a kilo.
            bodyWaterKg: point.bodyWaterLiters,
          })
        );
      } catch (error) {
        debugLog('samsung', 'composición corporal: error', { since, until, ...unavailable(error) });
        return null;
      }
    },
  };
}
