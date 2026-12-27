import { useCallback, useRef } from "react";

/** Wraps an async handler so a second call while the first is still running is ignored (double clicks, key + button). */
export function useOnceAtATime() {
  const running = useRef(false);
  return useCallback(<A extends unknown[]>(fn: (...args: A) => Promise<void>) => async (...args: A) => {
    if (running.current) return;
    running.current = true;
    try { await fn(...args); } finally { running.current = false; }
  }, []);
}
