"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";

interface CacheEntry {
  data: unknown;
  timestamp: number;
}

const DEFAULT_TTL_MS = 60_000;

const cache = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<unknown>>();

export function getCachedDashboardData<T>(
  key: string
): { data: T; timestamp: number } | undefined {
  const entry = cache.get(key);
  if (!entry) return undefined;
  return entry as { data: T; timestamp: number };
}

export function setCachedDashboardData<T>(key: string, data: T): void {
  cache.set(key, { data, timestamp: Date.now() });
}

export function invalidateDashboardCache(prefix?: string): void {
  if (!prefix) {
    cache.clear();
    inflight.clear();
    return;
  }

  for (const key of cache.keys()) {
    if (key.startsWith(prefix)) {
      cache.delete(key);
    }
  }

  for (const key of inflight.keys()) {
    if (key.startsWith(prefix)) {
      inflight.delete(key);
    }
  }
}

export interface UseCachedDashboardDataOptions {
  ttlMs?: number;
  onError?: (err: Error) => void;
}

export interface RefetchOptions {
  force?: boolean;
  silent?: boolean;
}

export interface UseCachedDashboardDataResult<T> {
  data: T | undefined;
  setData: Dispatch<SetStateAction<T | undefined>>;
  isLoading: boolean;
  isValidating: boolean;
  error: Error | null;
  refetch: (options?: RefetchOptions) => Promise<T | undefined>;
}

export function useCachedDashboardData<T>(
  key: string | null,
  fetcher: () => Promise<T>,
  options?: UseCachedDashboardDataOptions
): UseCachedDashboardDataResult<T> {
  const ttlMs = options?.ttlMs ?? DEFAULT_TTL_MS;
  const fetcherRef = useRef(fetcher);
  const onErrorRef = useRef(options?.onError);

  fetcherRef.current = fetcher;
  onErrorRef.current = options?.onError;

  const [data, setDataState] = useState<T | undefined>(() =>
    key ? getCachedDashboardData<T>(key)?.data : undefined
  );
  const [isLoading, setIsLoading] = useState<boolean>(() =>
    Boolean(key && !getCachedDashboardData<T>(key))
  );
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const keyRef = useRef(key);
  keyRef.current = key;

  const setData: Dispatch<SetStateAction<T | undefined>> = useCallback(
    (action) => {
      setDataState((prev) => {
        const next =
          typeof action === "function"
            ? (action as (prevState: T | undefined) => T | undefined)(prev)
            : action;
        const activeKey = keyRef.current;
        if (activeKey && next !== undefined) {
          setCachedDashboardData(activeKey, next);
        }
        return next;
      });
    },
    []
  );

  const runFetch = useCallback(
    async (
      targetKey: string,
      opts: { force?: boolean; silent?: boolean } = {},
      isCancelled?: () => boolean
    ): Promise<T | undefined> => {
      const existingEntry = getCachedDashboardData<T>(targetKey);
      const showSpinner = !opts.silent && !existingEntry;

      if (showSpinner) {
        setIsLoading(true);
      } else {
        setIsValidating(true);
      }
      setError(null);

      let promise = opts.force
        ? undefined
        : (inflight.get(targetKey) as Promise<T> | undefined);

      if (!promise) {
        promise = fetcherRef.current().then((result) => {
          setCachedDashboardData(targetKey, result);
          return result;
        });
        inflight.set(targetKey, promise);
        promise
          .finally(() => {
            if (inflight.get(targetKey) === promise) {
              inflight.delete(targetKey);
            }
          })
          .catch(() => undefined);
      }

      try {
        const result = await promise;
        if (!isCancelled?.() && keyRef.current === targetKey) {
          setDataState(result);
          setError(null);
        }
        return result;
      } catch (err) {
        const normalized =
          err instanceof Error ? err : new Error("Failed to load data");
        if (!isCancelled?.() && keyRef.current === targetKey) {
          setError(normalized);
          onErrorRef.current?.(normalized);
        }
        return undefined;
      } finally {
        if (!isCancelled?.() && keyRef.current === targetKey) {
          setIsLoading(false);
          setIsValidating(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (!key) {
      setIsLoading(false);
      setIsValidating(false);
      return;
    }

    let cancelled = false;
    const entry = getCachedDashboardData<T>(key);

    if (entry) {
      setDataState(entry.data);
      setIsLoading(false);
      if (Date.now() - entry.timestamp < ttlMs) {
        setIsValidating(false);
        return;
      }
      void runFetch(key, { silent: true }, () => cancelled);
    } else {
      setDataState(undefined);
      void runFetch(key, { silent: false }, () => cancelled);
    }

    return () => {
      cancelled = true;
    };
  }, [key, ttlMs, runFetch]);

  const refetch = useCallback(
    async (opts?: RefetchOptions): Promise<T | undefined> => {
      const activeKey = keyRef.current;
      if (!activeKey) return undefined;
      return runFetch(activeKey, {
        force: opts?.force ?? true,
        silent: opts?.silent ?? Boolean(getCachedDashboardData(activeKey)),
      });
    },
    [runFetch]
  );

  return { data, setData, isLoading, isValidating, error, refetch };
}
