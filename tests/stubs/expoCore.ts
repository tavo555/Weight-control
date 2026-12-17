/** The tests put the fake native modules in `globalThis.__nativeModules`. */
export function requireOptionalNativeModule<T>(name: string): T | null {
  const modules = (globalThis as { __nativeModules?: Record<string, unknown> }).__nativeModules;
  return (modules?.[name] as T | undefined) ?? null;
}
