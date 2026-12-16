import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Tiny data-loading hook: re-runs when deps change, exposes refresh for pull-to-refresh,
 * and can poll silently every `refreshMs` (keeps showing old data while it reloads).
 */
export function useAsync<T>(load: () => Promise<T>, deps: unknown[], refreshMs?: number) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const counter = useRef(0);

  const run = useCallback(async (silent = false) => {
    const id = ++counter.current;
    if (!silent) setLoading(true);
    setError(null);
    try {
      const result = await load();
      if (id === counter.current) {
        setData(result);
        setUpdatedAt(Date.now());
      }
    } catch (e) {
      if (id === counter.current) setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (id === counter.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    run();
    if (!refreshMs) return;
    const timer = setInterval(() => run(true), refreshMs);
    return () => clearInterval(timer);
  }, [run, refreshMs]);

  return { data, error, loading, updatedAt, refresh: () => run() };
}

export const REFRESH_MS = 60 * 1000;
