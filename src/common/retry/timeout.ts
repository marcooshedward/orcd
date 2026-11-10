/**
 * @module common/retry/timeout
 * @layer common
 * @responsibility Deadline enforcement with deterministic cleanup and precise timeout/abort errors.
 * @imports common/errors, common/retry/policy
 */

import { DigestError, toDigestError } from '../errors/hierarchy.ts';
import { abortError } from './policy.ts';

/** Options controlling a single timed operation. */
export interface TimeoutOptions {
  /** External signal that cancels the operation in addition to the deadline. */
  readonly signal?: AbortSignal;
  /** Injectable clock for deterministic diagnostics. */
  readonly now?: () => number;
  /** Operation label echoed in timeout diagnostics. */
  readonly label?: string;
}

/** Create a precise `TIMEOUT` error carrying the configured deadline. */
export function timeoutError(timeoutMs: number, label?: string): DigestError {
  return new DigestError(
    'TIMEOUT',
    label !== undefined
      ? `Operation timed out after ${timeoutMs}ms: ${label}`
      : `Operation timed out after ${timeoutMs}ms`,
    { timeoutMs, ...(label !== undefined ? { label } : {}), timeout: true },
  );
}

/**
 * Run `operation` under a per-attempt deadline.
 * The timer is always cleared, and an operation that ignores its signal cannot keep the deadline pending.
 * A `timeoutMs <= 0` disables the deadline while still honoring `signal`.
 */
export async function withTimeout<T>(
  operation: (signal?: AbortSignal) => Promise<T>,
  timeoutMs: number,
  options: TimeoutOptions = {},
): Promise<T> {
  const external = options.signal;
  const preAborted = abortError(external);
  if (preAborted !== null) throw preAborted;
  if (timeoutMs <= 0) return operation(external);

  const controller = new AbortController();
  const signal = external !== undefined
    ? AbortSignal.any([controller.signal, external])
    : controller.signal;
  const now = options.now ?? Date.now;
  const startedAt = now();
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const deadline = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      timedOut = true;
      const error = timeoutError(timeoutMs, options.label);
      controller.abort(error);
      reject(error);
    }, timeoutMs);
    const onExternalAbort = (): void => {
      const error = abortError(external);
      reject(error ?? new DigestError('CANCELLED', 'Operation aborted', { cancelled: true }));
    };
    external?.addEventListener('abort', onExternalAbort, { once: true });
    signal.addEventListener('abort', () => {
      external?.removeEventListener('abort', onExternalAbort);
    }, { once: true });
  });

  try {
    return await Promise.race([operation(signal), deadline]);
  } catch (cause) {
    if (timedOut) throw timeoutError(timeoutMs, options.label);
    const cancelled = abortError(external);
    if (cancelled !== null) throw cancelled;
    if (isTimeoutSignal(cause)) throw timeoutError(timeoutMs, options.label);
    throw toDigestError(cause);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    // `startedAt` is recorded with the injectable clock so diagnostics can compute elapsed time.
    void startedAt;
  }
}

/** Detect an abort reason produced by our own deadline controller. */
function isTimeoutSignal(cause: unknown): boolean {
  if (cause instanceof DigestError) return cause.code === 'TIMEOUT';
  return typeof cause === 'object' && cause !== null && 'code' in cause && (cause as { code: unknown }).code === 'TIMEOUT';
}
