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
