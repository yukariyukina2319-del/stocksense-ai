import { useCallback, useEffect, useRef, useState } from "react";

/** Tiny data-loading hook: re-runs when deps change, exposes refresh for pull-to-refresh. */
export function useAsync<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const counter = useRef(0);

  const run = useCallback(async () => {
    const id = ++counter.current;
    setLoading(true);
    setError(null);
    try {
      const result = await load();
      if (id === counter.current) setData(result);
    } catch (e) {
      if (id === counter.current) setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (id === counter.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    run();
  }, [run]);

  return { data, error, loading, refresh: run };
}
