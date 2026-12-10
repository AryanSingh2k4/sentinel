import { renderHook, act } from '@testing-library/react';
import {
  useLivePolling,
  isNonTerminalScanStatus,
} from '@/lib/hooks/useLivePolling';

function setDocumentHidden(hidden: boolean) {
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    get: () => hidden,
  });
}

function createDeferred<T = void>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('isNonTerminalScanStatus', () => {
  it('identifies active vs terminal statuses', () => {
    expect(isNonTerminalScanStatus('QUEUED')).toBe(true);
    expect(isNonTerminalScanStatus('RECON')).toBe(true);
    expect(isNonTerminalScanStatus('SECRETS')).toBe(true);
    expect(isNonTerminalScanStatus('ATTACK')).toBe(true);
    expect(isNonTerminalScanStatus('COMPLETED')).toBe(false);
    expect(isNonTerminalScanStatus('FAILED')).toBe(false);
    expect(isNonTerminalScanStatus('CANCELLED')).toBe(false);
    expect(isNonTerminalScanStatus('completed')).toBe(false);
    expect(isNonTerminalScanStatus('')).toBe(false);
    expect(isNonTerminalScanStatus(null)).toBe(false);
  });
});

describe('useLivePolling', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setDocumentHidden(false);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('deduplicates concurrent refreshes and runs exactly one trailing refresh after in-flight finishes', async () => {
    const deferred1 = createDeferred();
    const deferred2 = createDeferred();
    let activeCount = 0;
    let maxConcurrent = 0;
    let callIndex = 0;

    const fetcher = jest.fn(async () => {
      activeCount += 1;
      maxConcurrent = Math.max(maxConcurrent, activeCount);
      const current = ++callIndex;
      try {
        if (current === 1) await deferred1.promise;
        if (current === 2) await deferred2.promise;
      } finally {
        activeCount -= 1;
      }
    });

    const { result } = renderHook(() =>
      useLivePolling({
        fetcher,
        intervalMs: 2000,
        isActive: false,
      })
    );

    // Mount triggers call #1
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(maxConcurrent).toBe(1);

    // Trigger 5 overlapping refreshes while call #1 is in flight
    let trailingPromise!: Promise<void>;
    act(() => {
      void result.current.refresh();
      void result.current.refresh();
      void result.current.refresh();
      void result.current.refresh();
      trailingPromise = result.current.refresh();
    });

    // Still only 1 in-flight request
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Complete call #1 -> should automatically run exactly 1 trailing request (#2)
    await act(async () => {
      deferred1.resolve();
      await Promise.resolve();
    });

    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(maxConcurrent).toBe(1);

    // Complete call #2 -> trailing promise resolves and no call #3 fires
    await act(async () => {
      deferred2.resolve();
      await trailingPromise;
    });

    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(maxConcurrent).toBe(1);
  });

  it('coalesces 20 rapid debounced triggers into 1 fetch after 500ms', async () => {
    const fetcher = jest.fn(async () => {});

    const { result } = renderHook(() =>
      useLivePolling({
        fetcher,
        intervalMs: 2000,
        isActive: true,
        debounceMs: 500,
        realtimeManaged: true,
      })
    );

    // Initial mount fetch
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Fire 20 rapid Realtime events spaced 20ms apart (380ms total)
    for (let i = 0; i < 20; i++) {
      act(() => {
        result.current.triggerDebounced();
        jest.advanceTimersByTime(20);
      });
    }

    // Still hasn't fired a debounced refetch yet
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Advance past 500ms trailing window
    await act(async () => {
      jest.advanceTimersByTime(500);
      await Promise.resolve();
    });

    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('aborts in-flight fetch on unmount and resetKey change', async () => {
    const signals: AbortSignal[] = [];
    const deferred1 = createDeferred();
    const deferred2 = createDeferred();
    let call = 0;

    const fetcher = jest.fn(async ({ signal }: { signal: AbortSignal }) => {
      signals.push(signal);
      const current = ++call;
      if (current === 1) await deferred1.promise;
      if (current === 2) await deferred2.promise;
    });

    const { rerender, unmount } = renderHook(
      ({ resetKey }) =>
        useLivePolling({
          fetcher,
          intervalMs: 2000,
          isActive: false,
          resetKey,
        }),
      { initialProps: { resetKey: 'scan-1' } }
    );

    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(signals[0].aborted).toBe(false);

    // Changing resetKey aborts the first request and starts a fresh initial request
    rerender({ resetKey: 'scan-2' });

    expect(signals[0].aborted).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(signals[1].aborted).toBe(false);

    // Unmounting aborts the second request
    unmount();
    expect(signals[1].aborted).toBe(true);
  });

  it('pauses periodic polling and debounced triggers when document.hidden is true and runs 1 catch-up fetch on return', async () => {
    const fetcher = jest.fn(async () => {});

    const { result } = renderHook(() =>
      useLivePolling({
        fetcher,
        intervalMs: 5000,
        isActive: true,
        realtimeManaged: false,
      })
    );

    // Initial mount fetch
    expect(fetcher).toHaveBeenCalledTimes(1);

    // While visible & active, polls at 5000ms
    await act(async () => {
      jest.advanceTimersByTime(5000);
      await Promise.resolve();
    });
    expect(fetcher).toHaveBeenCalledTimes(2);

    // Hide the tab
    act(() => {
      setDocumentHidden(true);
      document.dispatchEvent(new Event('visibilitychange'));
    });

    // Debounced triggers and 60s of timers emit 0 requests while hidden
    await act(async () => {
      result.current.triggerDebounced();
      jest.advanceTimersByTime(60_000);
      await Promise.resolve();
    });
    expect(fetcher).toHaveBeenCalledTimes(2);

    // Return to tab -> 1 immediate catch-up fetch
    await act(async () => {
      setDocumentHidden(false);
      document.dispatchEvent(new Event('visibilitychange'));
      await Promise.resolve();
    });
    expect(fetcher).toHaveBeenCalledTimes(3);

    // Periodic polling resumes after becoming visible
    await act(async () => {
      jest.advanceTimersByTime(5000);
      await Promise.resolve();
    });
    expect(fetcher).toHaveBeenCalledTimes(4);
  });

  it('pauses fallback polling while Realtime is SUBSCRIBED and resumes on CHANNEL_ERROR, TIMED_OUT, or CLOSED when active', async () => {
    const fetcher = jest.fn(async () => {});

    const { result, rerender } = renderHook(
      ({ isActive }) =>
        useLivePolling({
          fetcher,
          intervalMs: 2000,
          isActive,
          realtimeManaged: true,
        }),
      { initialProps: { isActive: true } }
    );

    // Mount fetch
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Mark Realtime SUBSCRIBED -> 0 fallback polls over 10 seconds
    act(() => {
      result.current.handleRealtimeStatus('SUBSCRIBED');
    });
    await act(async () => {
      jest.advanceTimersByTime(10_000);
      await Promise.resolve();
    });
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Realtime drops with CHANNEL_ERROR -> fallback polling runs every 2000ms
    act(() => {
      result.current.handleRealtimeStatus('CHANNEL_ERROR');
    });
    await act(async () => {
      await jest.advanceTimersByTimeAsync(6000);
    });
    expect(fetcher).toHaveBeenCalledTimes(4);

    // Realtime reconnects -> fallback polling pauses again
    act(() => {
      result.current.handleRealtimeStatus('SUBSCRIBED');
    });
    await act(async () => {
      jest.advanceTimersByTime(6000);
      await Promise.resolve();
    });
    expect(fetcher).toHaveBeenCalledTimes(4);

    // Realtime TIMED_OUT while idle (isActive=false) -> 0 fallback polls
    rerender({ isActive: false });
    act(() => {
      result.current.handleRealtimeStatus('TIMED_OUT');
    });
    await act(async () => {
      jest.advanceTimersByTime(10_000);
      await Promise.resolve();
    });
    expect(fetcher).toHaveBeenCalledTimes(4);

    // Active again with CLOSED -> fallback polling runs
    rerender({ isActive: true });
    act(() => {
      result.current.handleRealtimeStatus('CLOSED');
    });
    await act(async () => {
      jest.advanceTimersByTime(2000);
      await Promise.resolve();
    });
    expect(fetcher).toHaveBeenCalledTimes(5);
  });
});
