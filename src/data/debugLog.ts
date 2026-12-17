/**
 * A line for a debugging session, in Metro's terminal and in `adb logcat`.
 * Silent outside development builds: health data does not belong in the
 * system log of an installed app.
 */
export function debugLog(scope: string, message: string, data?: unknown): void {
  if (!__DEV__) return;
  console.log(`[wc:${scope}] ${message}`, data === undefined ? '' : JSON.stringify(data));
}
