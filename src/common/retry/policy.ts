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
