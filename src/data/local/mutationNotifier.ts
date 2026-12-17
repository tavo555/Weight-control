/**
 * Minimal fan-out used by the repositories to announce local writes, so the UI
 * can invalidate its reads without every screen polling SQLite.
 */
export class MutationNotifier {
  private listeners = new Set<() => void>();

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  emit(): void {
    for (const listener of this.listeners) listener();
  }
}
