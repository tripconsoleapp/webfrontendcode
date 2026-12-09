/**
 * Discovery Engine — generic bounded-concurrency queue.
 *
 * Extracted out of lib/discovery/route-detour-client.ts so that the newer
 * route-attraction-client.ts (route-based attraction discovery) can share
 * the exact same "never more than N async calls in flight" mechanism
 * instead of re-implementing it — both clients talk to the same rate-
 * limited public OSRM demo server, directly or indirectly, so they should
 * respect the same kind of cap. Nothing here is specific to routing or
 * attractions; it only schedules arbitrary promise-returning tasks.
 */
export interface ConcurrencyLimiter {
  /** Runs `task` once fewer than `maxConcurrent` other tasks from this same
   *  limiter are active; queues it otherwise. */
  schedule<T>(task: () => Promise<T>): Promise<T>;
  /** Number of tasks currently running (not queued). */
  getActiveCount(): number;
  readonly maxConcurrent: number;
  /** Test-only: clears the queue and active count. Never called from
   *  production code. */
  __reset(): void;
}

export function createConcurrencyLimiter(maxConcurrent: number): ConcurrencyLimiter {
  let activeCount = 0;
  const queue: (() => void)[] = [];

  function runNext() {
    if (activeCount >= maxConcurrent) return;
    const next = queue.shift();
    if (next) {
      activeCount++;
      next();
    }
  }

  function schedule<T>(task: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      queue.push(() => {
        task()
          .then(resolve, reject)
          .finally(() => {
            activeCount--;
            runNext();
          });
      });
      runNext();
    });
  }

  return {
    schedule,
    getActiveCount: () => activeCount,
    maxConcurrent,
    __reset: () => {
      activeCount = 0;
      queue.length = 0;
    },
  };
}
