import { EMPTY_SNAPSHOT, type HealthDataSource } from '@/domain/health/ports';

/**
 * Fallback for every platform except Android. Metro picks
 * `healthConnectSource.android.ts` on Android, so the native module is never
 * bundled on iOS or web.
 */
export function createHealthConnectSource(): HealthDataSource {
  return {
    async checkAvailability() {
      return 'UNAVAILABLE';
    },
    async getGrantedKinds() {
      return [];
    },
    async requestAccess() {
      return [];
    },
    async read() {
      return EMPTY_SNAPSHOT;
    },
    async hasNewMeasurements() {
      return false;
    },
    async checkSteps() {
      return null;
    },
    async checkCalories() {
      return null;
    },
    openSettings() {},
  };
}
