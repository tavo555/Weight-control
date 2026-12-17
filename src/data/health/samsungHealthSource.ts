import type { ActivityDataSource, ActivityStatus } from '@/domain/health/ports';

const UNAVAILABLE: ActivityStatus = {
  access: 'UNAVAILABLE',
  bodyComposition: false,
  problem: 'NOT_LINKED',
  detail: null,
};

/**
 * Fallback for every platform except Android, where Metro picks
 * `samsungHealthSource.android.ts`.
 */
export function createSamsungHealthSource(): ActivityDataSource {
  return {
    async status() {
      return UNAVAILABLE;
    },
    async requestAccess() {
      return UNAVAILABLE;
    },
    async readDaily() {
      return null;
    },
    async readBodyComposition() {
      return null;
    },
  };
}
