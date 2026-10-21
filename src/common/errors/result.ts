/**
 * @module common/errors/result
 * @layer common
 * @responsibility Shared success/failure return convention for operations that should not throw.
 * @imports common/errors/hierarchy
 */

import { toDigestError, type DigestError } from './hierarchy.ts';

/** Discriminated result used wherever a recoverable failure is returned instead of thrown. */
export type Result<T, E = DigestError> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

/** Construct a successful result. */
export function ok<T>(value: T): Result<T, never> {
  return { ok: true, value };
}

/** Construct a failed result. */
export function err<E>(error: E): Result<never, E> {
  return { ok: false, error };
}

/** Type guard for successful results. */
export function isOk<T, E>(result: Result<T, E>): result is { ok: true; value: T } {
  return result.ok;
}

/** Type guard for failed results. */
export function isErr<T, E>(result: Result<T, E>): result is { ok: false; error: E } {
  return !result.ok;
}

/** Return the contained value or throw the contained error. */
export function unwrap<T, E>(result: Result<T, E>): T {
  if (result.ok) return result.value;
  throw result.error;
}

/** Execute a synchronous operation and normalize any thrown value into a `Result`. */
export function tryResult<T>(operation: () => T): Result<T, DigestError> {
  try {
    return ok(operation());
  } catch (cause) {
    return err(toDigestError(cause));
  }
}

/** Execute an asynchronous operation and normalize any rejection into a `Result`. */
export async function tryAsyncResult<T>(operation: () => Promise<T>): Promise<Result<T, DigestError>> {
  try {
    return ok(await operation());
  } catch (cause) {
    return err(toDigestError(cause));
  }
}
