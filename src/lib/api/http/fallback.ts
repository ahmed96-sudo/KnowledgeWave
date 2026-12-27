/**
 * Phase-by-phase migration helper: in http mode, calls that have no http implementation yet still run the mock,
 * with a one-time console warning. Remove the wrapper for a group once all of it is on http (planned: gone by Phase 4).
 */
export function withMockFallback<T extends object>(name: string, mock: T): T {
  const warned = new Set<string>();
  return Object.fromEntries(
    Object.entries(mock).map(([key, fn]) => [
      key,
      typeof fn === "function"
        ? (...args: unknown[]) => {
            if (!warned.has(key)) { warned.add(key); console.warn(`[http mode] ${name}.${key} still uses the MOCK implementation`); }
            return (fn as (...a: unknown[]) => unknown)(...args);
          }
        : fn,
    ]),
  ) as T;
}
