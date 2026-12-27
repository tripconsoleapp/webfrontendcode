"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Loads one value from the backend for an admin page. `enabled: false`
 * skips loading (demo mode). `reload()` fetches again, e.g. after a decision.
 */
export function useBackendData<T>(load: () => Promise<T>, enabled: boolean) {
  const [state, setState] = useState<{ data: T | null; error: string | null; loading: boolean }>({
    data: null,
    error: null,
    loading: enabled,
  });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    load().then(
      (data) => !cancelled && setState({ data, error: null, loading: false }),
      (e: unknown) =>
        !cancelled && setState((s) => ({ ...s, error: e instanceof Error ? e.message : "Could not load data from the backend.", loading: false }))
    );
    return () => {
      cancelled = true;
    };
    // `load` is expected to be a stable module-level function.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, version]);

  const reload = useCallback(() => {
    setState((s) => ({ ...s, loading: true }));
    setVersion((v) => v + 1);
  }, []);

  return { ...state, reload };
}
