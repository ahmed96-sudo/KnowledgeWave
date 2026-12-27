import { useMemo } from "react";

/** A fresh key: 8-128 chars of [A-Za-z0-9_.:-]. `randomUUID` needs a secure context (https/localhost), so fall back for plain-http LAN testing. */
export const newKey = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `k-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 12)}`;

/** One key per user intention: stable across calls until `reset()` (after success, or when the inputs change). */
export function createKeyHolder() {
  let current: string | null = null;
  return {
    key: () => (current ??= newKey()),
    reset: () => { current = null; },
  };
}

/**
 * `key()` creates the key lazily the first time it is needed and returns the SAME key afterwards, so a retry or a
 * double submit re-sends it. Call `reset()` once the action succeeded or its inputs changed. Never create a key per click.
 */
export function useIdempotencyKey() {
  return useMemo(() => createKeyHolder(), []);
}
