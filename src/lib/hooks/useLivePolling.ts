'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type RealtimeChannelStatus =
  | 'CONNECTING'
  | 'SUBSCRIBED'
  | 'CHANNEL_ERROR'
  | 'TIMED_OUT'
  | 'CLOSED';

export const TERMINAL_SCAN_STATUSES = new Set([
  'COMPLETED',
  'FAILED',
  'CANCELLED',
]);

export function isNonTerminalScanStatus(status?: string | null): boolean {
  const normalized = (status || '').trim().toUpperCase();
  return Boolean(normalized) && !TERMINAL_SCAN_STATUSES.has(normalized);
}

export function isRealtimeDisconnectedStatus(
  status: RealtimeChannelStatus
): boolean {
  return (
    status === 'CHANNEL_ERROR' ||
    status === 'TIMED_OUT' ||
    status === 'CLOSED'
  );
}

export interface LivePollingFetchContext {
  signal: AbortSignal;
  isInitial: boolean;
}

export interface UseLivePollingOptions {
  /** Async fetch function invoked on mount, refresh, debounced Realtime events, catch-up, and fallback polls. */
  fetcher: (context: LivePollingFetchContext) => Promise<void>;
  /** Periodic/fallback polling interval in milliseconds. */
  intervalMs: number;
  /** Domain predicate indicating whether periodic polling should be active (e.g. non-terminal scan or activeScanCount > 0). */
  isActive: boolean;
  /** Whether polling and automatic refreshes are enabled (defaults to true). */
  enabled?: boolean;
  /** Key whose change aborts any in-flight request, clears pending timers, and triggers a fresh initial fetch (e.g. scanId). */
  resetKey?: string | number;
  /** Trailing debounce window in milliseconds for triggerDebounced (defaults to 500). */
  debounceMs?: number;
  /**
   * When true, periodic polling acts as a fallback for Supabase Realtime:
   * timers stay paused while status is SUBSCRIBED (or CONNECTING) and activate
   * only when status enters CHANNEL_ERROR, TIMED_OUT, or CLOSED while isActive is true.
   */
  realtimeManaged?: boolean;
  /** Whether to run an initial fetch on mount / resetKey change (defaults to true). */
  fetchOnMount?: boolean;
}

export interface RefreshOptions {
  isInitial?: boolean;
}

export interface UseLivePollingResult {
  /** Trigger an immediate fetch (or queue one trailing fetch if a request is already in flight). */
  refresh: (options?: RefreshOptions) => Promise<void>;
  /** Schedule a trailing debounced refresh (skipped while document.hidden is true). */
  triggerDebounced: () => void;
  /** Current Supabase Realtime channel status. */
  realtimeStatus: RealtimeChannelStatus;
  /** Pass directly to Supabase channel.subscribe((status) => handleRealtimeStatus(status)). */
  handleRealtimeStatus: (status: string) => void;
}

function normalizeRealtimeStatus(status: string): RealtimeChannelStatus {
  switch (status) {
    case 'SUBSCRIBED':
    case 'CHANNEL_ERROR':
    case 'TIMED_OUT':
    case 'CLOSED':
      return status;
    default:
      return 'CONNECTING';
  }
}

export function useLivePolling({
  fetcher,
  intervalMs,
  isActive,
  enabled = true,
  resetKey,
  debounceMs = 500,
  realtimeManaged = false,
  fetchOnMount = true,
}: UseLivePollingOptions): UseLivePollingResult {
  const [isHidden, setIsHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );
  const [realtimeState, setRealtimeState] = useState<{
    key: string | number | undefined;
    status: RealtimeChannelStatus;
  }>({
    key: resetKey,
    status: 'CONNECTING',
  });

  const realtimeStatus: RealtimeChannelStatus =
    realtimeState.key === resetKey ? realtimeState.status : 'CONNECTING';

  const fetcherRef = useRef(fetcher);
  const enabledRef = useRef(enabled);
  const debounceMsRef = useRef(debounceMs);
  const isHiddenRef = useRef(isHidden);
  const resetKeyRef = useRef(resetKey);

  useEffect(() => {
    fetcherRef.current = fetcher;
    enabledRef.current = enabled;
    debounceMsRef.current = debounceMs;
    isHiddenRef.current = isHidden;
    resetKeyRef.current = resetKey;
  }, [fetcher, enabled, debounceMs, isHidden, resetKey]);

  const inFlightRef = useRef(false);
  const pendingRef = useRef(false);
  const pendingIsInitialRef = useRef(false);
  const pendingResolversRef = useRef<Array<() => void>>([]);
  const abortControllerRef = useRef<AbortController | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const generationRef = useRef(0);

  const clearDebounceTimer = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  }, []);

  const resolvePendingWaiters = useCallback(() => {
    const waiters = pendingResolversRef.current;
    pendingResolversRef.current = [];
    for (const resolve of waiters) {
      resolve();
    }
  }, []);

  const executeFetch = useCallback(
    async (
      initialFlag: boolean,
      initialResolvers: Array<() => void> = []
    ): Promise<void> => {
      if (!enabledRef.current) {
        for (const resolve of initialResolvers) resolve();
        return;
      }

      const runGeneration = generationRef.current;
      let currentIsInitial = initialFlag;
      let currentResolvers = initialResolvers;
      inFlightRef.current = true;

      while (true) {
        const controller = new AbortController();
        abortControllerRef.current = controller;

        try {
          await fetcherRef.current({
            signal: controller.signal,
            isInitial: currentIsInitial,
          });
        } catch (err: unknown) {
          if (
            controller.signal.aborted ||
            (err instanceof Error && err.name === 'AbortError')
          ) {
            // Expected cancellation on unmount or resetKey change.
          } else {
            for (const resolve of currentResolvers) resolve();
            if (generationRef.current === runGeneration) {
              if (abortControllerRef.current === controller) {
                abortControllerRef.current = null;
              }
              inFlightRef.current = false;
            }
            throw err;
          }
        }

        for (const resolve of currentResolvers) resolve();

        if (generationRef.current !== runGeneration) {
          return;
        }

        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }

        if (pendingRef.current && enabledRef.current) {
          currentIsInitial = pendingIsInitialRef.current;
          currentResolvers = pendingResolversRef.current;
          pendingRef.current = false;
          pendingIsInitialRef.current = false;
          pendingResolversRef.current = [];
          continue;
        }

        inFlightRef.current = false;
        return;
      }
    },
    []
  );

  const refresh = useCallback(
    (options?: RefreshOptions): Promise<void> => {
      if (!enabledRef.current) {
        return Promise.resolve();
      }

      const isInitial = Boolean(options?.isInitial);

      if (inFlightRef.current) {
        pendingRef.current = true;
        pendingIsInitialRef.current = pendingIsInitialRef.current || isInitial;
        return new Promise<void>((resolve) => {
          pendingResolversRef.current.push(resolve);
        });
      }

      return executeFetch(isInitial);
    },
    [executeFetch]
  );

  const triggerDebounced = useCallback(() => {
    if (!enabledRef.current) return;
    if (typeof document !== 'undefined' && document.hidden) return;

    clearDebounceTimer();
    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null;
      if (!enabledRef.current) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      void refresh();
    }, debounceMsRef.current);
  }, [clearDebounceTimer, refresh]);

  const handleRealtimeStatus = useCallback((status: string) => {
    setRealtimeState({
      key: resetKeyRef.current,
      status: normalizeRealtimeStatus(status),
    });
  }, []);

  // Lifecycle: initial fetch on mount / resetKey change, and abort/cleanup on unmount or resetKey change.
  useEffect(() => {
    if (enabled && fetchOnMount) {
      void refresh({ isInitial: true });
    }

    return () => {
      generationRef.current += 1;
      clearDebounceTimer();
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      inFlightRef.current = false;
      pendingRef.current = false;
      pendingIsInitialRef.current = false;
      resolvePendingWaiters();
    };
  }, [
    enabled,
    resetKey,
    fetchOnMount,
    refresh,
    clearDebounceTimer,
    resolvePendingWaiters,
  ]);

  // Browser visibilitychange listener: pause while hidden, catch-up fetch once when visible again.
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const handleVisibilityChange = () => {
      const nowHidden = document.hidden;
      const wasHidden = isHiddenRef.current;
      isHiddenRef.current = nowHidden;
      setIsHidden(nowHidden);

      if (nowHidden) {
        clearDebounceTimer();
      } else if (wasHidden && enabledRef.current) {
        void refresh();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [clearDebounceTimer, refresh]);

  // Periodic / fallback polling interval gated by enabled, isActive, visibility, and Realtime status.
  const shouldPoll =
    enabled &&
    isActive &&
    !isHidden &&
    intervalMs > 0 &&
    (!realtimeManaged || isRealtimeDisconnectedStatus(realtimeStatus));

  useEffect(() => {
    if (!shouldPoll) return;

    const intervalId = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      void refresh();
    }, intervalMs);

    return () => {
      clearInterval(intervalId);
    };
  }, [shouldPoll, intervalMs, refresh]);

  return {
    refresh,
    triggerDebounced,
    realtimeStatus,
    handleRealtimeStatus,
  };
}
