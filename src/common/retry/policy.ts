/**
 * @module common/retry/policy
 * @layer common
 * @responsibility Unified timeout, retry and fallback policy types and defaults.
 * @imports common/config/defaults, common/errors
 */

import { DEFAULT_CONFIG } from '../config/defaults.ts';
import { getErrorDescriptor, type DigestErrorCode } from '../errors/codes.ts';
import { DigestConfigError, isDigestError, toDigestError, type DigestError } from '../errors/hierarchy.ts';
import { err, ok, type Result } from '../errors/result.ts';

/** Default timeout applied to a single I/O attempt, in milliseconds. */
export const DEFAULT_ATTEMPT_TIMEOUT_MS = 5_000;

/** Default maximum number of attempts (initial call + retries) for retryable operations. */
export const DEFAULT_MAX_ATTEMPTS = 3;

/** Default base delay for exponential backoff, in milliseconds. */
export const DEFAULT_BACKOFF_BASE_MS = 25;

/** Upper bound applied to any computed backoff delay, in milliseconds. */
export const MAX_BACKOFF_MS = 2_000;

/** Fully resolved policy used by `withRetry` and `withTimeout`. */
export interface RetryPolicy {
  /** Maximum attempts including the first call; must be >= 1. */
  readonly maxAttempts: number;
  /** Per-attempt timeout in milliseconds; `0` disables the timeout. */
  readonly timeoutMs: number;
  /** Base delay used for exponential backoff; `0` disables waiting. */
  readonly backoffBaseMs: number;
  /** Abort signal checked between attempts and passed through to `AbortSignal.any`. */
  readonly signal?: AbortSignal;
  /** Deterministic delay injector; defaults to `setTimeout`-based waiting. */
  readonly sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
  /** Injectable clock used for timeout measurement and diagnostics. */
  readonly now?: () => number;
  /** Optional hook invoked after each failed attempt (for structured diagnostics). */
  readonly onAttemptFailure?: (info: AttemptFailureInfo) => void;
}

/** Diagnostic snapshot emitted after a failed attempt. */
export interface AttemptFailureInfo {
  readonly attempt: number;
  readonly maxAttempts: number;
  readonly elapsedMs: number;
  readonly willRetry: boolean;
  readonly error: DigestError;
  readonly delayMs: number;
}

/** Defaults derived from the shared configuration where applicable. */
export const DEFAULT_RETRY_POLICY: RetryPolicy = Object.freeze({
  maxAttempts: DEFAULT_MAX_ATTEMPTS,
  timeoutMs: DEFAULT_ATTEMPT_TIMEOUT_MS,
  backoffBaseMs: DEFAULT_BACKOFF_BASE_MS,
});

/** Codes that are always retryable in addition to catalog-flagged `IO_ERROR`. */
export const TRANSIENT_CODES: ReadonlySet<DigestErrorCode> = new Set(['IO_ERROR', 'TIMEOUT']);

/** True when a normalized error is eligible for another attempt. */
export function isRetryableFailure(cause: unknown): boolean {
  const error = toDigestError(cause);
  if (TRANSIENT_CODES.has(error.code)) return true;
  return getErrorDescriptor(error.code).retryable;
}

/** Validate a partial policy and fill in defaults, throwing `DigestConfigError` on invalid values. */
export function resolveRetryPolicy(policy: Partial<RetryPolicy> = {}): RetryPolicy {
  const maxAttempts = policy.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
  const timeoutMs = policy.timeoutMs ?? DEFAULT_ATTEMPT_TIMEOUT_MS;
  const backoffBaseMs = policy.backoffBaseMs ?? DEFAULT_BACKOFF_BASE_MS;
  if (!Number.isSafeInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 20) {
    throw new Error('Retry policy maxAttempts must be an integer between 1 and 20');
  }
  if (!Number.isFinite(timeoutMs) || timeoutMs < 0 || timeoutMs > 600_000) {
    throw new Error('Retry policy timeoutMs must be between 0 and 600000');
  }
  if (!Number.isFinite(backoffBaseMs) || backoffBaseMs < 0 || backoffBaseMs > MAX_BACKOFF_MS) {
    throw new Error(`Retry policy backoffBaseMs must be between 0 and ${MAX_BACKOFF_MS}`);
  }
  if (policy.sleep !== undefined && typeof policy.sleep !== 'function') {
    throw new Error('Retry policy sleep must be a function');
  }
  return {
    maxAttempts,
    timeoutMs,
    backoffBaseMs,
    ...(policy.signal !== undefined ? { signal: policy.signal } : {}),
    ...(policy.sleep !== undefined ? { sleep: policy.sleep } : {}),
    ...(policy.now !== undefined ? { now: policy.now } : {}),
    ...(policy.onAttemptFailure !== undefined ? { onAttemptFailure: policy.onAttemptFailure } : {}),
  };
}

/** Non-throwing counterpart to `resolveRetryPolicy`. */
export function checkRetryPolicy(policy: Partial<RetryPolicy> = {}): Result<RetryPolicy, DigestError> {
  try {
    return ok(resolveRetryPolicy(policy));
  } catch (cause) {
    return err(new DigestConfigError(
      cause instanceof Error ? cause.message : 'Invalid retry policy',
      { cause: String(cause) },
      cause,
    ));
  }
}

/** Compute capped exponential backoff for a 1-based failed attempt number. */
export function backoffDelay(attempt: number, baseMs: number): number {
  if (baseMs <= 0 || attempt < 1) return 0;
  return Math.min(MAX_BACKOFF_MS, baseMs * 2 ** (attempt - 1));
}

/** Sleep using timers while honoring cancellation via `AbortSignal`. */
export function defaultSleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) {
    return signal?.aborted
      ? Promise.reject(new Error('Operation aborted'))
      : Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error('Operation aborted'));
      return;
    }
    const onAbort = (): void => {
      clearTimeout(timer);
      reject(new Error('Operation aborted'));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/** Build a `DigestError` preserving its subclass identity where possible. */
export function withRetryContext(error: DigestError, details: Readonly<Record<string, unknown>>): DigestError {
  const ctor = error.constructor as new (
    code: DigestErrorCode,
    message: string,
    details: Readonly<Record<string, unknown>>,
    cause?: unknown,
  ) => DigestError;
  try {
    return new ctor(error.code, error.message, { ...error.details, ...details }, error.cause);
  } catch {
    return error.withDetails(details);
  }
}

/** Ensure an aborted signal is surfaced as a precise `CANCELLED` failure. */
export function abortError(signal: AbortSignal | undefined): DigestError | null {
  if (signal === undefined || !signal.aborted) return null;
  const reason = signal.reason;
  const message = reason instanceof Error ? reason.message : String(reason ?? 'Operation aborted');
  return withRetryContext(toDigestError(reason, message), { cancelled: true }) as DigestError;
}

/** Compatibility helper: classify a caught value as retryable without constructing a new error. */
export function shouldRetryError(cause: unknown): boolean {
  return isDigestError(cause) ? isRetryableFailure(cause) : false;
}
